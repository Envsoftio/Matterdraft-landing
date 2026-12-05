import { casePacketEnv } from '../../lib/casepacket-env.mjs'
import {
  desktopDownloadPlatforms,
  parseDesktopDownloadPlatforms,
  type DesktopDownloadPlatform,
} from '../../lib/desktop-download-platforms.ts'
import { applicationFailure } from './application-error.ts'
import {
  findReleaseAsset,
  isPublishedRelease,
  readGithubReleaseJson,
  stableReleaseTag,
  unsignedReleaseTag,
  type GithubAsset,
  type GithubRelease,
} from './desktop-releases.ts'

type Installer = {
  platform: DesktopDownloadPlatform
  version: string
  requirements: string
  notarized: boolean | null
  extension: 'dmg' | 'exe' | 'AppImage'
  unsigned: boolean
  releaseTag: string
  macAppBundle?: 'CasePacket.app'
  asset: GithubAsset
}

const installerPackages = {
  'macos-arm64': {
    label: 'macOS-arm64',
    requirements: 'macOS 14 or later',
  },
  'macos-x64': {
    label: 'macOS-x64',
    requirements: 'macOS 14 or later',
  },
  'windows-x64': {
    label: 'Windows-x64',
    requirements: '64-bit Windows',
  },
  'linux-x64': {
    label: 'Linux-x64',
    requirements: '64-bit Linux with AppImage support',
  },
} as const satisfies Record<DesktopDownloadPlatform, { label: string; requirements: string }>
export function enabledInstallerPlatforms() {
  return parseDesktopDownloadPlatforms(casePacketEnv('DESKTOP_PLATFORMS'))
}

let cached: { configuration: string; expires: number; installers: Installer[] } | undefined

function completeInstallers(
  release: GithubRelease,
  platforms: DesktopDownloadPlatform[],
): Installer[] | undefined {
  const version = release.tag_name.slice(1).split('-')[0]
  if (!version) return
  const unsigned = unsignedReleaseTag.test(release.tag_name)
  const suffix = release.prerelease ? '-unsigned' : ''
  const installers = platforms.map((platform): Installer | null => {
    const config = installerPackages[platform]
    const { extension } = desktopDownloadPlatforms[platform]
    const name = `CasePacket-${version}-${config.label}${suffix}.${extension}`
    const asset = findReleaseAsset(release, name)
    if (!asset) return null
    const mac = platform.startsWith('macos-')
    return {
      platform,
      version,
      requirements: config.requirements,
      notarized: mac ? !unsigned : null,
      extension,
      unsigned,
      releaseTag: release.tag_name,
      ...(mac && { macAppBundle: 'CasePacket.app' }),
      asset,
    }
  })
  if (installers.every((installer) => installer !== null)) return installers
}

export async function getDesktopInstallers(): Promise<Installer[]> {
  const platforms = enabledInstallerPlatforms()
  if (!platforms.length) return []
  const configuration = platforms.join(',')
  if (cached?.configuration === configuration && cached.expires > Date.now())
    return cached.installers

  const releases = await readGithubReleaseJson('/releases?per_page=30')
  if (!Array.isArray(releases)) applicationFailure(503, 'release_feed_invalid')

  const published = releases.filter(isPublishedRelease)
  const stable = published
    .filter((release) => !release.prerelease && stableReleaseTag.test(release.tag_name))
    .sort((a, b) => b.tag_name.localeCompare(a.tag_name, 'en', { numeric: true }))
  const unsigned = published
    .filter((release) => unsignedReleaseTag.test(release.tag_name))
    .sort((a, b) => Number(b.tag_name.split('.').at(-1)) - Number(a.tag_name.split('.').at(-1)))

  for (const release of [...stable, ...unsigned]) {
    const installers = completeInstallers(release, platforms)
    if (installers) {
      cached = { configuration, expires: Date.now() + 5 * 60_000, installers }
      return installers
    }
  }

  cached = { configuration, expires: Date.now() + 60_000, installers: [] }
  return []
}

export async function listDesktopInstallers() {
  const installers = await getDesktopInstallers()
  return installers.map(({ asset, ...entry }) => entry)
}

export async function getDesktopInstaller(platform: DesktopDownloadPlatform) {
  if (!enabledInstallerPlatforms().includes(platform)) applicationFailure(404)
  const installer = (await getDesktopInstallers()).find((entry) => entry.platform === platform)
  if (!installer) applicationFailure(404)
  return installer
}
