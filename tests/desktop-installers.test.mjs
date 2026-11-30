import assert from 'node:assert/strict'
import test from 'node:test'

const platforms = ['macOS-arm64.dmg', 'macOS-x64.dmg', 'Windows-x64.exe', 'Linux-x64.AppImage']

function release(run, prerelease, brand = 'CasePacket') {
  const tag = `v0.1.1-unsigned.${run}`
  const assets = platforms.map((platform, index) => {
    const suffix = prerelease ? platform.replace('.', '-unsigned.') : platform
    const name = `${brand}-0.1.1-${suffix}`
    return { name, size: 100, id: run * 10 + index }
  })
  return { tag_name: tag, draft: false, prerelease, assets }
}

test('Desktop downloads prefer the complete regular release and retain legacy prereleases', async (t) => {
  const token = process.env.CASEPACKET_RELEASES_GITHUB_TOKEN
  process.env.CASEPACKET_RELEASES_GITHUB_TOKEN = 'fixture-token'
  t.after(() => {
    if (token === undefined) delete process.env.CASEPACKET_RELEASES_GITHUB_TOKEN
    else process.env.CASEPACKET_RELEASES_GITHUB_TOKEN = token
  })
  const legacy = release(7, true, 'MatterDraft-Studio')
  const current = release(8, false)
  const incomplete = release(9, false)
  incomplete.assets.pop()
  const draft = { ...release(10, false), draft: true }
  const stable = { ...release(11, false), tag_name: 'v0.1.2' }
  const fixtures = [
    [current, [legacy, incomplete, current, draft, stable]],
    [legacy, [legacy, incomplete, draft, stable]],
  ]
  for (const [chosen, releases] of fixtures) {
    await t.test(chosen.tag_name, async (t) => {
      t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(
          url,
          'https://api.github.com/repos/Envsoftio/advocate_app/releases?per_page=30',
        )
        assert.equal(options.headers.Authorization, 'Bearer fixture-token')
        return Response.json(releases)
      })
      const { getDesktopInstallers } = await import(
        `../server/utils/desktop-installers.ts?${chosen.tag_name}`
      )
      const installers = await getDesktopInstallers()
      assert.deepEqual(
        installers.map((installer) => installer.asset),
        chosen.assets,
      )
      assert.ok(installers.every((installer) => installer.unsigned))
      assert.equal(
        installers[0].macAppBundle,
        chosen === legacy ? 'MatterDraft Studio.app' : 'CasePacket.app',
      )
      const { listDesktopInstallers } = await import(
        `../server/utils/desktop-installers.ts?${chosen.tag_name}`
      )
      assert.ok((await listDesktopInstallers()).every((entry) => !Object.hasOwn(entry, 'asset')))
    })
  }
})
