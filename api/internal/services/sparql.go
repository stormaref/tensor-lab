package services

import (
	"context"
	"encoding/json"
	"net/http"
	"net/url"
	"strconv"
	"strings"
)

// The PID substituted here has already passed authorPID validation.
// Use signature ordinals to preserve bylines, including editors for edited works.
const bibliographyQuery = `PREFIX d: <https://dblp.org/rdf/schema#>
SELECT DISTINCT ?paper ?title ?year ?type ?profile ?name ?ordinal ?venue ?doi WHERE {
  VALUES ?person { <https://dblp.org/pid/PERSON_PID> }
  ?paper d:createdBy ?person ; d:title ?title ; d:yearOfPublication ?year .
  OPTIONAL { ?person d:primaryCreatorName ?profile }
  OPTIONAL { ?paper d:bibtexType ?type }
  OPTIONAL { ?paper d:publishedIn ?venue }
  OPTIONAL { ?paper d:doi ?doi }
  OPTIONAL {
    ?paper d:hasSignature ?signature .
    ?signature d:signatureDblpName ?name ; d:signatureOrdinal ?ordinal ; a ?role .
    VALUES ?role { d:AuthorSignature d:EditorSignature }
    FILTER (?role = d:AuthorSignature || NOT EXISTS { ?paper d:authoredBy [] })
  }
} ORDER BY DESC(?year) ?paper ?ordinal ?doi ?venue`

var bibtexKinds = map[string]string{
	"article":       "Journal article",
	"inproceedings": "Conference paper",
	"proceedings":   "Proceedings",
	"book":          "Book",
	"incollection":  "Book chapter",
	"phdthesis":     "PhD thesis",
	"mastersthesis": "Master’s thesis",
}

func fetchSPARQLBibliography(ctx context.Context, client *http.Client, pid string) (*Bibliography, error) {
	query := strings.Replace(bibliographyQuery, "PERSON_PID", pid, 1)
	endpoint := "https://sparql.dblp.org/sparql?" + url.Values{"query": {query}}.Encode()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/sparql-results+json")
	res, err := client.Do(req)
	if err != nil {
		return nil, failure(Upstream, "DBLP’s query service is unavailable. Retry or upload the author XML export.")
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, failure(Upstream, "DBLP’s query service is unavailable. Retry or upload the author XML export.")
	}
	data, err := readBibliography(res.Body)
	if err != nil {
		return nil, err
	}
	return parseSPARQLBibliography(data, pid)
}

func parseSPARQLBibliography(data []byte, pid string) (*Bibliography, error) {
	type binding struct{ Value string }
	var payload struct {
		Results struct{ Bindings []map[string]binding }
		Meta    struct {
			Total int `json:"result-size-total"`
		}
	}
	invalid := failure(Upstream, "DBLP returned incomplete publication data. Retry or upload the author XML export.")
	if json.Unmarshal(data, &payload) != nil || payload.Results.Bindings == nil || payload.Meta.Total > len(payload.Results.Bindings) {
		return nil, invalid
	}
	if len(payload.Results.Bindings) == 0 {
		return nil, failure(Missing, "No publications were found for this DBLP profile.")
	}

	result := &Bibliography{Author: pid}
	var current *ImportRecord
	var lastOrdinal string
	for _, row := range payload.Results.Bindings {
		key, ok := strings.CutPrefix(row["paper"].Value, "https://dblp.org/rec/")
		if !ok || !recordKey.MatchString(key) {
			return nil, invalid
		}
		if current == nil || current.Key != key {
			year, err := strconv.Atoi(row["year"].Value)
			if err != nil || year < 1000 || year > 2999 || row["title"].Value == "" {
				return nil, invalid
			}
			_, typeName, _ := strings.Cut(row["type"].Value, "#")
			kind := bibtexKinds[strings.ToLower(typeName)]
			if kind == "" {
				kind = "Publication"
			}
			result.Records = append(result.Records, ImportRecord{Key: key, Title: row["title"].Value,
				Year: year, Kind: kind, DOI: row["doi"].Value, Venue: row["venue"].Value})
			current = &result.Records[len(result.Records)-1]
			lastOrdinal = ""
		}
		if ordinal := row["ordinal"].Value; ordinal != "" && ordinal != lastOrdinal {
			if current.Authors != "" {
				current.Authors += ", "
			}
			current.Authors += row["name"].Value
			lastOrdinal = ordinal
		}
		if name := row["profile"].Value; name != "" {
			result.Author = name
		}
	}
	return result, nil
}
