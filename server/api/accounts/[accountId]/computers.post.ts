import { client } from '../../../../lib/db'
import { applicationFailure, applicationRoute } from '../../../utils/application-error'
import { requireAccount, requireUser } from '../../../utils/customer-account'
import { readSameOriginJson } from '../../../utils/json-request'
import { removeComputer } from '../../../utils/licence-computers'

export default applicationRoute('/api/accounts/[accountId]/computers', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { account, user } = await requireAccount(event, getRouterParam(event, 'accountId') || '')
  const { computerId, reason } = await readSameOriginJson(event)
  if (typeof computerId !== 'string') applicationFailure(422)
  const { session } = await requireUser(event)
  const age = Date.now() - new Date(session.createdAt).getTime()
  return removeComputer(client, account.id, user.id, computerId, {
    recentlySignedIn: age >= 0 && age <= 10 * 60_000,
    reason,
  })
})
