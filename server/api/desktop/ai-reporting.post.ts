import { auth } from '../../../lib/auth'
import { client } from '../../../lib/db'
import { updateAiReporting } from '../../utils/ai-reporting'
import { applicationFailure, applicationRoute } from '../../utils/application-error'
import { readJsonBytes } from '../../utils/json-request'
import { casePacketEnv } from '../../../lib/casepacket-env.mjs'

export default applicationRoute('/api/desktop/ai-reporting', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  if (casePacketEnv('AI_REPORTING_ENABLED') !== 'true') applicationFailure(503)
  const authorization = getHeader(event, 'authorization')
  if (!authorization || !/^Bearer [^\s,]+$/i.test(authorization)) applicationFailure(401)
  const profile = await auth.api.oauth2UserInfo({ headers: new Headers({ authorization }) })
  if (
    !('matterdraft_accounts' in profile) ||
    !Array.isArray(profile.matterdraft_accounts) ||
    !('email_verified' in profile) ||
    profile.email_verified !== true ||
    typeof profile.sub !== 'string'
  )
    applicationFailure(403)
  let parsed: unknown
  const bytes = await readJsonBytes(event, 8192)
  try {
    parsed = JSON.parse(bytes.toString('utf8'))
  } catch {
    applicationFailure(400)
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) applicationFailure(422)
  const data = parsed as Record<string, unknown>
  if (typeof data.accountId !== 'string' || data.accountId.length > 128) applicationFailure(422)
  return updateAiReporting(client, profile.sub, data.accountId, data)
})
