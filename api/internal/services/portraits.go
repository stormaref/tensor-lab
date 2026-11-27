package services

import (
	"context"
	"encoding/base64"
	"fmt"
	"net/url"
	"strings"
)

const maxPortraitBytes = 128 * 1024
const jpegPrefix = "data:image/jpeg;base64,"

// An upload is sent in the photo field, then replaced by its public URL before
// the profile is serialized. Unchanged uploads retain their URL and bytes.
func preparePortrait(photo, previous, id string, revision int) (string, []byte, error) {
	photo = strings.TrimSpace(photo)
	if strings.HasPrefix(photo, jpegPrefix) {
		encoded := strings.TrimPrefix(photo, jpegPrefix)
		if len(encoded) > base64.StdEncoding.EncodedLen(maxPortraitBytes) {
			return "", nil, failure(TooLarge, "The portrait is too large.")
		}
		data, err := base64.StdEncoding.DecodeString(encoded)
		if err != nil || len(data) < 5 || len(data) > maxPortraitBytes || data[0] != 0xff || data[1] != 0xd8 || data[2] != 0xff || data[len(data)-2] != 0xff || data[len(data)-1] != 0xd9 {
			return "", nil, failure(Invalid, "Choose a valid portrait image.")
		}
		return fmt.Sprintf("/api/people/%s/portrait?v=%d", url.PathEscape(id), revision), data, nil
	}
	if photo == previous {
		return photo, nil, nil
	}
	if err := field(&photo, "portrait URL", 1800, false); err != nil {
		return "", nil, err
	}
	if !validURL(photo, true) {
		return "", nil, failure(Invalid, "Upload a photo or enter a valid HTTPS portrait URL.")
	}
	return photo, nil, nil
}

func (s *Store) Portrait(ctx context.Context, id string) ([]byte, error) {
	var row memberRow
	found := s.db.WithContext(ctx).Select("portrait").Where("id = ? AND profile IS NOT NULL AND portrait IS NOT NULL", id).Limit(1).Find(&row)
	if found.Error != nil {
		return nil, found.Error
	}
	if found.RowsAffected == 0 {
		return nil, failure(Missing, "Portrait not found.")
	}
	return row.Portrait, nil
}
