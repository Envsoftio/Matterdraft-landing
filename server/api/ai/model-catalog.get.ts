import { client } from '../../../lib/db'
import { modelCatalog } from '../../utils/ai-models'
import { applicationRoute } from '../../utils/application-error'

export default applicationRoute('/api/ai/model-catalog', async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  return modelCatalog(client)
})
