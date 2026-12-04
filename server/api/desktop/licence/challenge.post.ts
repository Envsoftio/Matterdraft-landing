import { client } from '../../../../lib/db'
import { applicationRoute } from '../../../utils/application-error'
import { readDesktopLicenceRequest } from '../../../utils/desktop-licence-request'
import { createComputerChallenge } from '../../../utils/licence-computers'

export default applicationRoute('/api/desktop/licence/challenge', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { body, accountId, userId } = await readDesktopLicenceRequest(event)
  return createComputerChallenge(client, accountId, userId, body)
})
