-- Rename only the built-in client's display label. Its ID, authorizations,
-- callback, disabled flag and original registration audit entry survive.
UPDATE oauth_client
SET name = 'CasePacket Desktop'
WHERE id = 'matterdraft-studio-desktop'
  AND client_id = 'matterdraft-studio-desktop'
  AND name = 'MatterDraft Studio Desktop';
