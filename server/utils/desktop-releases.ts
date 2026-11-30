import { applicationFailure } from './application-error.ts'
import { casePacketEnv } from '../../lib/casepacket-env.mjs'

const releaseApi = 'https://api.github.com/repos/Envsoftio/advocate_app'
const cdnHosts = new Set([
  'release-assets.githubusercontent.com',
  'objects.githubusercontent.com',
  'github-releases.githubusercontent.com',
])

export const stableReleaseTag = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/
export const unsignedReleaseTag = /^v\d+\.\d+\.\d+-unsigned\.[1-9]\d*$/

export type GithubAsset = { id: number; name: string; size: number }
export type GithubRelease = {
  tag_name: string
  draft: boolean
  prerelease: boolean
  assets: GithubAsset[]
}

async function githubRequest(path: string, accept: string, timeout = 10_000) {
  const token = casePacketEnv('RELEASES_GITHUB_TOKEN')?.trim()
  if (!token) applicationFailure(503)
  try {
    return await fetch(releaseApi + path, {
      headers: {
        Accept: accept,
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(timeout),
    })
  } catch {
    applicationFailure(503)
  }
}

export async function readGithubReleaseJson(path: string, allowMissing = false): Promise<unknown> {
  const accept = 'application/vnd.github+json'
  const response = await githubRequest(path, accept)
  if (allowMissing && response.status === 404) {
    // GitHub also returns 404 when a credential cannot access a private repository.
    const access = await githubRequest('/releases?per_page=1', accept)
    if (!access.ok) applicationFailure(503)
    await access.body?.cancel()
    return null
  }
  if (!response.ok) applicationFailure(503)
  return parseGithubJson(response)
}

async function parseGithubJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    applicationFailure(503)
  }
}

export function isPublishedRelease(value: unknown): value is GithubRelease {
  if (!value || typeof value !== 'object') return false
  const release = value as Partial<GithubRelease>
  return (
    release.draft === false &&
    typeof release.prerelease === 'boolean' &&
    typeof release.tag_name === 'string' &&
    Array.isArray(release.assets)
  )
}

export function findReleaseAsset(release: GithubRelease, name: string): GithubAsset | undefined {
  return release.assets.find(
    (asset) =>
      asset?.name === name &&
      Number.isSafeInteger(asset.id) &&
      asset.id > 0 &&
      Number.isSafeInteger(asset.size) &&
      asset.size > 0,
  )
}

// Each previously published release keeps its original asset names.
export const desktopReleaseBrands = [
  { prefix: 'CasePacket', macAppBundle: 'CasePacket.app' },
  { prefix: 'MatterDraft-Studio', macAppBundle: 'MatterDraft Studio.app' },
] as const

export async function openReleaseAsset(asset: GithubAsset) {
  const response = await githubRequest(
    `/releases/assets/${asset.id}`,
    'application/octet-stream',
    asset.name === 'latest.json' ? 10_000 : 15 * 60_000,
  )
  if (
    response.status === 200 &&
    response.body &&
    (asset.name === 'latest.json' || !response.headers.get('content-type')?.includes('json'))
  )
    return { response }
  if (response.status !== 302) applicationFailure(503)
  let url: URL
  try {
    url = new URL(response.headers.get('location') || '')
  } catch {
    applicationFailure(503)
  }
  if (
    url.protocol !== 'https:' ||
    !cdnHosts.has(url.hostname) ||
    url.port ||
    url.username ||
    url.password ||
    url.hash
  )
    applicationFailure(503)
  return { location: url.href }
}

export async function readReleaseManifest(asset: GithubAsset): Promise<unknown> {
  if (asset.size > 256 * 1024) applicationFailure(503)
  const opened = await openReleaseAsset(asset)
  if (opened.response) return parseGithubJson(opened.response)
  try {
    const response = await fetch(opened.location, {
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
    if (response.ok) return await parseGithubJson(response)
  } catch {
    applicationFailure(503)
  }
  applicationFailure(503)
}
