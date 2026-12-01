import { client } from '../../../lib/db'
import { modelCatalog } from '../../utils/ai-models'
import { publishedModelCatalog } from '../../utils/ai-model-registry'
import { applicationRoute } from '../../utils/application-error'

export default applicationRoute('/api/ai/model-catalog', async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const query = getQuery(event)
  if (query.catalog === 'published') {
    // Older desktop builds reject additional catalog fields.
    return publishedModelCatalog(client, query.model_ids === '1')
  }
  return modelCatalog(client, query.quantization === 'q8' ? 'q8' : 'legacy')
})
