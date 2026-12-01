-- Register the CasePacket desktop client and preserve the built-in client's disabled state.
INSERT INTO oauth_client (
  id, client_id, name, application_type, token_endpoint_auth_method,
  redirect_uris, scopes, grant_types, response_types,
  require_pkce, skip_consent, disabled, created_at, updated_at
) VALUES (
  'casepacket-desktop', 'casepacket-desktop', 'CasePacket Desktop',
  'native', 'none', '["legal.casepacket.studio:/oauth/callback"]',
  '["openid","profile","email","offline_access"]',
  '["authorization_code","refresh_token"]', '["code"]', 1, 0,
  coalesce((SELECT disabled FROM oauth_client WHERE client_id = 'matterdraft-studio-desktop'), 0),
  unixepoch() * 1000, unixepoch() * 1000
);
--> statement-breakpoint
INSERT INTO audit_event (
  id, actor_user_id, event_type, subject_type, subject_id, event_detail, created_at
) VALUES (
  'casepacket-desktop-client-registration', NULL, 'oauth_client.register', 'oauth_client',
  'casepacket-desktop', 'Provisioned the CasePacket desktop public client',
  unixepoch() * 1000
);
--> statement-breakpoint
-- Retire audited desktop registrations while keeping their grants and audit history.
UPDATE oauth_client
SET redirect_uris = '[]', disabled = 1, updated_at = unixepoch() * 1000
WHERE client_id <> 'casepacket-desktop'
  AND name IN ('CasePacket Desktop', 'MatterDraft Studio Desktop')
  AND application_type = 'native'
  AND token_endpoint_auth_method = 'none'
  AND (
    client_id = 'matterdraft-studio-desktop'
    OR replace(redirect_uris, 'legal.matterdraft.studio:', 'legal.casepacket.studio:') IN (
      '["legal.casepacket.studio:/oauth/callback"]',
      json_quote('["legal.casepacket.studio:/oauth/callback"]'),
      '["legal.casepacket.studio:/oauth/callback","legal.casepacket.studio:/oauth/callback"]',
      json_quote('["legal.casepacket.studio:/oauth/callback","legal.casepacket.studio:/oauth/callback"]')
    )
  )
  AND EXISTS (
    SELECT 1 FROM audit_event a
    WHERE a.event_type = 'oauth_client.register'
      AND a.subject_type = 'oauth_client'
      AND a.subject_id = oauth_client.client_id
  );
