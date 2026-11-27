package services

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/url"
	"regexp"
	"strings"
	"unicode/utf8"

	"gorm.io/gorm"
)

type SocialLink struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}

type Member struct {
	ID       string       `json:"id"`
	Name     string       `json:"name"`
	Role     string       `json:"role"`
	Intro    string       `json:"intro"`
	Bio      string       `json:"bio"`
	Photo    string       `json:"photo"`
	Current  *bool        `json:"current"`
	Links    []SocialLink `json:"links"`
	Featured []string     `json:"featured"`
	Revision int          `json:"revision"`
}

var localPhoto = regexp.MustCompile(`^assets/[\w.-]+$`)

func field(value *string, label string, max int, required bool) error {
	*value = strings.TrimSpace(*value)
	if utf8.RuneCountInString(*value) > max || (required && *value == "") {
		return failure(Invalid, "Check the "+label+" field.")
	}
	return nil
}

func validURL(raw string, photo bool) bool {
	if photo && (raw == "" || localPhoto.MatchString(raw)) {
		return true
	}
	u, err := url.Parse(raw)
	if err != nil || u.User != nil {
		return false
	}
	if !photo && u.Scheme == "mailto" {
		return u.Opaque != ""
	}
	return u.Hostname() != "" && (u.Scheme == "https" || (!photo && u.Scheme == "http"))
}

func (p *Member) validate() error {
	if err := field(&p.Name, "name", 150, true); err != nil {
		return err
	}
	if err := field(&p.Role, "role", 120, true); err != nil {
		return err
	}
	if err := field(&p.Intro, "introduction", 600, false); err != nil {
		return err
	}
	if err := field(&p.Bio, "biography", 5000, false); err != nil {
		return err
	}
	if err := field(&p.Photo, "portrait URL", 1800, false); err != nil {
		return err
	}
	if p.Current == nil {
		return failure(Invalid, "Choose a member status.")
	}
	if !validURL(p.Photo, true) {
		return failure(Invalid, "Enter a valid HTTPS portrait URL.")
	}
	if p.Links == nil || len(p.Links) > 20 {
		return failure(Invalid, "Supply up to 20 profile links.")
	}
	for i := range p.Links {
		link := &p.Links[i]
		if err := field(&link.Label, "link label", 80, true); err != nil {
			return err
		}
		if err := field(&link.URL, "link URL", 1800, true); err != nil {
			return err
		}
		if !validURL(link.URL, false) {
			return failure(Invalid, "Enter a complete web or email link.")
		}
	}
	return nil
}

func (s *Store) CreateMember(ctx context.Context, p Member) (string, error) {
	if err := p.validate(); err != nil {
		return "", err
	}
	id := make([]byte, 16)
	if _, err := rand.Read(id); err != nil {
		return "", err
	}
	p.ID, p.Featured, p.Revision = hex.EncodeToString(id), []string{}, 1
	row, err := encodeMember(p)
	if err != nil {
		return "", err
	}
	err = s.db.WithContext(ctx).Create(&row).Error
	return p.ID, err
}

func (s *Store) UpdateMember(ctx context.Context, id string, revision *int, p Member) error {
	if err := p.validate(); err != nil {
		return err
	}
	return s.changeMember(ctx, id, revision, &p)
}

func (s *Store) RemoveMember(ctx context.Context, id string, revision *int) error {
	return s.changeMember(ctx, id, revision, nil)
}

func (s *Store) changeMember(ctx context.Context, id string, revisionExpected *int, replacementProfile *Member) error {
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var row memberRow
		err := tx.Where("id = ? AND profile IS NOT NULL", id).Take(&row).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return failure(Missing, "This member has been removed.")
		}
		if err != nil {
			return err
		}
		if revisionExpected == nil || *revisionExpected != *row.Revision {
			return failure(Conflict, "This profile changed. Reload the directory and try again.")
		}
		var profile *string
		if replacementProfile != nil {
			var previous Member
			if err := json.Unmarshal([]byte(*row.Profile), &previous); err != nil {
				return err
			}
			p := *replacementProfile
			p.ID, p.Revision, p.Featured = id, *row.Revision+1, previous.Featured
			encoded, err := encodeMember(p)
			if err != nil {
				return err
			}
			profile = encoded.Profile
		}
		update := tx.Model(&memberRow{}).Where("id = ? AND revision = ?", id, *revisionExpected).
			Updates(map[string]any{"profile": profile, "revision": *revisionExpected + 1})
		if update.Error != nil {
			return update.Error
		}
		if update.RowsAffected != 1 {
			return failure(Conflict, "This profile changed. Reload the directory and try again.")
		}
		return nil
	})
}
