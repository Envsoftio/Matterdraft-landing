import { applicationFailure, applicationRoute } from '../../../../../utils/application-error'
import { sendReleaseAsset } from '../../../../../utils/desktop-release-response'
import { requireDesktopUpdateAccount } from '../../../../../utils/desktop-update-account'
import {
  getDesktopUpdateAsset,
  isDesktopUpdateChannel,
  isDesktopUpdatePlatform,
} from '../../../../../utils/desktop-update-releases'

export default applicationRoute(
  '/api/desktop/updates/[channel]/[tag]/[platform]',
  async (event) => {
    setHeader(event, 'Cache-Control', 'private, no-store')
    const channel = getRouterParam(event, 'channel')
    const tag = getRouterParam(event, 'tag')
    const platform = getRouterParam(event, 'platform')
    if (!isDesktopUpdateChannel(channel) || !tag || !isDesktopUpdatePlatform(platform))
      applicationFailure(404)
    await requireDesktopUpdateAccount(event)
    return sendReleaseAsset(event, await getDesktopUpdateAsset(channel, tag, platform))
  },
)
