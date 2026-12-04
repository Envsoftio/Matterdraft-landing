import { client } from '../../../lib/db'
import { applicationRoute } from '../../utils/application-error'
import { readJsonBytes } from '../../utils/json-request'
import { handlePaymentWebhook } from '../../utils/licence-purchases'

export default applicationRoute('/api/webhooks/razorpay', async (event) => {
  const bytes = await readJsonBytes(event, 64 * 1024)
  return handlePaymentWebhook(client, bytes, getHeader(event, 'x-razorpay-signature'))
})
