package services

import (
	"context"
	"database/sql"
	_ "embed"
	"encoding/json"
	"fmt"
	"net/url"
	"path/filepath"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
	"gorm.io/gorm/logger"
)

//go:embed seed.json
var seedJSON []byte

type Catalogue struct {
	People []Member        `json:"people"`
	Papers []Paper         `json:"papers"`
	Groups json.RawMessage `json:"groups"`
}

type Store struct {
	db   *gorm.DB
	pool *sql.DB
	seed Catalogue
}

func Open(path string) (*Store, error) {
	var seed Catalogue
	if err := json.Unmarshal(seedJSON, &seed); err != nil {
		return nil, err
	}
	absolute, err := filepath.Abs(path)
	if err != nil {
		return nil, err
	}
	u := url.URL{Scheme: "file", Path: absolute, RawQuery: "_busy_timeout=5000&_journal_mode=WAL&_txlock=immediate"}
	db, err := gorm.Open(sqlite.Open(u.String()), &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
	if err != nil {
		return nil, err
	}
	pool, err := db.DB()
	if err != nil {
		return nil, err
	}
	s := &Store{db: db, pool: pool, seed: seed}
	if err := s.initialize(); err != nil {
		pool.Close()
		return nil, err
	}
	return s, nil
}

func (s *Store) initialize() error {
	return s.db.Transaction(func(tx *gorm.DB) error {
		var version int
		if err := tx.Raw("PRAGMA user_version").Scan(&version).Error; err != nil {
			return err
		}
		if version > 2 {
			return fmt.Errorf("unsupported database version %d", version)
		}
		if err := tx.AutoMigrate(&memberRow{}, &paperRow{}); err != nil {
			return err
		}
		if err := initCategories(tx, s.seed.Groups); err != nil {
			return err
		}
		// Original databases contain overrides and tombstones. Seed only absent IDs.
		for _, p := range s.seed.People {
			row, err := encodeMember(p)
			if err != nil {
				return err
			}
			if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&row).Error; err != nil {
				return err
			}
		}
		if version < 2 {
			for _, paper := range s.seed.Papers {
				document, err := json.Marshal(paper)
				if err != nil {
					return err
				}
				row := paperRow{Key: "seed:" + paper.URL, Document: string(document)}
				if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&row).Error; err != nil {
					return err
				}
			}
			return tx.Exec("PRAGMA user_version = 2").Error
		}
		return nil
	})
}

func encodeMember(p Member) (memberRow, error) {
	b, err := json.Marshal(p)
	if err != nil {
		return memberRow{}, err
	}
	profile := string(b)
	return memberRow{ID: p.ID, Profile: &profile, Revision: &p.Revision}, nil
}

func (s *Store) Catalogue(ctx context.Context) (Catalogue, error) {
	result := Catalogue{People: []Member{}}
	db := s.db.WithContext(ctx)
	var groups string
	if err := db.Raw("SELECT json_group_object(id,label) FROM (SELECT id,label FROM paper_categories ORDER BY rowid)").Scan(&groups).Error; err != nil {
		return result, err
	}
	result.Groups = json.RawMessage(groups)
	var rows []memberRow
	if err := db.Omit("portrait").Where("profile IS NOT NULL").Order("rowid").Find(&rows).Error; err != nil {
		return result, err
	}
	directory := make(map[string]Member, len(rows))
	order := make([]string, 0, len(s.seed.People)+len(rows))
	for _, p := range s.seed.People {
		order = append(order, p.ID)
	}
	for _, row := range rows {
		var p Member
		if err := json.Unmarshal([]byte(*row.Profile), &p); err != nil {
			return result, err
		}
		p.ID, p.Revision = row.ID, *row.Revision
		directory[row.ID] = p
		order = append(order, row.ID)
	}
	for _, id := range order {
		if p, ok := directory[id]; ok {
			result.People = append(result.People, p)
			delete(directory, id)
		}
	}
	papers, err := readPapers(db)
	result.Papers = papers
	return result, err
}

func readPapers(db *gorm.DB) ([]Paper, error) {
	var rows []paperRow
	if err := db.Order("CASE WHEN dblp_key LIKE 'seed:%' THEN 0 ELSE 1 END, rowid").Find(&rows).Error; err != nil {
		return nil, err
	}
	papers := make([]Paper, 0, len(rows))
	for _, row := range rows {
		var p Paper
		if err := json.Unmarshal([]byte(row.Document), &p); err != nil {
			return nil, err
		}
		// Older imports may store the DBLP key only in the primary key column.
		if recordKey.MatchString(row.Key) {
			p.Key = row.Key
		} else if p.Revision == 0 {
			p.Revision = 1
		}
		papers = append(papers, p)
	}
	return papers, nil
}

func (s *Store) Close() error                     { return s.pool.Close() }
func (s *Store) Health(ctx context.Context) error { return s.pool.PingContext(ctx) }
