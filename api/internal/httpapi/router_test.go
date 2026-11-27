package httpapi

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"tensorlab/api/internal/services"
	"testing"
)

const testKey = "example-key-for-an-isolated-test-only"

type fixture struct {
	t      *testing.T
	path   string
	store  *services.Store
	client *http.Client
	router http.Handler
}

func newFixture(t *testing.T) *fixture {
	t.Helper()
	f := &fixture{t: t, path: filepath.Join(t.TempDir(), "tensor.sqlite")}
	f.open()
	t.Cleanup(func() { f.store.Close() })
	return f
}

func (f *fixture) open() {
	f.t.Helper()
	store, err := services.Open(f.path)
	if err != nil {
		f.t.Fatal(err)
	}
	f.store = store
	f.client = &http.Client{}
	f.router, err = New(store, f.client, testKey, "")
	if err != nil {
		f.t.Fatal(err)
	}
}

func (f *fixture) request(method, path string, body any, key string, status int) []byte {
	f.t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		f.t.Fatal(err)
	}
	req := httptest.NewRequest(method, "http://lab.test"+path, bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Origin", "http://lab.test")
	if key != "" {
		req.Header.Set("Authorization", "Bearer "+key)
	}
	response := httptest.NewRecorder()
	f.router.ServeHTTP(response, req)
	if response.Code != status {
		f.t.Fatalf("%s %s: got %d, want %d: %s", method, path, response.Code, status, response.Body)
	}
	return response.Body.Bytes()
}

func (f *fixture) site() services.Catalogue {
	f.t.Helper()
	var data services.Catalogue
	if err := json.Unmarshal(f.request("GET", "/api/site", nil, "", 200), &data); err != nil {
		f.t.Fatal(err)
	}
	return data
}

func TestDirectory(t *testing.T) {
	f := newFixture(t)
	data := f.site()
	if len(data.People) != 2 || len(data.Papers) != 22 {
		t.Fatal("incomplete seed data")
	}
	p := data.People[0]
	f.request("POST", "/api/admin/people", p, "", 401)
	p.Name, p.Links = "Test Student", []services.SocialLink{{Label: "Website", URL: "https://example.org"}}
	var created struct {
		ID string `json:"id"`
	}
	if err := json.Unmarshal(f.request("POST", "/api/admin/people", p, testKey, 201), &created); err != nil {
		t.Fatal(err)
	}
	p = f.site().People[2]
	if p.ID != created.ID || p.Links[0].Label != "Website" || p.Featured == nil {
		t.Fatal("incomplete profile")
	}
	path := "/api/admin/people/" + p.ID
	current := false
	p.Current = &current
	f.request("PUT", path, p, testKey, 200)
	f.request("DELETE", path, p, testKey, 409)
	f.store.Close()
	f.open()
	p = f.site().People[2]
	if *p.Current || p.Revision != 2 {
		t.Fatal("update was not persisted")
	}
	f.request("DELETE", path, p, testKey, 200)
	f.request("DELETE", "/api/admin/people/"+data.People[0].ID, data.People[0], testKey, 200)
	f.store.Close()
	f.open()
	data = f.site()
	if len(data.People) != 1 || data.People[0].ID != "aref-azizian" || len(data.Papers) != 22 {
		t.Fatal("removed members reappeared")
	}
}

func TestProfileValidationAndOrigin(t *testing.T) {
	f := newFixture(t)
	p := f.site().People[0]
	path := "/api/admin/people/" + p.ID
	p.Links = []services.SocialLink{{Label: "Link", URL: "data:text/plain,hello"}}
	f.request("PUT", path, p, testKey, 400)
	p.Links = []services.SocialLink{}
	f.request("PUT", path, p, testKey, 200)
	if len(f.site().People[0].Featured) != len(p.Featured) {
		t.Fatal("featured papers were lost")
	}
	r := httptest.NewRequest("POST", "/api/admin/people", nil)
	r.Header.Set("Origin", "https://unrelated.test")
	r.Header.Set("Authorization", "Bearer "+testKey)
	w := httptest.NewRecorder()
	f.router.ServeHTTP(w, r)
	if w.Code != 403 {
		t.Fatalf("cross-origin request returned %d", w.Code)
	}
}

func TestImport(t *testing.T) {
	f := newFixture(t)
	record := services.ImportRecord{Key: "conf/test/Demo", Title: "Demo paper", Year: 2026, Kind: "Conference paper"}
	submit := func(records []services.ImportRecord, status int) map[string]int {
		raw := f.request("POST", "/api/admin/import", map[string]any{"group": "learning", "records": records}, testKey, status)
		var counts map[string]int
		if status == 200 {
			if err := json.Unmarshal(raw, &counts); err != nil {
				t.Fatal(err)
			}
		}
		return counts
	}
	invalid := record
	invalid.Year = 0
	submit([]services.ImportRecord{record, invalid}, 400)
	if len(f.site().Papers) != 22 {
		t.Fatal("partial import")
	}
	duplicate := record
	seed := f.site().Papers[0]
	duplicate.Key, duplicate.Title, duplicate.Year = "journals/test/Seed", seed.Title, seed.Year
	counts := submit([]services.ImportRecord{record, duplicate, record}, 200)
	if counts["added"] != 1 || counts["skipped"] != 2 {
		t.Fatal(counts)
	}
	f.store.Close()
	f.open()
	if counts := submit([]services.ImportRecord{record}, 200); counts["added"] != 0 {
		t.Fatal("duplicate import")
	}
	last := f.site().Papers[22]
	if last.Group != "learning" || last.Methods[0] != record.Kind || last.URL != "https://dblp.org/rec/conf/test/Demo" {
		t.Fatal("invalid imported record")
	}
}

type transportFunc func(*http.Request) (*http.Response, error)

func TestUpdatePaperCategory(t *testing.T) {
	f := newFixture(t)
	record := services.ImportRecord{Key: "conf/test/A+B:C", Title: "Category test", Year: 2026, Kind: "Conference paper"}
	f.request("POST", "/api/admin/import", map[string]any{"group": "other", "records": []services.ImportRecord{record}}, testKey, 200)
	update := func(key, group, token string, status int) {
		f.request("PUT", "/api/admin/papers/category", map[string]string{"key": key, "group": group}, token, status)
	}
	update(record.Key, "learning", "", 401)
	update(record.Key, "unknown", testKey, 400)
	update("seed:"+f.site().Papers[0].URL, "learning", testKey, 400)
	update("conf/test/missing", "learning", testKey, 404)
	update(record.Key, "learning", testKey, 200)
	f.store.Close()
	f.open()
	papers := f.site().Papers
	p := papers[len(papers)-1]
	if p.Group != "learning" || len(p.Areas) != 1 || p.Areas[0] != "AI and machine learning" || p.Key != record.Key || p.Methods[0] != record.Kind {
		t.Fatalf("unexpected recategorized paper: %+v", p)
	}
	update(record.Key, "other", testKey, 200)
	papers = f.site().Papers
	p = papers[len(papers)-1]
	if p.Group != "other" || p.Areas == nil || len(p.Areas) != 0 {
		t.Fatalf("unexpected other category: %+v", p)
	}
}

func (fn transportFunc) RoundTrip(r *http.Request) (*http.Response, error) { return fn(r) }

func TestDBLPSource(t *testing.T) {
	f := newFixture(t)
	const xml = "<dblpperson/>"
	calls := 0
	f.client.Transport = transportFunc(func(r *http.Request) (*http.Response, error) {
		calls++
		if r.URL.String() != "https://dblp.org/pid/31/9367.xml" {
			t.Fatalf("unexpected URL: %s", r.URL)
		}
		status := 200
		if calls == 2 {
			status = 429
		}
		return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader(xml)), Header: make(http.Header)}, nil
	})
	f.request("POST", "/api/admin/dblp", map[string]string{"source": "https://example.org/pid/31/9367"}, testKey, 400)
	data := f.request("POST", "/api/admin/dblp", map[string]string{"source": "https://dblp.org/pid/31/9367.html"}, testKey, 200)
	if string(data) != xml {
		t.Fatal("expected DBLP XML")
	}
	f.request("POST", "/api/admin/dblp", map[string]string{"source": "31/9367"}, testKey, 502)
}

func TestDBLPVerificationFallback(t *testing.T) {
	for _, status := range []int{202, 200} {
		f := newFixture(t)
		requests := 0
		f.client.Transport = transportFunc(func(r *http.Request) (*http.Response, error) {
			requests++
			if requests == 1 {
				return &http.Response{StatusCode: status, Header: http.Header{"Content-Type": {"text/html; charset=utf-8"}}, Body: io.NopCloser(strings.NewReader("<html>Verification</html>"))}, nil
			}
			if r.URL.Host != "sparql.dblp.org" || !strings.Contains(r.URL.Query().Get("query"), "<https://dblp.org/pid/31/9367>") || r.Header.Get("Accept") != "application/sparql-results+json" {
				t.Fatalf("unexpected fallback request: %s", r.URL)
			}
			const result = `{"results":{"bindings":[
				{"paper":{"value":"https://dblp.org/rec/conf/test/Demo"},"title":{"value":"Demo"},"year":{"value":"2026"},"type":{"value":"http://purl.org/net/nknouf/ns/bibtex#Inproceedings"},"profile":{"value":"Mostafa Shamsi"},"name":{"value":"First Author"},"ordinal":{"value":"1"}},
				{"paper":{"value":"https://dblp.org/rec/conf/test/Demo"},"name":{"value":"Mostafa Shamsi"},"ordinal":{"value":"2"}}]}}`
			return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(result))}, nil
		})
		raw := f.request("POST", "/api/admin/dblp", map[string]string{"source": "https://dblp.org/pid/31/9367.html"}, testKey, 200)
		var result services.Bibliography
		if err := json.Unmarshal(raw, &result); err != nil || requests != 2 || result.Author != "Mostafa Shamsi" || len(result.Records) != 1 {
			t.Fatalf("unexpected preview: %s", raw)
		}
		paper := result.Records[0]
		if paper.Key != "conf/test/Demo" || paper.Authors != "First Author, Mostafa Shamsi" || paper.Kind != "Conference paper" || paper.Year != 2026 {
			t.Fatalf("unexpected paper: %+v", paper)
		}
	}
}

func TestAdminBoundaryAndLimits(t *testing.T) {
	f := newFixture(t)
	for _, tc := range []struct {
		method, path, key string
		status            int
	}{
		{"GET", "/api/admin/session", "", 401},
		{"GET", "/api/admin/session", testKey, 200},
		{"GET", "/api/admin/unknown", "", 401},
		{"GET", "/api/admin/unknown", testKey, 404},
		{"GET", "/api/admin/people", "", 401},
		{"GET", "/api/admin/people", testKey, 405},
		{"HEAD", "/api/site", "", 200},
		{"GET", "/healthz", "", 204},
	} {
		f.request(tc.method, tc.path, nil, tc.key, tc.status)
	}
	f.request("POST", "/api/admin/people", map[string]string{"bio": strings.Repeat("x", memberBodyLimit)}, testKey, 413)
	for _, tc := range []struct {
		origin, fetchSite, media string
		status                   int
	}{
		{"http://lab.test/extra", "", "application/json", 403},
		{"", "cross-site", "application/json", 403},
		{"http://lab.test", "", "text/plain", 415},
	} {
		r := httptest.NewRequest("POST", "http://lab.test/api/admin/people", strings.NewReader("{}"))
		r.Header.Set("Authorization", "Bearer "+testKey)
		r.Header.Set("Origin", tc.origin)
		r.Header.Set("Sec-Fetch-Site", tc.fetchSite)
		r.Header.Set("Content-Type", tc.media)
		w := httptest.NewRecorder()
		f.router.ServeHTTP(w, r)
		if w.Code != tc.status || w.Header().Get("Cache-Control") != "no-store" || w.Header().Get("X-Content-Type-Options") != "nosniff" {
			t.Fatalf("got %d with headers %v", w.Code, w.Header())
		}
	}
}

func TestDeploymentOrigin(t *testing.T) {
	f := newFixture(t)
	if _, err := New(f.store, f.client, testKey, "https://tensor.example/admin"); err == nil {
		t.Fatal("invalid public origin accepted")
	}
	h, err := New(f.store, f.client, testKey, "https://tensor.example")
	if err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct {
		origin string
		status int
	}{
		{"https://tensor.example", 400}, // Authorized; empty payload fails validation.
		{"http://tensor.example", 403},
		{"https://another.example", 403},
	} {
		r := httptest.NewRequest("POST", "http://internal/api/admin/people", strings.NewReader("{}"))
		r.Header.Set("Origin", tc.origin)
		r.Header.Set("Authorization", "Bearer "+testKey)
		r.Header.Set("Content-Type", "application/json")
		r.Header.Set("X-Forwarded-Proto", "https")
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != tc.status {
			t.Fatalf("origin %q: got %d, want %d", tc.origin, w.Code, tc.status)
		}
	}
}

func TestManualPapers(t *testing.T) {
	f := newFixture(t)
	const path = "/api/admin/manual-papers"
	initial := f.site()
	seed := initial.Papers[0]
	p := services.Paper{Title: "A manual paper", Year: 2026, Group: "other", DOI: "10.1234/Test", Methods: []string{" Models ", "Models"}}
	f.request("POST", path, p, "", 401)
	f.request("POST", path, seed, testKey, 409)
	f.request("POST", path, p, testKey, 201)
	items := f.site().Papers
	added := items[len(items)-1]
	if added.Key != "" || added.Revision != 1 || added.DOI != "https://doi.org/10.1234/test" || added.Areas == nil || len(added.Methods) != 1 || added.Methods[0] != "Models" {
		t.Fatal(added)
	}
	p.Title = "Different title with same DOI"
	f.request("POST", path, p, testKey, 409)
	added.Title = "Revised title"
	added.URL = "javascript:alert(1)"
	f.request("PUT", path+"/"+added.ID, added, testKey, 400)
	added.URL = "https://example.org/paper"
	f.request("PUT", path+"/"+added.ID, added, testKey, 200)
	f.request("DELETE", path+"/"+added.ID, added, testKey, 409)
	f.request("PUT", path+"/"+added.ID, added, testKey, 409)
	f.request("PUT", path+"/"+seed.ID, seed, testKey, 200)
	record := services.ImportRecord{Key: "conf/test/Isolated", Title: "Different DBLP paper", Kind: "Conference paper", Year: 2026}
	f.request("POST", "/api/admin/import", map[string]any{"group": "other", "records": []services.ImportRecord{record}}, testKey, 200)
	importID := "dblp-conf~test~Isolated"
	f.request("DELETE", path+"/"+importID, map[string]int{"revision": 1}, testKey, 404)
	f.request("PUT", path+"/"+importID, added, testKey, 404)
	f.store.Close()
	f.open()
	var saved services.Paper
	for _, paper := range f.site().Papers {
		if paper.ID == added.ID {
			saved = paper
		}
	}
	if saved.Title != "Revised title" || saved.Revision != 2 {
		t.Fatal(saved)
	}
	f.request("DELETE", path+"/"+saved.ID, saved, testKey, 200)
	f.request("DELETE", path+"/"+seed.ID, map[string]int{"revision": 2}, testKey, 200)
	f.store.Close()
	f.open()
	for _, paper := range f.site().Papers {
		if paper.ID == seed.ID || paper.ID == added.ID {
			t.Fatal("deleted paper reappeared")
		}
	}
}
