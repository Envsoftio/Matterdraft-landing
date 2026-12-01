-- Restore only the built-in client retired by 0039. The replacement's disabled
-- flag records the built-in client's previous state. Preserve grants and IDs.
UPDATE oauth_client AS previous
SET redirect_uris = '["legal.matterdraft.studio:/oauth/callback"]',
    disabled = 0,
    updated_at = unixepoch() * 1000
WHERE previous.id = 'matterdraft-studio-desktop'
  AND previous.client_id = previous.id
  AND previous.name = 'CasePacket Desktop'
  AND previous.redirect_uris = '[]'
  AND previous.disabled = 1
  AND previous.application_type = 'native'
  AND previous.token_endpoint_auth_method = 'none'
  AND previous.require_pkce = 1
  AND EXISTS (
    SELECT 1 FROM audit_event a
    WHERE a.id = 'builtin-desktop-client-registration'
      AND a.event_type = 'oauth_client.register'
      AND a.subject_type = 'oauth_client' AND a.subject_id = previous.client_id
  )
  AND EXISTS (
    SELECT 1 FROM oauth_client replacement JOIN audit_event a
      ON a.id = 'casepacket-desktop-client-registration'
      AND a.event_type = 'oauth_client.register'
      AND a.subject_type = 'oauth_client' AND a.subject_id = replacement.client_id
    WHERE replacement.id = 'casepacket-desktop' AND replacement.client_id = replacement.id
      AND replacement.disabled = 0 AND replacement.updated_at = replacement.created_at
      AND previous.updated_at BETWEEN a.created_at AND a.created_at + 1000
  );
