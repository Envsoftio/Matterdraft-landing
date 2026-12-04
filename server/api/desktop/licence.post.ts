import { auth } from '../../../lib/auth'
import { client } from '../../../lib/db'
import { applicationFailure, applicationRoute } from '../../utils/application-error'
import { issueDesktopLicence } from '../../utils/desktop-licence'
import { readJsonBytes } from '../../utils/json-request'

export default applicationRoute('/api/desktop/licence', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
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
  let body: unknown
  try {
    body = JSON.parse(bytes.toString('utf8'))
  } catch {
    applicationFailure(400)
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) applicationFailure(422)
  const { accountId, action } = body as Record<string, unknown>
  if (
    typeof accountId !== 'string' ||
    !accountId ||
    accountId.length > 128 ||
    (action !== 'activate' && action !== 'refresh')
  )
    applicationFailure(422)
  return issueDesktopLicence(client, accountId, profile.sub, action)
})
