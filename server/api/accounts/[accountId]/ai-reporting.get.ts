import { client } from '../../../../lib/db'
import { readOwnAiReporting } from '../../../utils/ai-reporting'
import { applicationRoute } from '../../../utils/application-error'
import { requireAccount } from '../../../utils/customer-account'

export default applicationRoute('/api/accounts/[accountId]/ai-reporting', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { account, user } = await requireAccount(event, getRouterParam(event, 'accountId') || '')
  return { installations: await readOwnAiReporting(client, user.id, account.id) }
})
