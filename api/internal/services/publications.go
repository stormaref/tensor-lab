package services

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"unicode"

	"golang.org/x/text/unicode/norm"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type Paper struct {
	Revision int      `json:"revision,omitempty"`
	Key      string   `json:"key,omitempty"`
	ID       string   `json:"id"`
	Title    string   `json:"title"`
	Year     int      `json:"year"`
	Authors  string   `json:"authors"`
	Venue    string   `json:"venue"`
	DOI      string   `json:"doi,omitempty"`
	URL      string   `json:"url"`
	Group    string   `json:"group"`
	Areas    []string `json:"areas"`
	Methods  []string `json:"methods"`
	Summary  string   `json:"summary"`
}

type ImportRecord struct {
	Key     string `json:"key"`
	Title   string `json:"title"`
	Year    int    `json:"year"`
	Authors string `json:"authors"`
	Venue   string `json:"venue"`
	DOI     string `json:"doi"`
	Kind    string `json:"kind"`
}

var recordKey = regexp.MustCompile(`^[\w.-]+(/[\w.()+:-]+)+$`)
var authorPID = regexp.MustCompile(`^[a-zA-Z0-9_-]+(/[a-zA-Z0-9_-]+)+$`)

type Bibliography struct {
	XML     []byte         `json:"-"`
	Author  string         `json:"author"`
	Records []ImportRecord `json:"records"`
}

func FetchBibliography(ctx context.Context, client *http.Client, source string) (*Bibliography, error) {
	if err := field(&source, "DBLP author profile", 400, true); err != nil {
		return nil, err
	}
	pid := source
	if strings.Contains(pid, "://") {
		u, err := url.Parse(pid)
		if err != nil || u.Scheme != "https" || u.Host != "dblp.org" || u.User != nil || !strings.HasPrefix(u.Path, "/pid/") {
			return nil, failure(Invalid, "Use a dblp.org author profile URL or PID.")
		}
		pid = strings.TrimPrefix(u.Path, "/pid/")
		pid = strings.TrimSuffix(strings.TrimSuffix(pid, ".html"), ".xml")
	}
	if !authorPID.MatchString(pid) {
		return nil, failure(Invalid, "Enter a DBLP author PID, such as 31/9367.")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, "https://dblp.org/pid/"+pid+".xml", nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/xml")
	res, err := client.Do(req)
	upstreamError := failure(Upstream, "DBLP could not return this profile. Retry or upload its XML export.")
	if err != nil {
		return nil, upstreamError
	}
	// The person-export endpoint sometimes returns an HTML browser challenge.
	if res.StatusCode == http.StatusAccepted || (res.StatusCode == http.StatusOK && strings.HasPrefix(res.Header.Get("Content-Type"), "text/html")) {
		res.Body.Close()
		return fetchSPARQLBibliography(ctx, client, pid)
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, upstreamError
	}
	data, err := readBibliography(res.Body)
	if err != nil {
		return nil, err
	}
	return &Bibliography{XML: data}, nil
}

func readBibliography(body io.Reader) ([]byte, error) {
	const maxBytes = 8 << 20
	data, err := io.ReadAll(io.LimitReader(body, maxBytes+1))
	if err != nil {
		return nil, failure(Upstream, "Could not read the DBLP response. Retry or upload its XML export.")
	}
	if len(data) > maxBytes {
		return nil, failure(TooLarge, "The DBLP export exceeds 8 MB.")
	}
	return data, nil
}

func (record ImportRecord) publication(group, label string) (Paper, error) {
	var p Paper
	if err := field(&record.Key, "record key", 300, true); err != nil {
		return p, err
	}
	if !recordKey.MatchString(record.Key) {
		return p, failure(Invalid, "Invalid DBLP record key.")
	}
	if record.Year < 1000 || record.Year > 2999 {
		return p, failure(Invalid, "Invalid publication year.")
	}
	if err := field(&record.Title, "paper title", 4000, true); err != nil {
		return p, err
	}
	if err := field(&record.Authors, "authors", 50000, false); err != nil {
		return p, err
	}
	if err := field(&record.Venue, "venue", 2000, false); err != nil {
		return p, err
	}
	if err := field(&record.DOI, "DOI", 500, false); err != nil {
		return p, err
	}
	if err := field(&record.Kind, "publication type", 80, true); err != nil {
		return p, err
	}
	// Keep the existing publication fragment format for imported records.
	fragment := strings.NewReplacer("/", "~", ":", "%3A", "+", "%2B").Replace(record.Key)
	return Paper{Key: record.Key, ID: "dblp-" + fragment, Title: record.Title, Year: record.Year,
		Authors: record.Authors, Venue: record.Venue, DOI: strings.ToLower(record.DOI),
		URL: "https://dblp.org/rec/" + record.Key, Group: group, Areas: importAreas(group, label), Methods: []string{record.Kind}}, nil
}

func importAreas(group, label string) []string {
	if group == "other" {
		return []string{}
	}
	return []string{label}
}

func (s *Store) UpdatePaperCategory(ctx context.Context, key, group string) error {
	label, ok := s.groups[group]
	if !ok {
		return failure(Invalid, "Choose a publication category.")
	}
	if !recordKey.MatchString(key) {
		return failure(Invalid, "Choose an imported paper.")
	}
	areas, err := json.Marshal(importAreas(group, label))
	if err != nil {
		return err
	}
	update := s.db.WithContext(ctx).Model(&paperRow{}).Where("dblp_key = ?", key).
		Update("paper", gorm.Expr("json_set(paper, '$.group', ?, '$.areas', json(?))", group, string(areas)))
	if update.Error != nil {
		return update.Error
	}
	if update.RowsAffected == 0 {
		return failure(Missing, "Imported paper not found.")
	}
	return nil
}

func titleKey(p Paper) string {
	title := strings.Map(func(r rune) rune {
		if unicode.IsLetter(r) || unicode.IsNumber(r) {
			return unicode.ToLower(r)
		}
		return -1
	}, norm.NFKC.String(p.Title))
	return fmt.Sprintf("%d:%s", p.Year, title)
}

type ImportResult struct {
	Added   int64 `json:"added"`
	Skipped int64 `json:"skipped"`
}

func (s *Store) ImportPublications(ctx context.Context, group string, records []ImportRecord) (ImportResult, error) {
	label, ok := s.groups[group]
	if !ok {
		return ImportResult{}, failure(Invalid, "Choose a publication category.")
	}
	if len(records) == 0 || len(records) > 5000 {
		return ImportResult{}, failure(Invalid, "Select between 1 and 5,000 publications per import.")
	}
	known := map[string]bool{}
	remember := func(p Paper) {
		known[titleKey(p)] = true
		if p.URL != "" {
			known[strings.ToLower(p.URL)] = true
		}
		if p.DOI != "" {
			known[strings.ToLower(p.DOI)] = true
		}
	}

	var result ImportResult
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		existing, err := readPapers(tx)
		if err != nil {
			return err
		}
		for _, p := range existing {
			remember(p)
		}
		for _, record := range records {
			p, err := record.publication(group, label)
			if err != nil {
				return err
			}
			if known[titleKey(p)] || known[p.DOI] || known[strings.ToLower(p.URL)] {
				continue
			}
			raw, err := json.Marshal(p)
			if err != nil {
				return err
			}
			insert := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&paperRow{Key: p.Key, Document: string(raw)})
			if insert.Error != nil {
				return insert.Error
			}
			result.Added += insert.RowsAffected
			remember(p)
		}
		return nil
	})
	if err != nil {
		return ImportResult{}, err
	}
	result.Skipped = int64(len(records)) - result.Added
	return result, nil
}
