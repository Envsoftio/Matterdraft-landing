import type { H3Event } from 'h3'
import { auth } from '../../lib/auth'
import { applicationFailure } from './application-error'

export async function requireDesktopUpdateAccount(event: H3Event) {
  const authorization = getHeader(event, 'authorization')
  if (!authorization || !/^Bearer [^\s,]+$/i.test(authorization)) applicationFailure(401)
  const profile = await auth.api.oauth2UserInfo({ headers: new Headers({ authorization }) })
  if (
    !('casepacket_accounts' in profile) ||
    !Array.isArray(profile.casepacket_accounts) ||
    profile.casepacket_accounts.length === 0 ||
    !('email_verified' in profile) ||
    profile.email_verified !== true
  )
    applicationFailure(403)
}
