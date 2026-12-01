import {
  desktopDownloadPlatforms,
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
export const requiredInstallerPlatforms = ['macos-arm64', 'windows-x64'] as const

let cached: { expires: number; installers: Installer[] } | undefined

function completeInstallers(release: GithubRelease): Installer[] | undefined {
  const version = release.tag_name.slice(1).split('-')[0]
  if (!version) return
  const unsigned = unsignedReleaseTag.test(release.tag_name)
  const suffix = release.prerelease ? '-unsigned' : ''
  const installers = Object.entries(installerPackages).map(([key, config]): Installer | null => {
    const platform = key as DesktopDownloadPlatform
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
  if (
    requiredInstallerPlatforms.every((platform) =>
      installers.some((entry) => entry?.platform === platform),
    )
  )
    return installers.filter((installer) => installer !== null)
}

export async function getDesktopInstallers(): Promise<Installer[]> {
  if (cached && cached.expires > Date.now()) return cached.installers

  const releases = await readGithubReleaseJson('/releases?per_page=30')
  if (!Array.isArray(releases)) applicationFailure(503)

  const published = releases.filter(isPublishedRelease)
  const stable = published
    .filter((release) => !release.prerelease && stableReleaseTag.test(release.tag_name))
    .sort((a, b) => b.tag_name.localeCompare(a.tag_name, 'en', { numeric: true }))
  const unsigned = published
    .filter((release) => unsignedReleaseTag.test(release.tag_name))
    .sort((a, b) => Number(b.tag_name.split('.').at(-1)) - Number(a.tag_name.split('.').at(-1)))

  for (const release of [...stable, ...unsigned]) {
    const installers = completeInstallers(release)
    if (installers) {
      cached = { expires: Date.now() + 5 * 60_000, installers }
      return installers
    }
  }

  cached = { expires: Date.now() + 60_000, installers: [] }
  return []
}

export async function listDesktopInstallers() {
  const installers = await getDesktopInstallers()
  return installers.map(({ asset, ...entry }) => entry)
}
