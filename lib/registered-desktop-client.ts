import { client } from './db'

// Keep the public client ID in sync with desktop_account.rs.
export const builtInDesktopClientId = 'casepacket-desktop'
export const desktopRedirectUri = 'legal.casepacket.studio:/oauth/callback'

export async function isRegisteredDesktopClient(clientId: string, requestedRedirectUri?: string) {
  if (
    clientId !== builtInDesktopClientId ||
    (requestedRedirectUri !== undefined && requestedRedirectUri !== desktopRedirectUri)
  )
    return false
  const { rows } = await client.execute({
    sql: `SELECT redirect_uris FROM oauth_client c
      WHERE c.id = c.client_id AND c.client_id = ? AND c.name = 'CasePacket Desktop'
        AND c.disabled = 0
        AND c.application_type = 'native' AND c.token_endpoint_auth_method = 'none'
        AND c.require_pkce = 1
        AND EXISTS (SELECT 1 FROM audit_event a WHERE a.event_type = 'oauth_client.register'
          AND a.subject_type = 'oauth_client' AND a.subject_id = c.client_id)`,
    args: [clientId],
  })
  const raw = rows[0]?.redirect_uris
  if (typeof raw !== 'string') return false
  try {
    const parsed = JSON.parse(raw)
    const redirects = typeof parsed === 'string' ? JSON.parse(parsed) : parsed
    return Array.isArray(redirects) && redirects.length === 1 && redirects[0] === desktopRedirectUri
  } catch {
    return false
  }
}
