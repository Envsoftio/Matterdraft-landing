import { client } from '../../../lib/db'
import { changeAiModel } from '../../utils/ai-model-registry'
import { setModelAvailability } from '../../utils/ai-models'
import { applicationRoute } from '../../utils/application-error'
import { requireStaff } from '../../utils/customer-account'
import { readSameOriginJson } from '../../utils/json-request'

export default applicationRoute('/api/internal/ai-models', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const actor = await requireStaff(event, 'super_admin')
  const input = await readSameOriginJson(event)
  return Object.hasOwn(input, 'action')
    ? changeAiModel(client, actor.id, input)
    : setModelAvailability(client, actor.id, input)
})
