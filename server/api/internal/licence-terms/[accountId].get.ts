import { client } from '../../../../lib/db'
import { applicationRoute } from '../../../utils/application-error'
import { requireStaff } from '../../../utils/customer-account'
import { listLicenceTerms } from '../../../utils/licence-terms'

export default applicationRoute('/api/internal/licence-terms/[accountId]', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  await requireStaff(event, 'super_admin')
  return { terms: await listLicenceTerms(client, getRouterParam(event, 'accountId') || '') }
})
