import { client } from '../../../lib/db'
import { listAiModels } from '../../utils/ai-model-registry'
import { readOcrRecoveryPolicy } from '../../utils/ocr-recovery-policy'
import { applicationRoute } from '../../utils/application-error'
import { requireStaff } from '../../utils/customer-account'
import { listCatalogVariants, soloCatalogApproval } from '../../utils/ai-catalog'

export default applicationRoute('/api/internal/ai-models', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  await requireStaff(event, 'super_admin')
  const [models, ocrRecovery, variants] = await Promise.all([
    listAiModels(client),
    readOcrRecoveryPolicy(client),
    listCatalogVariants(client),
  ])
  return { models, ocrRecovery, variants, soloApproval: soloCatalogApproval() }
})
