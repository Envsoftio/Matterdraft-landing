import { client } from '../../../lib/db'
import { applicationRoute } from '../../utils/application-error'
import { readOcrRecoveryPolicy } from '../../utils/ocr-recovery-policy'

export default applicationRoute('/api/ai/ocr-recovery-policy', async (event) => {
  setHeader(event, 'Cache-Control', 'no-store')
  return readOcrRecoveryPolicy(client)
})
