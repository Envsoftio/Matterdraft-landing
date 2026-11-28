import { isDesktopDownloadPlatform } from '../../../../lib/desktop-download-platforms'
import { applicationFailure, applicationRoute } from '../../../utils/application-error'
import { requireAccount } from '../../../utils/customer-account'
import { getDesktopInstallers } from '../../../utils/desktop-installers'
import { readSameOriginJson } from '../../../utils/json-request'

export default applicationRoute('/api/accounts/[accountId]/download', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const accountId = getRouterParam(event, 'accountId') || ''
  await requireAccount(event, accountId)
  const { platform, version, releaseTag } = await readSameOriginJson(event)
  if (!isDesktopDownloadPlatform(platform) || typeof version !== 'string') applicationFailure(422)

  const installer = (await getDesktopInstallers()).find((entry) => entry.platform === platform)
  if (!installer) applicationFailure(404)
  if (
    version !== installer.version ||
    (installer.releaseTag && releaseTag !== installer.releaseTag)
  )
    applicationFailure(409)

  const query = new URLSearchParams({ releaseTag: installer.releaseTag })
  return { url: `/api/accounts/${encodeURIComponent(accountId)}/download/${platform}?${query}` }
})
