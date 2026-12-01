-- Add the CasePacket callback to audited first-party registrations, including disabled clients.
-- Older registrations can store the singleton array as a JSON string.
UPDATE oauth_client
SET redirect_uris = '["legal.casepacket.studio:/oauth/callback","legal.matterdraft.studio:/oauth/callback"]'
WHERE name IN ('CasePacket Desktop', 'MatterDraft Studio Desktop')
  AND application_type = 'native'
  AND token_endpoint_auth_method = 'none'
  AND redirect_uris IN (
    '["legal.matterdraft.studio:/oauth/callback"]',
    json_quote('["legal.matterdraft.studio:/oauth/callback"]')
  )
  AND EXISTS (
    SELECT 1 FROM audit_event a
    WHERE a.event_type = 'oauth_client.register'
      AND a.subject_type = 'oauth_client'
      AND a.subject_id = oauth_client.client_id
  );
