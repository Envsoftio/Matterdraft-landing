import { randomUUID } from 'node:crypto'
import { client } from '../../../../../lib/db'
import { isDesktopDownloadPlatform } from '../../../../../lib/desktop-download-platforms'
import { applicationFailure, applicationRoute } from '../../../../utils/application-error'
import { requireAccount } from '../../../../utils/customer-account'
import { getDesktopInstallers } from '../../../../utils/desktop-installers'
import { sendReleaseAsset } from '../../../../utils/desktop-release-response'

export default applicationRoute('/api/accounts/[accountId]/download/[platform]', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { user } = await requireAccount(event, getRouterParam(event, 'accountId') || '')
  const requestSite = getHeader(event, 'sec-fetch-site')
  if (requestSite && requestSite !== 'same-origin') applicationFailure(403)
  const platform = getRouterParam(event, 'platform')
  const { releaseTag } = getQuery(event)
  if (!isDesktopDownloadPlatform(platform) || typeof releaseTag !== 'string')
    applicationFailure(422)
  const installer = (await getDesktopInstallers()).find((entry) => entry.platform === platform)
  if (!installer) applicationFailure(404)
  if (releaseTag !== installer.releaseTag) applicationFailure(409)

  await client.execute({
    sql: `INSERT INTO desktop_download (id, user_id, platform, version, requested_at)
      VALUES (?, ?, ?, ?, ?)`,
    args: [randomUUID(), user.id, installer.platform, installer.releaseTag, Date.now()],
  })
  return sendReleaseAsset(event, installer.asset)
})
