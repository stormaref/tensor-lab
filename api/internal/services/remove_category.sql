-- Keep old single-category records readable and preserve manual research tags.
WITH removed(id) AS (VALUES (?)),
affected AS (
  SELECT dblp_key, paper,
    coalesce(json_extract(paper, '$.groups'), json_array(json_extract(paper, '$.group'))) AS ids
  FROM imported_papers
),
remaining AS (
  SELECT dblp_key, paper,
    (SELECT json_group_array(value) FROM json_each(ids) WHERE value != removed.id) AS kept
  FROM affected, removed
  WHERE removed.id IN (SELECT value FROM json_each(ids))
),
reassigned AS (
  SELECT dblp_key, paper, CASE WHEN kept = '[]' THEN '["other"]' ELSE kept END AS ids
  FROM remaining
)
UPDATE imported_papers AS target SET paper =
  CASE WHEN src.dblp_key LIKE 'manual:%' OR src.dblp_key LIKE 'seed:%' THEN
    json_set(src.paper, '$.group', 'other', '$.revision', max(1, coalesce(json_extract(src.paper, '$.revision'), 1)) + 1)
  ELSE
    json_set(src.paper, '$.groups', json(src.ids), '$.group', json_extract(src.ids, '$[0]'), '$.areas',
      json((SELECT json_group_array(label) FROM json_each(src.ids) j
            JOIN paper_categories c ON c.id = j.value WHERE c.id != 'other')))
  END
FROM reassigned src WHERE src.dblp_key = target.dblp_key
