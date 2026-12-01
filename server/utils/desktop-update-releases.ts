import { applicationFailure } from './application-error.ts'
import {
  findReleaseAsset,
  isPublishedRelease,
  readGithubReleaseJson,
  readReleaseManifest,
  stableReleaseTag,
  unsignedReleaseTag,
  type GithubRelease,
} from './desktop-releases.ts'

const updatePackages = {
  'darwin-aarch64': 'macOS-arm64.app.tar.gz',
  'darwin-x86_64': 'macOS-x64.app.tar.gz',
  'windows-x86_64': 'Windows-x64.exe',
  'linux-x86_64': 'Linux-x64.AppImage',
} as const

export function isDesktopUpdateChannel(channel: unknown): channel is 'stable' | 'unsigned' {
  return channel === 'stable' || channel === 'unsigned'
}
type UpdateChannel = 'stable' | 'unsigned'
type UpdatePlatform = keyof typeof updatePackages
const requiredPlatforms = new Set<UpdatePlatform>(['darwin-aarch64', 'windows-x86_64'])

export function isDesktopUpdatePlatform(platform: unknown): platform is UpdatePlatform {
  return typeof platform === 'string' && Object.hasOwn(updatePackages, platform)
}

function updateAsset(release: GithubRelease, platform: UpdatePlatform) {
  const version = release.tag_name.slice(1).split('-')[0]
  return findReleaseAsset(release, `CasePacket-${version}-${updatePackages[platform]}`)
}

function matchesChannel(channel: UpdateChannel, tag: string) {
  return (channel === 'stable' ? stableReleaseTag : unsignedReleaseTag).test(tag)
}

async function releaseByTag(channel: UpdateChannel, tag: string) {
  if (!matchesChannel(channel, tag)) return null
  const release = await readGithubReleaseJson(`/releases/tags/${tag}`, true)
  return isPublishedRelease(release) && !release.prerelease && release.tag_name === tag
    ? release
    : null
}

async function channelRelease(channel: UpdateChannel) {
  if (channel === 'stable') {
    const release = await readGithubReleaseJson('/releases/latest', true)
    return isPublishedRelease(release) &&
      !release.prerelease &&
      matchesChannel(channel, release.tag_name)
      ? release
      : null
  }
  const pointer = await readGithubReleaseJson(
    '/contents/latest.json?ref=desktop-unsigned-updates',
    true,
  )
  if (pointer === null) return null
  const file = pointer as { encoding?: unknown; content?: unknown }
  if (
    file.encoding !== 'base64' ||
    typeof file.content !== 'string' ||
    file.content.length > 350_000
  )
    applicationFailure(503)
  let version: unknown
  try {
    version = JSON.parse(Buffer.from(file.content, 'base64').toString()).version
  } catch {
    applicationFailure(503)
  }
  if (typeof version !== 'string' || !matchesChannel(channel, `v${version}`))
    applicationFailure(503)
  return releaseByTag(channel, `v${version}`)
}

export async function getDesktopUpdateManifest(channel: UpdateChannel, portalOrigin: string) {
  const release = await channelRelease(channel)
  if (
    !release?.assets.some(
      (asset) => typeof asset?.name === 'string' && asset.name.startsWith('CasePacket-'),
    )
  )
    return null
  const metadata = findReleaseAsset(release, 'latest.json')
  if (!metadata) applicationFailure(503)
  const payload = (await readReleaseManifest(metadata)) as {
    version?: unknown
    notes?: unknown
    pub_date?: unknown
    platforms?: Partial<Record<UpdatePlatform, { signature?: unknown }>>
  } | null
  const version = release.tag_name.slice(1)
  if (payload?.version !== version) applicationFailure(503)
  const platforms = Object.fromEntries(
    (Object.keys(updatePackages) as UpdatePlatform[]).flatMap((platform) => {
      const entry = payload.platforms?.[platform]
      const asset = updateAsset(release, platform)
      if (entry === undefined && !asset && !requiredPlatforms.has(platform)) return []
      const signature = entry?.signature
      if (typeof signature !== 'string' || !signature.trim() || !asset) applicationFailure(503)
      const path = `/api/desktop/updates/${channel}/${release.tag_name}/${platform}`
      return [[platform, { signature, url: new URL(path, portalOrigin).href }]]
    }),
  )
  return {
    version,
    ...(typeof payload.notes === 'string' ? { notes: payload.notes } : {}),
    ...(typeof payload.pub_date === 'string' ? { pub_date: payload.pub_date } : {}),
    platforms,
  }
}

export async function getDesktopUpdateAsset(
  channel: UpdateChannel,
  tag: string,
  platform: UpdatePlatform,
) {
  const release = await releaseByTag(channel, tag)
  if (!release) applicationFailure(404)
  const asset = updateAsset(release, platform)
  if (!asset) applicationFailure(404)
  return asset
}
