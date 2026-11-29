import { applicationFailure, applicationRoute } from '../../../utils/application-error'
import { requireDesktopUpdateAccount } from '../../../utils/desktop-update-account'
import {
  getDesktopUpdateManifest,
  isDesktopUpdateChannel,
} from '../../../utils/desktop-update-releases'

export default applicationRoute('/api/desktop/updates/[channel]', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const channel = getRouterParam(event, 'channel')
  if (channel === 'verification') return sendNoContent(event)
  if (!isDesktopUpdateChannel(channel)) applicationFailure(404)
  await requireDesktopUpdateAccount(event)
  const origin = process.env.BETTER_AUTH_URL || 'http://localhost:3000'
  const manifest = await getDesktopUpdateManifest(channel, origin)
  return manifest ?? sendNoContent(event)
})
