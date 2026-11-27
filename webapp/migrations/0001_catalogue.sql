CREATE TABLE members (
  id TEXT PRIMARY KEY NOT NULL,
  profile TEXT,
  revision INTEGER NOT NULL
);
CREATE TABLE imported_papers (
  dblp_key TEXT PRIMARY KEY NOT NULL,
  paper TEXT NOT NULL
);

-- Serialize duplicate checks across concurrent publication edits and imports.
CREATE TABLE catalogue_version (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL
);
INSERT INTO catalogue_version VALUES (1, 0);
