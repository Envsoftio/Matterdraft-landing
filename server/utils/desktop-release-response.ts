import type { H3Event } from 'h3'
import { applicationFailure } from './application-error'
import { openReleaseAsset, type GithubAsset } from './desktop-releases'

export async function sendReleaseAsset(event: H3Event, asset: GithubAsset) {
  const opened = await openReleaseAsset(asset)
  if (opened.location) return sendRedirect(event, opened.location, 302)
  const body = opened.response?.body
  if (!body) applicationFailure(503)
  setHeader(event, 'Content-Type', 'application/octet-stream')
  setHeader(event, 'Content-Disposition', `attachment; filename="${asset.name}"`)
  setHeader(event, 'Content-Length', asset.size)
  return sendStream(event, body)
}
