import type { DesktopDownloadPlatform } from '../../lib/desktop-download-platforms'
import { applicationFailure } from './application-error.ts'
import {
  findReleaseAsset,
  isPublishedRelease,
  readGithubReleaseJson,
  unsignedReleaseTag,
  type GithubAsset,
} from './desktop-releases.ts'

type Installer = {
  platform: DesktopDownloadPlatform
  version: string
  requirements: string
  notarized: boolean | null
  extension: 'dmg' | 'exe' | 'AppImage'
  unsigned: true
  releaseTag: string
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

export async function getDesktopInstallers(): Promise<Installer[]> {
  if (cached && cached.expires > Date.now()) return cached.installers

  const releases = await readGithubReleaseJson('/releases?per_page=30')
  if (!Array.isArray(releases)) applicationFailure(503)

  const candidates = releases
    .filter(isPublishedRelease)
    .filter((release) => unsignedReleaseTag.test(release.tag_name))
    .sort((a, b) => Number(b.tag_name.split('.').at(-1)) - Number(a.tag_name.split('.').at(-1)))

  for (const release of candidates) {
    const version = release.tag_name.slice(1).split('-')[0]
    const suffix = release.prerelease ? '-unsigned' : ''
    const installers = Object.entries(installerPackages).map(([platform, config]) => {
      const name = `MatterDraft-Studio-${version}-${config.label}${suffix}.${config.extension}`
      const asset = findReleaseAsset(release, name)
      if (!asset) return null
      return {
        platform: platform as DesktopDownloadPlatform,
        version,
        requirements: config.requirements,
        notarized: platform.startsWith('macos-') ? false : null,
        extension: config.extension,
        unsigned: true,
        releaseTag: release.tag_name,
        asset,
      }
    })
    if (installers.every((entry) => entry !== null)) {
      const complete = installers as Installer[]
      cached = { expires: Date.now() + 5 * 60_000, installers: complete }
      return complete
    }
  }

  cached = { expires: Date.now() + 60_000, installers: [] }
  return []
}

export async function listDesktopInstallers() {
  const installers = await getDesktopInstallers()
  return installers.map(({ asset, ...entry }) => entry)
}
