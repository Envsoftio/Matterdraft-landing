import { getHeader, type H3Event } from 'h3'
import { auth } from '../../lib/auth'
import { applicationFailure } from './application-error'
import { readJsonBytes } from './json-request'

export async function readDesktopLicenceRequest(event: H3Event) {
  const authorization = getHeader(event, 'authorization')
  if (!authorization || !/^Bearer [^\s,]+$/i.test(authorization)) applicationFailure(401)
  const profile = await auth.api.oauth2UserInfo({ headers: new Headers({ authorization }) })
  if (
    !('casepacket_accounts' in profile) ||
    !Array.isArray(profile.casepacket_accounts) ||
    !('email_verified' in profile) ||
    profile.email_verified !== true ||
    typeof profile.sub !== 'string'
  )
    applicationFailure(403)
  const bytes = await readJsonBytes(event, 4096)
  let parsed: unknown
  try {
    parsed = JSON.parse(bytes.toString('utf8'))
  } catch {
    applicationFailure(400)
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) applicationFailure(422)
  const body = parsed as Record<string, unknown>
  const { accountId } = body
  if (typeof accountId !== 'string' || !accountId || accountId.length > 128) applicationFailure(422)
  return {
    body,
    accountId,
    userId: profile.sub,
  }
}
