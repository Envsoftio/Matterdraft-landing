import { auth } from '../../../lib/auth'
import { client } from '../../../lib/db'
import { REPORT_BYTES, updateAiReporting } from '../../utils/ai-reporting'
import { applicationFailure, applicationRoute } from '../../utils/application-error'
import { readJsonBytes } from '../../utils/json-request'
import { casePacketEnv } from '../../../lib/casepacket-env.mjs'

export default applicationRoute('/api/desktop/ai-reporting', async (event) => {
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
  let parsed: unknown
  const bytes = await readJsonBytes(event, REPORT_BYTES)
  try {
    parsed = JSON.parse(bytes.toString('utf8'))
  } catch {
    applicationFailure(400)
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) applicationFailure(422)
  const data = parsed as Record<string, unknown>
  if (typeof data.accountId !== 'string' || data.accountId.length > 128) applicationFailure(422)
  const turningOff =
    data.action === 'delete' || (data.action === 'consent' && data.enabled === false)
  if (!turningOff && casePacketEnv('AI_REPORTING_ENABLED') !== 'true') applicationFailure(503)
  return updateAiReporting(client, profile.sub, data.accountId, data)
})
