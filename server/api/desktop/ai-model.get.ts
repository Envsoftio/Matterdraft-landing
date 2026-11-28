import { auth } from '../../../lib/auth'
import { client } from '../../../lib/db'
import { modelAvailability, modelCatalog } from '../../utils/ai-models'
import { applicationFailure, applicationRoute } from '../../utils/application-error'

export default applicationRoute('/api/desktop/ai-model', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const authorization = getHeader(event, 'authorization')
  if (!authorization || !/^Bearer [^\s,]+$/i.test(authorization)) applicationFailure(401)
  const profile = await auth.api.oauth2UserInfo({ headers: new Headers({ authorization }) })
  if (
    !('matterdraft_accounts' in profile) ||
    !Array.isArray(profile.matterdraft_accounts) ||
    profile.matterdraft_accounts.length === 0 ||
    !('email_verified' in profile) ||
    profile.email_verified !== true
  )
    applicationFailure(403)
  if (getQuery(event).models === '1') return modelCatalog(client)
  const { enabled, model } = await modelAvailability(client)
  return {
    enabled,
    model: { id: model.id, revision: model.revision, bytes: model.bytes, sha256: model.sha256 },
  }
})
