import { client } from '../../../../lib/db'
import { applicationRoute } from '../../../utils/application-error'
import { requireAccount } from '../../../utils/customer-account'
import { listComputers } from '../../../utils/licence-computers'

export default applicationRoute('/api/accounts/[accountId]/computers', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { account, user } = await requireAccount(event, getRouterParam(event, 'accountId') || '')
  const canManage =
    account.accountType === 'organisation' && ['owner', 'admin'].includes(account.role)
  return {
    viewerId: user.id,
    computers: await listComputers(client, account.id, user.id, canManage),
  }
})
