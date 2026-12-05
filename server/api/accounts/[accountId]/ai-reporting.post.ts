import { client } from '../../../../lib/db'
import { updateAiReporting } from '../../../utils/ai-reporting'
import { applicationFailure, applicationRoute } from '../../../utils/application-error'
import { requireAccount } from '../../../utils/customer-account'
import { readSameOriginJson } from '../../../utils/json-request'

export default applicationRoute('/api/accounts/[accountId]/ai-reporting', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { account, user } = await requireAccount(event, getRouterParam(event, 'accountId') || '')
  const input = await readSameOriginJson(event)
  if (input.action !== 'delete') applicationFailure(422)
  return updateAiReporting(client, user.id, account.id, { ...input, accountId: account.id }, true)
})
