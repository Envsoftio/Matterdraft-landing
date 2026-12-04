import { client } from '../../../../lib/db'
import { applicationRoute } from '../../../utils/application-error'
import { requireAccount } from '../../../utils/customer-account'
import { readSameOriginJson } from '../../../utils/json-request'
import { changeOrganisationSeat } from '../../../utils/licence-terms'

export default applicationRoute('/api/accounts/[accountId]/licence-seats', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { account, user } = await requireAccount(event, getRouterParam(event, 'accountId') || '')
  return changeOrganisationSeat(client, account.id, user.id, await readSameOriginJson(event))
})
