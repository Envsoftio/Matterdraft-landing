// Opt-in fixture for a disposable loopback portal. Load with node --import.
if (
  !/^file:\/private\/tmp\/.+\.db$/.test(process.env.TURSO_DATABASE_URL || '') ||
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.BETTER_AUTH_URL || '')
) {
  throw new Error('Use the release fixture only with a disposable loopback portal.')
}

const tag = 'v0.1.1-unsigned.7'
const api = 'https://api.github.com/repos/Envsoftio/advocate_app'
const cdn = `https://release-assets.githubusercontent.com/${tag}/`
process.env.MATTERDRAFT_RELEASES_GITHUB_TOKEN = 'fixture-only'
const names = [
  'MatterDraft-Studio-0.1.1-macOS-arm64-unsigned.dmg',
  'MatterDraft-Studio-0.1.1-macOS-x64-unsigned.dmg',
  'MatterDraft-Studio-0.1.1-Windows-x64-unsigned.exe',
  'MatterDraft-Studio-0.1.1-Linux-x64-unsigned.AppImage',
]
const bytes = 'isolated GitHub release fixture'
const updateNames = {
  'darwin-aarch64': 'macOS-arm64.app.tar.gz',
  'darwin-x86_64': 'macOS-x64.app.tar.gz',
  'windows-x86_64': 'Windows-x64.exe',
  'linux-x86_64': 'Linux-x64.AppImage',
}
const manifest = {
  version: tag.slice(1),
  platforms: Object.fromEntries(
    Object.keys(updateNames).map((key) => [key, { signature: 'fixture-signature' }]),
  ),
}
const updates = Object.values(updateNames).map((name, index) => ({
  id: 10 + index,
  size: Buffer.byteLength(bytes),
  name: `MatterDraft-Studio-0.1.1-${name}`,
}))
const metadata = { name: 'latest.json', id: 20, size: 200 }
const release = {
  tag_name: tag,
  draft: false,
  prerelease: true,
  assets: names.map((name, index) => ({ name, size: Buffer.byteLength(bytes), id: index + 1 })),
}
const fetchNormally = globalThis.fetch
globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (url.href.startsWith(api + '/') && options?.headers?.Authorization !== 'Bearer fixture-only')
    return new Response(null, { status: 404 })
  if (url.href === api + '/releases?per_page=30') {
    return Response.json([release])
  }
  if (url.href === api + '/contents/latest.json?ref=desktop-unsigned-updates')
    return Response.json({
      encoding: 'base64',
      content: Buffer.from(JSON.stringify(manifest)).toString('base64'),
    })
  if (url.href === api + '/releases/tags/' + tag)
    return Response.json({ ...release, prerelease: false, assets: [...updates, metadata] })
  if (url.href.startsWith(api + '/releases/assets/')) {
    const asset = [...release.assets, ...updates, metadata].find(
      ({ id }) => id === Number(url.pathname.split('/').at(-1)),
    )
    if (asset && options?.headers?.Accept === 'application/octet-stream') {
      if (asset.id === metadata.id) return Response.json(manifest)
      if (asset.id === 1) return new Response(bytes)
      return Response.redirect(cdn + asset.name)
    }
    return new Response(null, { status: 404 })
  }
  return fetchNormally(input, options)
}
