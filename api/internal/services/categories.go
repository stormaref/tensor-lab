package services

import (
	"context"
	"crypto/rand"
	_ "embed"
	"encoding/json"

	"gorm.io/gorm"
)

//go:embed remove_category.sql
var reassignCategorySQL string

func initCategories(tx *gorm.DB, seed json.RawMessage) error {
	if tx.Migrator().HasTable("paper_categories") {
		return nil
	}
	if err := tx.Exec("CREATE TABLE paper_categories (id TEXT PRIMARY KEY NOT NULL, label TEXT COLLATE NOCASE NOT NULL UNIQUE)").Error; err != nil {
		return err
	}
	return tx.Exec("INSERT INTO paper_categories SELECT key, value FROM json_each(?)", string(seed)).Error
}

func categoryLabel(tx *gorm.DB, id string) (string, error) {
	var label string
	found := tx.Raw("SELECT label FROM paper_categories WHERE id = ?", id).Scan(&label)
	if found.Error != nil {
		return "", found.Error
	}
	if found.RowsAffected == 0 {
		return "", failure(Invalid, "Choose an existing publication category.")
	}
	return label, nil
}

func (s *Store) AddCategory(ctx context.Context, label string) (string, error) {
	if err := field(&label, "category name", 100, true); err != nil {
		return "", err
	}
	id := "cat-" + rand.Text()
	add := s.db.WithContext(ctx).Exec("INSERT INTO paper_categories (id, label) VALUES (?, ?) ON CONFLICT(label) DO NOTHING", id, label)
	if add.Error != nil {
		return "", add.Error
	}
	if add.RowsAffected == 0 {
		return "", failure(Conflict, "A category with this name already exists.")
	}
	return id, nil
}

func (s *Store) RemoveCategory(ctx context.Context, id string) error {
	if id == "other" {
		return failure(Invalid, "Other publications is the fallback category.")
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		del := tx.Exec("DELETE FROM paper_categories WHERE id = ?", id)
		if del.Error != nil {
			return del.Error
		}
		if del.RowsAffected == 0 {
			return failure(Missing, "Category not found.")
		}
		return tx.Exec(reassignCategorySQL, id).Error
	})
}

func (s *Store) UpdatePaperCategories(ctx context.Context, key string, ids []string) error {
	if !recordKey.MatchString(key) {
		return failure(Invalid, "Choose an imported paper.")
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		groups, areas := []string{}, []string{}
		seen := map[string]bool{}
		for _, id := range ids {
			if seen[id] || id == "other" {
				continue
			}
			label, err := categoryLabel(tx, id)
			if err != nil {
				return err
			}
			seen[id] = true
			groups, areas = append(groups, id), append(areas, label)
		}
		if len(groups) == 0 {
			groups = []string{"other"}
		}
		g, _ := json.Marshal(groups)
		a, _ := json.Marshal(areas)
		update := tx.Exec("UPDATE imported_papers SET paper = json_set(paper, '$.group', ?, '$.groups', json(?), '$.areas', json(?)) WHERE dblp_key = ?", groups[0], string(g), string(a), key)
		if update.Error != nil {
			return update.Error
		}
		if update.RowsAffected == 0 {
			return failure(Missing, "Imported paper not found.")
		}
		return nil
	})
}
