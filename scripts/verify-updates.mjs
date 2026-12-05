import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { casePacketEnv } from '../lib/casepacket-env.mjs'
import { ApplicationError } from '../server/utils/application-error.ts'
import { getDesktopUpdateManifest } from '../server/utils/desktop-update-releases.ts'

const fixes = {
  release_token_missing: 'Set CASEPACKET_RELEASES_GITHUB_TOKEN in the portal environment.',
  release_token_rejected:
    'Use a valid, unexpired GitHub token in CASEPACKET_RELEASES_GITHUB_TOKEN.',
  release_repo_inaccessible:
    'The token cannot read Envsoftio/advocate_app. Give it Contents: Read-only on that repository.',
  github_unavailable: 'Check GitHub availability and network access, then try again.',
  release_feed_invalid:
    'Check the release pointer, manifest, version, signature and package assets.',
}

export async function verifyDesktopUpdates() {
  let success = true
  for (const channel of ['unsigned', 'stable']) {
    try {
      const manifest = await getDesktopUpdateManifest(
        channel,
        'https://casepacket.legal',
        'darwin-aarch64',
      )
      console.log(`${channel}: ${manifest?.version ?? 'no update'}`)
    } catch (error) {
      success = false
      const reason = error instanceof ApplicationError ? error.reason : undefined
      console.error(
        reason && Object.hasOwn(fixes, reason)
          ? `${channel}: ${reason}. ${fixes[reason]}`
          : `${channel}: Check the portal configuration and try again.`,
      )
    }
  }
  return success
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const envFile = new URL('../.env', import.meta.url)
    if (casePacketEnv('RELEASES_GITHUB_TOKEN') === undefined && existsSync(envFile))
      process.loadEnvFile(envFile)
    if (!(await verifyDesktopUpdates())) process.exitCode = 1
  } catch {
    console.error('Could not load the portal environment. Check the .env file.')
    process.exitCode = 1
  }
}
