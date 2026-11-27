CREATE TABLE paper_categories (
  id TEXT PRIMARY KEY NOT NULL,
  label TEXT COLLATE NOCASE NOT NULL UNIQUE
);
INSERT INTO paper_categories (id, label) VALUES
  ('learning', 'AI and machine learning'),
  ('optimization', 'Optimization and control'),
  ('numerics', 'Numerical methods'),
  ('networks', 'Network applications'),
  ('other', 'Other publications');
