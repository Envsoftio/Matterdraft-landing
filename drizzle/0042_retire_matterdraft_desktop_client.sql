-- Retire the audited client restored by 0041 and keep its registration history.
UPDATE oauth_client
SET redirect_uris = '[]', disabled = 1, updated_at = unixepoch() * 1000
WHERE id = 'matterdraft-studio-desktop'
  AND client_id = id
  AND (disabled IS NOT 1 OR redirect_uris IS NOT '[]')
  AND EXISTS (
    SELECT 1 FROM audit_event a
    WHERE a.id = 'builtin-desktop-client-registration'
      AND a.event_type = 'oauth_client.register'
      AND a.subject_type = 'oauth_client' AND a.subject_id = oauth_client.client_id
  );
