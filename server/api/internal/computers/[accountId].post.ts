import { client } from '../../../../lib/db'
import { applicationFailure, applicationRoute } from '../../../utils/application-error'
import { requireStaff } from '../../../utils/customer-account'
import { readSameOriginJson } from '../../../utils/json-request'
import { approveComputerReplacement, removeComputer } from '../../../utils/licence-computers'

export default applicationRoute('/api/internal/computers/[accountId]', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const actor = await requireStaff(event, 'super_admin')
  const accountId = getRouterParam(event, 'accountId') || ''
  const { action, computerId, userId, reason } = await readSameOriginJson(event)
  if (action === 'approve')
    return approveComputerReplacement(client, accountId, actor.id, userId, reason)
  if (action !== 'remove' || typeof computerId !== 'string') applicationFailure(422)
  return removeComputer(client, accountId, actor.id, computerId, { staff: true, reason })
})
