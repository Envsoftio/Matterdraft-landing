import { applicationFailure } from './application-error.ts'

const hubOrigin = 'https://huggingface.co'
const redirectStatuses = [301, 302, 303, 307, 308]

export async function fetchAiArtifactMetadata(value: unknown) {
  if (typeof value !== 'string' || value.length > 500 || /[\p{Cc}\p{Cf}]/u.test(value))
    applicationFailure(422)

  const url = URL.parse(value.trim())
  const path = url?.pathname.match(
    /^\/((?:[\w.-]+\/)?[\w.-]+)\/(?:blob|resolve)\/([^/]+)\/(.+\.gguf)$/,
  )
  if (
    !url ||
    url.origin !== hubOrigin ||
    url.username ||
    url.password ||
    url.hash ||
    (url.search && url.search !== '?download=true') ||
    !path
  )
    applicationFailure(422)

  const [, repo, ref, file] = path
  const source = `${hubOrigin}/${repo}/resolve/`
  let response: Response
  try {
    response = await fetch(`${source}${ref}/${file}`, {
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    applicationFailure(503)
  }

  if (response.status === 429 || response.status >= 500) applicationFailure(503)
  const directFile = response.status === 200
  if (!directFile && !redirectStatuses.includes(response.status)) applicationFailure(404)

  const revision = response.headers.get('x-repo-commit')?.toLowerCase() ?? ''
  const size =
    response.headers.get('x-linked-size') ??
    (directFile ? response.headers.get('content-length') : null)
  const bytes = Number(size)
  if (
    !/^[a-f0-9]{40}$/.test(revision) ||
    !/^\d+$/.test(size ?? '') ||
    !Number.isSafeInteger(bytes) ||
    bytes <= 0
  )
    applicationFailure(404)

  const pinnedUrl = `${source}${revision}/${file}`
  if (pinnedUrl.length > 500) applicationFailure(422)
  const etag = response.headers.get('x-linked-etag') ?? response.headers.get('etag') ?? ''
  const sha256 = /^(?:"([a-f0-9]{64})"|([a-f0-9]{64}))$/i.exec(etag)
  return { url: pinnedUrl, revision, bytes, sha256: (sha256?.[1] ?? sha256?.[2])?.toLowerCase() }
}
