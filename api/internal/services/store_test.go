package services

import (
	"database/sql"
	_ "embed"
	"path/filepath"
	"testing"
)

//go:embed testdata/legacy.sql
var schema string

func TestExistingDatabase(t *testing.T) {
	// The Node backend stored seed overrides (including tombstones) and imports.
	path := filepath.Join(t.TempDir(), "legacy.sqlite")
	db, err := sql.Open("sqlite3", path)
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.Exec(schema); err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`INSERT INTO members VALUES('mostafa-shamsi',NULL,3),('aref-azizian','{"name":"Edited","current":true,"links":[],"featured":["paper-learning"]}',2);
		INSERT INTO imported_papers VALUES('conf/test/P','{"id":"legacy-paper","title":"Existing import","areas":[],"methods":[]}')`)
	if err != nil {
		t.Fatal(err)
	}
	db.Close()
	s, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	data, err := s.Catalogue(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(data.People) != 1 || data.People[0].Revision != 2 || data.People[0].Name != "Edited" || len(data.People[0].Featured) != 1 {
		t.Fatal("legacy member lost")
	}
	if len(data.Papers) != 23 || data.Papers[22].ID != "legacy-paper" || data.Papers[22].Key != "conf/test/P" {
		t.Fatal("legacy paper lost")
	}
}
