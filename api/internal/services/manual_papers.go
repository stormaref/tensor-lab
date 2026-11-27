package services

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"net/url"
	"regexp"
	"strings"

	"gorm.io/gorm"
)

var doiName = regexp.MustCompile(`^10\.[0-9]{4,9}/\S+$`)

func cleanPaperTags(tags []string) ([]string, error) {
	if len(tags) > 100 {
		return nil, failure(Invalid, "Use up to 100 tags per field.")
	}
	result := make([]string, 0, len(tags))
	seen := make(map[string]bool)
	for _, tag := range tags {
		if err := field(&tag, "tag", 200, false); err != nil {
			return nil, err
		}
		if tag != "" && !seen[tag] {
			result = append(result, tag)
			seen[tag] = true
		}
	}
	return result, nil
}

func (s *Store) validateManualPaper(p *Paper) error {
	if _, ok := s.groups[p.Group]; !ok {
		return failure(Invalid, "Choose a publication category.")
	}
	if p.Year < 1000 || p.Year > 2999 {
		return failure(Invalid, "Enter a four-digit publication year between 1000 and 2999.")
	}
	for _, f := range []struct {
		value    *string
		label    string
		max      int
		required bool
	}{
		{&p.Title, "title", 4000, true}, {&p.Authors, "authors", 50000, false},
		{&p.Venue, "venue", 2000, false}, {&p.URL, "publication URL", 1800, false},
		{&p.DOI, "DOI", 500, false}, {&p.Summary, "summary", 10000, false},
	} {
		if err := field(f.value, f.label, f.max, f.required); err != nil {
			return err
		}
	}
	if p.URL != "" {
		u, err := url.Parse(p.URL)
		if err != nil || u.User != nil || u.Hostname() == "" || (u.Scheme != "http" && u.Scheme != "https") {
			return failure(Invalid, "Enter a complete HTTP or HTTPS publication URL.")
		}
	}
	if p.DOI != "" {
		name := strings.TrimPrefix(strings.ToLower(p.DOI), "https://doi.org/")
		if !doiName.MatchString(name) {
			return failure(Invalid, "Enter a DOI such as 10.1234/example or its doi.org URL.")
		}
		p.DOI = "https://doi.org/" + name
	}
	var err error
	if p.Areas, err = cleanPaperTags(p.Areas); err != nil {
		return err
	}
	p.Methods, err = cleanPaperTags(p.Methods)
	return err
}

func findManualPaper(tx *gorm.DB, id string, revision int) (paperRow, error) {
	var row paperRow
	err := tx.Where("(dblp_key LIKE 'seed:%' OR dblp_key LIKE 'manual:%') AND json_extract(paper, '$.id') = ?", id).Take(&row).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return row, failure(Missing, "Manual paper not found.")
	}
	if err != nil {
		return row, err
	}
	var existing Paper
	if err := json.Unmarshal([]byte(row.Document), &existing); err != nil {
		return row, err
	}
	if revision != max(1, existing.Revision) {
		return row, failure(Conflict, "This paper changed. Reload the catalogue and try again.")
	}
	return row, nil
}

func (s *Store) SaveManualPaper(ctx context.Context, id string, p Paper) (string, error) {
	if err := s.validateManualPaper(&p); err != nil {
		return "", err
	}
	p.Key = ""
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var row paperRow
		if id == "" {
			p.ID = "paper-" + rand.Text()
			p.Revision = 1
			row.Key = "manual:" + p.ID
		} else {
			var err error
			row, err = findManualPaper(tx, id, p.Revision)
			if err != nil {
				return err
			}
			p.ID = id
			p.Revision++
		}
		papers, err := readPapers(tx)
		if err != nil {
			return err
		}
		title := titleKey(p)
		for _, other := range papers {
			if other.ID == id {
				continue
			}
			if titleKey(other) == title || samePaperLink(p.URL, other) || samePaperLink(p.DOI, other) {
				return failure(Conflict, "This publication is already in the catalogue.")
			}
		}
		raw, err := json.Marshal(p)
		if err != nil {
			return err
		}
		row.Document = string(raw)
		if id == "" {
			return tx.Create(&row).Error
		}
		return tx.Model(&row).Update("paper", row.Document).Error
	})
	return p.ID, err
}

func samePaperLink(link string, other Paper) bool {
	return link != "" && (strings.EqualFold(link, other.URL) || strings.EqualFold(link, other.DOI))
}

func (s *Store) RemoveManualPaper(ctx context.Context, id string, revision int) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		row, err := findManualPaper(tx, id, revision)
		if err != nil {
			return err
		}
		return tx.Delete(&row).Error
	})
}
