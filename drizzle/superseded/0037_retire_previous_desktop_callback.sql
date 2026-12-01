-- Retire the previous scheme on audited first-party desktop clients.
-- Match only the known singleton or paired callbacks in either historical JSON encoding.
UPDATE oauth_client
SET redirect_uris = callback.current_uris
FROM (
  SELECT 'legal.matterdraft.studio:' AS retired_scheme,
         'legal.casepacket.studio:' AS current_scheme,
         '["legal.casepacket.studio:/oauth/callback"]' AS current_uris,
         '["legal.casepacket.studio:/oauth/callback","legal.casepacket.studio:/oauth/callback"]' AS paired_uris
) AS callback
WHERE name IN ('CasePacket Desktop', 'MatterDraft Studio Desktop')
  AND application_type = 'native'
  AND token_endpoint_auth_method = 'none'
  AND instr(redirect_uris, callback.retired_scheme) > 0
  AND replace(redirect_uris, callback.retired_scheme, callback.current_scheme) IN (
    callback.current_uris, json_quote(callback.current_uris),
    callback.paired_uris, json_quote(callback.paired_uris)
  )
  AND EXISTS (
    SELECT 1 FROM audit_event a
    WHERE a.event_type = 'oauth_client.register'
      AND a.subject_type = 'oauth_client'
      AND a.subject_id = oauth_client.client_id
  );
