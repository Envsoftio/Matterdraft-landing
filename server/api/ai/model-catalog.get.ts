import { client } from '../../../lib/db'
import { modelCatalog } from '../../utils/ai-models'
import { publishedModelCatalog } from '../../utils/ai-model-registry'
import { applicationFailure, applicationRoute } from '../../utils/application-error'
import { signedModelCatalog } from '../../utils/ai-catalog'

export default applicationRoute('/api/ai/model-catalog', async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  const query = getQuery(event)
  if (query.catalog === 'signed') {
    if (query.version !== '3') applicationFailure(422)
    return signedModelCatalog(client, query.channel ?? 'stable')
  }
  if (query.catalog === 'published') {
    // Older desktop builds reject additional catalog fields.
    return publishedModelCatalog(client, query.model_ids === '1')
  }
  return modelCatalog(client, { legacySearch: query.quantization !== 'q8' })
})
