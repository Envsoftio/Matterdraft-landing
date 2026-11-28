import { client } from '../../../lib/db'
import { listAiModels } from '../../utils/ai-model-registry'
import { applicationRoute } from '../../utils/application-error'
import { requireStaff } from '../../utils/customer-account'

export default applicationRoute('/api/internal/ai-models', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  await requireStaff(event, 'super_admin')
  return { models: await listAiModels(client) }
})
