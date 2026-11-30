import type { DesktopDownloadPlatform } from '../../lib/desktop-download-platforms'
import { applicationFailure } from './application-error.ts'
import {
  desktopReleaseBrands,
  findReleaseAsset,
  isPublishedRelease,
  readGithubReleaseJson,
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
  unsigned: true
  releaseTag: string
  macAppBundle?: (typeof desktopReleaseBrands)[number]['macAppBundle']
  asset: GithubAsset
}

const installerPackages = {
  'macos-arm64': {
    label: 'macOS-arm64',
    requirements: 'macOS 14 or later',
    extension: 'dmg',
  },
  'macos-x64': {
    label: 'macOS-x64',
    requirements: 'macOS 14 or later',
    extension: 'dmg',
  },
  'windows-x64': {
    label: 'Windows-x64',
    requirements: '64-bit Windows',
    extension: 'exe',
  },
  'linux-x64': {
    label: 'Linux-x64',
    requirements: '64-bit Linux with AppImage support',
    extension: 'AppImage',
  },
} as const satisfies Record<
  DesktopDownloadPlatform,
  { label: string; requirements: string; extension: string }
>

let cached: { expires: number; installers: Installer[] } | undefined

function completeInstallers(release: GithubRelease): Installer[] | undefined {
  const version = release.tag_name.slice(1).split('-')[0]
  if (!version) return
  const suffix = release.prerelease ? '-unsigned' : ''
  for (const { prefix, macAppBundle } of desktopReleaseBrands) {
    const installers = Object.entries(installerPackages).map(([platform, config]) => {
      const name = `${prefix}-${version}-${config.label}${suffix}.${config.extension}`
      const asset = findReleaseAsset(release, name)
      if (!asset) return null
      const mac = platform.startsWith('macos-')
      return {
        platform: platform as DesktopDownloadPlatform,
        version,
        requirements: config.requirements,
        notarized: mac ? false : null,
        extension: config.extension,
        unsigned: true as const,
        releaseTag: release.tag_name,
        ...(mac && { macAppBundle }),
        asset,
      }
    })
    if (installers.every((entry) => entry !== null)) return installers
  }
}

export async function getDesktopInstallers(): Promise<Installer[]> {
  if (cached && cached.expires > Date.now()) return cached.installers

  const releases = await readGithubReleaseJson('/releases?per_page=30')
  if (!Array.isArray(releases)) applicationFailure(503)

  const candidates = releases
    .filter(isPublishedRelease)
    .filter((release) => unsignedReleaseTag.test(release.tag_name))
    .sort((a, b) => Number(b.tag_name.split('.').at(-1)) - Number(a.tag_name.split('.').at(-1)))

  for (const release of candidates) {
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
