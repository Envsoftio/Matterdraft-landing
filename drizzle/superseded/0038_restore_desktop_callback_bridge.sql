-- Restore the rollout bridge where an early retirement left only the CasePacket callback.
-- Keep the existing registration, disabled flag, grants and audit records.
UPDATE oauth_client
SET redirect_uris = '["legal.casepacket.studio:/oauth/callback","legal.matterdraft.studio:/oauth/callback"]'
WHERE name IN ('CasePacket Desktop', 'MatterDraft Studio Desktop')
  AND application_type = 'native'
  AND token_endpoint_auth_method = 'none'
  AND redirect_uris IN (
    '["legal.casepacket.studio:/oauth/callback"]',
    json_quote('["legal.casepacket.studio:/oauth/callback"]')
  )
  AND EXISTS (
    SELECT 1 FROM audit_event a
    WHERE a.event_type = 'oauth_client.register'
      AND a.subject_type = 'oauth_client'
      AND a.subject_id = oauth_client.client_id
  );
