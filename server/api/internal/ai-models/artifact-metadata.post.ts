import { fetchAiArtifactMetadata } from '../../../utils/ai-artifact-metadata'
import { applicationRoute } from '../../../utils/application-error'
import { requireStaff } from '../../../utils/customer-account'
import { readSameOriginJson } from '../../../utils/json-request'

export default applicationRoute('/api/internal/ai-models/artifact-metadata', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  await requireStaff(event, 'super_admin')
  const { url } = await readSameOriginJson(event)
  return fetchAiArtifactMetadata(url)
})
