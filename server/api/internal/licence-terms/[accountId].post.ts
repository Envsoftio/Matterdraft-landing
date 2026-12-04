import { client } from '../../../../lib/db'
import { applicationRoute } from '../../../utils/application-error'
import { requireStaff } from '../../../utils/customer-account'
import { readSameOriginJson } from '../../../utils/json-request'
import { changeLicenceTerm } from '../../../utils/licence-terms'

export default applicationRoute('/api/internal/licence-terms/[accountId]', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const actor = await requireStaff(event, 'super_admin')
  return changeLicenceTerm(
    client,
    getRouterParam(event, 'accountId') || '',
    actor.id,
    await readSameOriginJson(event),
  )
})
