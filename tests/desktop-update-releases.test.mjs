import assert from 'node:assert/strict'
import test from 'node:test'
import { openReleaseAsset } from '../server/utils/desktop-releases.ts'
import {
  getDesktopUpdateAsset,
  getDesktopUpdateManifest,
} from '../server/utils/desktop-update-releases.ts'

const upstream = 'https://api.github.com/repos/Envsoftio/advocate_app'
const cdn = 'https://release-assets.githubusercontent.com/synthetic?token=short-lived'
const portal = 'https://casepacket.legal'
const packages = {
  'darwin-aarch64': 'macOS-arm64.app.tar.gz',
  'darwin-x86_64': 'macOS-x64.app.tar.gz',
  'windows-x86_64': 'Windows-x64.exe',
  'linux-x86_64': 'Linux-x64.AppImage',
}

function release(tag, brand = 'CasePacket', platforms = Object.keys(packages)) {
  const version = tag.slice(1).split('-')[0]
  return {
    tag_name: tag,
    draft: false,
    prerelease: false,
    assets: [
      { id: 1, size: 50, name: 'latest.json' },
      ...platforms.map((platform, i) => ({
        id: i + 2,
        size: 50,
        name: `${brand}-${version}-${packages[platform]}`,
      })),
    ],
  }
}

test('only Apple Silicon uses its unsigned pointer, with fallback when the pointer is absent', async (t) => {
  process.env.CASEPACKET_RELEASES_GITHUB_TOKEN = 'fixture-token'
  t.after(() => delete process.env.CASEPACKET_RELEASES_GITHUB_TOKEN)
  const shared = release('v1.2.3-unsigned.55', 'CasePacket', ['darwin-aarch64', 'windows-x86_64'])
  const targeted = release('v1.2.3-unsigned.56', 'CasePacket', ['darwin-aarch64'])
  targeted.assets[0].id = 10
  const pointer = (tag) =>
    Response.json({
      encoding: 'base64',
      content: Buffer.from(JSON.stringify({ version: tag.slice(1) })).toString('base64'),
    })
  const manifest = (tag, platforms) =>
    Response.json({
      version: tag.slice(1),
      platforms: Object.fromEntries(
        platforms.map((platform) => [platform, { signature: 'fixture' }]),
      ),
    })
  let applePointer = 'active'
  t.mock.method(globalThis, 'fetch', async (input) => {
    const url = new URL(input)
    const path = url.href.slice(upstream.length)
    assert.ok(url.href.startsWith(upstream))
    if (path === '/contents/latest-darwin-aarch64.json?ref=desktop-unsigned-updates') {
      if (applePointer === 'active') return pointer(targeted.tag_name)
      if (applePointer === 'malformed') return Response.json({ encoding: 'base64', content: '!' })
      return new Response(null, { status: 404 })
    }
    if (path === '/contents/latest.json?ref=desktop-unsigned-updates')
      return pointer(shared.tag_name)
    if (path === '/releases?per_page=1') return Response.json([])
    if (path === '/releases/tags/' + shared.tag_name) return Response.json(shared)
    if (path === '/releases/tags/' + targeted.tag_name) return Response.json(targeted)
    if (path === '/releases/assets/1')
      return manifest(shared.tag_name, ['darwin-aarch64', 'windows-x86_64'])
    if (path === '/releases/assets/10') return manifest(targeted.tag_name, ['darwin-aarch64'])
    assert.fail('Unexpected GitHub API request')
  })
  const arm = await getDesktopUpdateManifest('unsigned', portal, 'darwin-aarch64')
  assert.equal(arm.version, targeted.tag_name.slice(1))
  assert.deepEqual(Object.keys(arm.platforms), ['darwin-aarch64'])
  assert.equal(
    arm.platforms['darwin-aarch64'].url,
    `${portal}/api/desktop/updates/unsigned/${targeted.tag_name}/darwin-aarch64`,
  )
  const windows = await getDesktopUpdateManifest('unsigned', portal, 'windows-x86_64')
  assert.equal(windows.version, shared.tag_name.slice(1))
  assert.deepEqual(Object.keys(windows.platforms), ['windows-x86_64'])
  const legacy = await getDesktopUpdateManifest('unsigned', portal)
  assert.equal(legacy.version, shared.tag_name.slice(1))
  assert.deepEqual(Object.keys(legacy.platforms), ['darwin-aarch64', 'windows-x86_64'])
  applePointer = 'missing'
  const fallback = await getDesktopUpdateManifest('unsigned', portal, 'darwin-aarch64')
  assert.equal(fallback.version, shared.tag_name.slice(1))
  assert.deepEqual(Object.keys(fallback.platforms), ['darwin-aarch64'])
  applePointer = 'malformed'
  await assert.rejects(getDesktopUpdateManifest('unsigned', portal, 'darwin-aarch64'), {
    code: 'DEPENDENCY_UNAVAILABLE',
  })
})

test('private manifest keeps exact release signatures and delivers through authenticated portal routes', async (t) => {
  process.env.CASEPACKET_RELEASES_GITHUB_TOKEN = 'fixture-token'
  t.after(() => delete process.env.CASEPACKET_RELEASES_GITHUB_TOKEN)
  for (const [channel, tag, platforms] of [
    ['stable', 'v1.2.3', Object.keys(packages)],
    ['unsigned', 'v1.2.3-unsigned.55', ['darwin-aarch64', 'windows-x86_64']],
  ]) {
    await t.test(channel, async (t) => {
      const githubRelease = release(tag, 'CasePacket', platforms)
      const version = tag.slice(1)
      const manifest = {
        version,
        platforms: Object.fromEntries(
          platforms.map((platform) => [
            platform,
            { url: 'https://github.com/private', signature: `signature-${platform}` },
          ]),
        ),
      }
      const request = t.mock.method(globalThis, 'fetch', async (url, options) => {
        if (url === cdn) {
          assert.equal(new Headers(options.headers).has('authorization'), false)
          return Response.json(manifest)
        }
        assert.ok(url.startsWith(upstream))
        assert.equal(options.headers.Authorization, 'Bearer fixture-token')
        assert.equal(options.redirect, 'manual')
        if (url.includes('/contents/')) {
          return Response.json({
            encoding: 'base64',
            content: Buffer.from(JSON.stringify({ version })).toString('base64'),
          })
        }
        if (url.endsWith('/releases/latest') || url.endsWith('/releases/tags/' + tag))
          return Response.json(githubRelease)
        assert.equal(options.headers.Accept, 'application/octet-stream')
        if (url.endsWith('/releases/assets/1')) return Response.redirect(cdn)
        if (url.endsWith('/releases/assets/2')) return new Response('installer bytes')
        assert.fail('Unexpected GitHub API request')
      })
      const result = await getDesktopUpdateManifest(channel, portal)
      assert.equal(result.version, version)
      assert.deepEqual(Object.keys(result.platforms), platforms)
      for (const platform of platforms) {
        assert.deepEqual(result.platforms[platform], {
          signature: `signature-${platform}`,
          url: `${portal}/api/desktop/updates/${channel}/${tag}/${platform}`,
        })
      }
      const targeted = await getDesktopUpdateManifest(channel, portal, 'darwin-aarch64')
      assert.deepEqual(targeted, {
        version,
        platforms: { 'darwin-aarch64': result.platforms['darwin-aarch64'] },
      })
      assert.equal(
        request.mock.calls.some(({ arguments: [url] }) => url.includes('/contents/')),
        channel === 'unsigned',
      )
      const asset = await getDesktopUpdateAsset(channel, tag, 'darwin-aarch64')
      assert.equal(asset.name, `CasePacket-1.2.3-${packages['darwin-aarch64']}`)
      const download = await openReleaseAsset(asset)
      assert.equal(await download.response.text(), 'installer bytes')
      await assert.rejects(getDesktopUpdateAsset(channel, '../main', 'darwin-aarch64'))
      if (channel === 'unsigned') {
        await assert.rejects(getDesktopUpdateAsset(channel, tag, 'darwin-x86_64'), {
          code: 'NOT_FOUND',
        })
        manifest.platforms['darwin-x86_64'] = { signature: 'signature-without-package' }
        await assert.rejects(getDesktopUpdateManifest(channel, portal), {
          code: 'DEPENDENCY_UNAVAILABLE',
        })
        delete manifest.platforms['darwin-x86_64']
        delete manifest.platforms['windows-x86_64']
        githubRelease.assets.pop()
        const appleSiliconOnly = await getDesktopUpdateManifest(channel, portal)
        assert.deepEqual(Object.keys(appleSiliconOnly.platforms), ['darwin-aarch64'])
        assert.deepEqual(
          await getDesktopUpdateManifest(channel, portal, 'darwin-aarch64'),
          appleSiliconOnly,
        )
        assert.equal(await getDesktopUpdateManifest(channel, portal, 'windows-x86_64'), null)
        assert.equal(await getDesktopUpdateManifest(channel, portal, 'darwin-x86_64'), null)
        await assert.rejects(getDesktopUpdateAsset(channel, tag, 'windows-x86_64'), {
          code: 'NOT_FOUND',
        })
        delete manifest.platforms['darwin-aarch64']
        await assert.rejects(getDesktopUpdateManifest(channel, portal), {
          code: 'DEPENDENCY_UNAVAILABLE',
        })
      }
    })
  }
})

test('release assets reject untrusted redirects and require a server credential', async (t) => {
  const asset = { id: 2, name: 'CasePacket-1.2.3-macOS-arm64.dmg', size: 80 }
  delete process.env.CASEPACKET_RELEASES_GITHUB_TOKEN
  const request = t.mock.method(globalThis, 'fetch', async () =>
    Response.redirect('https://release-assets.githubusercontent.com.evil.example/asset'),
  )
  await assert.rejects(openReleaseAsset(asset), { code: 'DEPENDENCY_UNAVAILABLE' })
  assert.equal(request.mock.callCount(), 0)
  process.env.CASEPACKET_RELEASES_GITHUB_TOKEN = 'fixture-token'
  t.after(() => delete process.env.CASEPACKET_RELEASES_GITHUB_TOKEN)
  await assert.rejects(openReleaseAsset(asset), { code: 'DEPENDENCY_UNAVAILABLE' })
  assert.equal(request.mock.callCount(), 1)
})

test('a missing feed reports no update only when the server can read the repository', async (t) => {
  process.env.CASEPACKET_RELEASES_GITHUB_TOKEN = 'fixture-token'
  t.after(() => delete process.env.CASEPACKET_RELEASES_GITHUB_TOKEN)
  let canRead = true
  t.mock.method(globalThis, 'fetch', async (url) =>
    canRead && url === upstream + '/releases?per_page=1'
      ? Response.json([])
      : new Response(null, { status: 404 }),
  )
  assert.equal(await getDesktopUpdateManifest('stable', portal), null)
  canRead = false
  await assert.rejects(getDesktopUpdateManifest('stable', portal), {
    code: 'DEPENDENCY_UNAVAILABLE',
  })
})

test('an old release provides no CasePacket update', async (t) => {
  process.env.CASEPACKET_RELEASES_GITHUB_TOKEN = 'fixture-token'
  t.after(() => delete process.env.CASEPACKET_RELEASES_GITHUB_TOKEN)
  const legacy = release('v1.2.3', 'MatterDraft-Studio')
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(legacy))
  assert.equal(await getDesktopUpdateManifest('stable', portal), null)
  assert.equal(request.mock.callCount(), 1)
})
