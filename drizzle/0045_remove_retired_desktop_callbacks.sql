-- Strip the retired scheme from stored sign-in and sign-out callbacks.
-- Some installations stored the JSON array inside a JSON string.
WITH callback_lists AS (
  SELECT id, 'sign-in' AS purpose, redirect_uris AS uris FROM oauth_client
  UNION ALL
  SELECT id, 'sign-out', post_logout_redirect_uris FROM oauth_client
),
normalized_lists AS (
  SELECT id, purpose,
    CASE
      WHEN NOT json_valid(uris) THEN NULL
      WHEN json_type(uris) = 'text' THEN json_extract(uris, '$')
      ELSE uris
    END AS uris
  FROM callback_lists
),
callbacks AS (
  SELECT list.id, list.purpose, entry.key AS position, entry.value AS uri,
    entry.type = 'text' AND instr(lower(entry.value), 'legal.matterdraft.studio:') = 1 AS retired
  FROM normalized_lists AS list
  CROSS JOIN json_each(CASE WHEN json_valid(list.uris) THEN
    CASE WHEN json_type(list.uris) = 'array' THEN list.uris END
  END) AS entry
),
updated_lists AS (
  -- Sort in the subquery for compatibility with Turso's SQL parser.
  SELECT removed.id, removed.purpose, (
    SELECT json_group_array(uri)
    FROM (
      SELECT kept.uri
      FROM callbacks AS kept
      WHERE kept.id = removed.id AND kept.purpose = removed.purpose AND NOT kept.retired
      ORDER BY kept.position
    )
  ) AS uris
  FROM (SELECT DISTINCT id, purpose FROM callbacks WHERE retired) AS removed
)
UPDATE oauth_client AS client
SET redirect_uris = coalesce((
      SELECT CASE
        WHEN client.id = 'casepacket-desktop' AND client.client_id = client.id
          THEN '["legal.casepacket.studio:/oauth/callback"]'
        ELSE uris
      END
      FROM updated_lists WHERE id = client.id AND purpose = 'sign-in'
    ), client.redirect_uris),
    post_logout_redirect_uris = coalesce((
      SELECT uris FROM updated_lists WHERE id = client.id AND purpose = 'sign-out'
    ), client.post_logout_redirect_uris),
    updated_at = unixepoch() * 1000
WHERE client.id IN (SELECT id FROM updated_lists);
