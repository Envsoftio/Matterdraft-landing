import { client } from '../../../lib/db'
import { sendAccountEmail } from '../../../lib/mail'
import { applicationFailure, applicationRoute } from '../../utils/application-error'
import { issueDesktopLicence } from '../../utils/desktop-licence'
import { readDesktopLicenceRequest } from '../../utils/desktop-licence-request'
import { portalRequestOrigin } from '../../utils/portal-request-origin'

export default applicationRoute('/api/desktop/licence', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { body, accountId, userId } = await readDesktopLicenceRequest(event)
  const { action, computer } = body
  if (action !== 'activate' && action !== 'refresh') applicationFailure(422)
  const result = await issueDesktopLicence(client, accountId, userId, action, computer)
  if (result.status !== 'active') return result
  const { computerAdded, ...grant } = result
  const origin = portalRequestOrigin(event)
  if (computerAdded && origin) {
    const url = new URL('/a/' + encodeURIComponent(accountId) + '/computers', origin).href
    try {
      const {
        rows: [holder],
      } = await client.execute({
        sql: 'SELECT email FROM user WHERE id=? AND email_verified=1',
        args: [userId],
      })
      if (typeof holder?.email === 'string') {
        await sendAccountEmail(holder.email, url, { kind: 'computer-added' })
      }
    } catch {
      // A mail failure cannot invalidate a committed registration or grant.
      console.error('CasePacket computer registration email failed')
    }
  }
  return grant
})
