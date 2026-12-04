import { createPrivateKey, randomUUID, sign } from 'node:crypto'
import type { Client } from '@libsql/client'
import { applicationFailure } from './application-error.ts'
import { listAiModels, validatePublication, desktopTier } from './ai-model-registry.ts'

export const catalogPlatforms = ['macos-arm64', 'macos-x64', 'windows-x64', 'linux-x64'] as const
export const catalogBackends = ['metal', 'cpu', 'vulkan'] as const
export const catalogQuantizations = ['Q4_K_M', 'Q5_K_M', 'Q6_K', 'Q8_0', 'IQ4_XS'] as const
export type CatalogChannel = 'pilot' | 'stable'
type CatalogState = 'draft' | 'approved' | 'published' | 'retired' | 'revoked'

function catalogChannel(value: unknown): CatalogChannel {
  if (value !== 'pilot' && value !== 'stable') applicationFailure(422)
  return value
}

function field(value: unknown, max: number) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > max ||
    /[\u0000-\u001f\u007f]/.test(value)
  )
    applicationFailure(422)
  return value.trim()
}

function integer(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max)
    applicationFailure(422)
  return value
}

function member<T extends string>(value: unknown, allowed: readonly T[]) {
  const match = allowed.find((candidate) => candidate === value)
  if (match === undefined) applicationFailure(422)
  return match
}

function profileFor(input: Record<string, unknown>) {
  const minimumRamGiB = integer(input.minimumRamGiB, 1, 512)
  const hostBudgetGiB = integer(input.hostBudgetGiB, 1, minimumRamGiB)
  const gpuBudgetGiB = integer(input.gpuBudgetGiB, 0, 512)
  const minimumAppVersion = field(input.minimumAppVersion, 24)
  if (!/^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/.test(minimumAppVersion))
    applicationFailure(422)
  const contextProfiles = { default: integer(input.contextTokens, 128, 32768) }
  const evaluation = input.evaluation ? field(input.evaluation, 300) : undefined
  if (input.mirrors !== undefined && (!Array.isArray(input.mirrors) || input.mirrors.length > 8))
    applicationFailure(422)
  const mirrors = (input.mirrors ?? []) as unknown[]
  return {
    minimumRamGiB,
    hostBudgetGiB,
    gpuBudgetGiB,
    minimumAppVersion,
    contextProfiles,
    evaluation,
    mirrors: [
      ...new Set(
        mirrors.map((value) => {
          const text = field(value, 200)
          const url = URL.parse(text)
          if (!url || url.protocol !== 'https:' || text.replace(/\/$/, '') !== url.origin)
            applicationFailure(422)
          return url.origin
        }),
      ),
    ],
  }
}

export function soloCatalogApproval() {
  return process.env.CASEPACKET_AI_CATALOG_SOLO_APPROVAL === 'true'
}

export async function listCatalogVariants(db: Client) {
  const { rows } = await db.execute(`SELECT id, model_id, sha256, name, tier, platform, backend,
    quantization, profile, channel, state
    FROM ai_catalog_variant ORDER BY coalesce(published_at, 0) DESC, name, platform, id`)
  return rows.map((row) => ({
    id: String(row.id),
    modelId: String(row.model_id),
    sha256: String(row.sha256),
    name: String(row.name),
    tier: String(row.tier),
    platform: String(row.platform),
    backend: String(row.backend),
    quantization: String(row.quantization),
    channel: row.channel as CatalogChannel,
    state: row.state as CatalogState,
    evaluation: (JSON.parse(String(row.profile)) as { evaluation?: string }).evaluation,
  }))
}

export async function changeCatalogVariant(
  db: Client,
  actor: string,
  input: Record<string, unknown>,
  soloApproval = soloCatalogApproval(),
) {
  const reason = field(input.reason, 400)
  const action = member(input.action, [
    'catalog_draft',
    'catalog_approve',
    'catalog_publish',
    'catalog_retire',
    'catalog_revoke',
  ] as const)
  const now = Date.now()
  const model =
    action === 'catalog_draft'
      ? (await listAiModels(db)).find((model) => model.id === input.modelId)
      : undefined
  const id = action === 'catalog_draft' ? randomUUID() : field(input.id, 100)
  const tx = await db.transaction('write')
  try {
    let solo = false
    if (action === 'catalog_draft') {
      if (!model || input.version !== model.version) applicationFailure(409)
      const { rows } = await tx.execute({
        sql: 'SELECT revision FROM ai_model WHERE id = ?',
        args: [model.id],
      })
      if (Number(rows[0]?.revision ?? 0) !== model.version) applicationFailure(409)
      const tier = model.tier ?? input.tier
      if (!desktopTier(tier)) applicationFailure(422)
      const artifact = model.artifact
      validatePublication(artifact, tier)
      const platform = member(input.platform, catalogPlatforms)
      const backend = member(input.backend, catalogBackends)
      const quantization = member(input.quantization, catalogQuantizations)
      const channel = catalogChannel(input.channel)
      const profile = profileFor(input)
      if (
        (backend === 'metal' && platform !== 'macos-arm64') ||
        (backend === 'vulkan' && !['windows-x64', 'linux-x64'].includes(platform)) ||
        (backend === 'cpu' && profile.gpuBudgetGiB !== 0) ||
        (tier === 'search' && backend !== 'cpu')
      )
        applicationFailure(422)
      if (
        !artifact.url
          .toLowerCase()
          .replaceAll('-', '_')
          .endsWith(`${quantization.toLowerCase()}.gguf`)
      )
        applicationFailure(422)
      const pinned = await tx.execute({
        sql: `INSERT INTO ai_model_release (sha256, model_id, revision, bytes, source_url, license)
          VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(sha256) DO UPDATE SET sha256 = excluded.sha256
          WHERE ai_model_release.model_id = excluded.model_id AND ai_model_release.bytes = excluded.bytes
            AND ai_model_release.source_url = excluded.source_url AND ai_model_release.license = excluded.license
            AND ai_model_release.revision = excluded.revision`,
        args: [
          artifact.sha256,
          model.id,
          artifact.revision,
          artifact.bytes,
          artifact.url,
          artifact.license,
        ],
      })
      if (!pinned.rowsAffected) applicationFailure(409)
      const draft = await tx.execute({
        sql: `INSERT INTO ai_catalog_variant (id, model_id, sha256, tier, name, platform, backend,
          quantization, profile, channel, state, author)
          SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?
          WHERE NOT EXISTS (SELECT 1 FROM ai_catalog_revocation WHERE sha256 = ?)
          ON CONFLICT DO NOTHING`,
        args: [
          id,
          model.id,
          artifact.sha256,
          tier,
          model.name,
          platform,
          backend,
          quantization,
          JSON.stringify(profile),
          channel,
          actor,
          artifact.sha256,
        ],
      })
      if (!draft.rowsAffected) applicationFailure(409)
    } else {
      const { rows } = await tx.execute({
        sql: 'SELECT * FROM ai_catalog_variant WHERE id = ?',
        args: [id],
      })
      const variant = rows[0]
      if (!variant) applicationFailure(404)
      const digest = String(variant.sha256)
      const tier = String(variant.tier)
      if (action === 'catalog_approve') {
        if (variant.state !== 'draft') applicationFailure(409)
        solo = variant.author === actor
        if (solo && !(soloApproval && variant.channel === 'pilot')) applicationFailure(403)
        if (variant.tier !== 'search' && !JSON.parse(String(variant.profile)).evaluation)
          applicationFailure(422)
        await tx.execute({
          sql: "UPDATE ai_catalog_variant SET state = 'approved', approved_by = ? WHERE id = ?",
          args: [actor, id],
        })
      } else if (action === 'catalog_publish') {
        if (variant.state !== 'approved') applicationFailure(409)
        const legacy = Number(
          variant.channel === 'stable' &&
            variant.platform === 'macos-arm64' &&
            (tier === 'search' || (variant.backend === 'metal' && variant.quantization === 'Q8_0')),
        )
        await tx.execute({
          sql: "UPDATE ai_catalog_variant SET state = 'published', published_at = ? WHERE id = ?",
          args: [now, id],
        })
        await tx.execute({
          sql: `UPDATE ai_model_release SET first_published_at = coalesce(first_published_at, ?),
            desktop_tier = CASE WHEN ? THEN ? ELSE desktop_tier END,
            desktop_name = CASE WHEN ? THEN ? ELSE desktop_name END,
            desktop_published_at = CASE WHEN ? THEN ? ELSE desktop_published_at END
            WHERE sha256 = ?`,
          args: [now, legacy, tier, legacy, String(variant.name), legacy, now, digest],
        })
        await tx.execute({
          sql: `INSERT INTO ai_model_availability (model_id, enabled, updated_at, updated_by_user_id)
            VALUES (?, 1, ?, ?) ON CONFLICT(model_id) DO NOTHING`,
          args: [String(variant.model_id), now, actor],
        })
      } else if (action === 'catalog_retire') {
        if (variant.state !== 'published') applicationFailure(409)
        await tx.execute({
          sql: "UPDATE ai_catalog_variant SET state = 'retired' WHERE id = ?",
          args: [id],
        })
      } else {
        if (variant.state !== 'published' && variant.state !== 'retired') applicationFailure(409)
        const replacement = input.replacement ? field(input.replacement, 100) : null
        if (replacement) {
          const { rows } = await tx.execute({
            sql: `SELECT 1 FROM ai_catalog_variant WHERE id = ? AND state = 'published' AND sha256 <> ?
              AND tier = ? AND platform = ? AND backend = ? AND (channel = ? OR channel = 'stable')`,
            args: [
              replacement,
              digest,
              tier,
              String(variant.platform),
              String(variant.backend),
              String(variant.channel),
            ],
          })
          if (!rows.length) applicationFailure(422)
        }
        await tx.execute({
          sql: 'INSERT INTO ai_catalog_revocation (sha256, replacement) VALUES (?, ?)',
          args: [digest, replacement],
        })
        await tx.execute({
          sql: "UPDATE ai_catalog_variant SET state = 'revoked' WHERE sha256 = ?",
          args: [digest],
        })
      }
      if (action !== 'catalog_approve') {
        await tx.execute({
          sql: 'UPDATE ai_catalog_head SET sequence = sequence + 1, issued_at = max(issued_at + 1, ?), rollback_from = NULL WHERE id = 1',
          args: [now],
        })
      }
    }
    await tx.execute({
      sql: `INSERT INTO audit_event (id, actor_user_id, event_type, subject_type, subject_id, event_detail, created_at)
        VALUES (?, ?, ?, 'ai_catalog_variant', ?, ?, ?)`,
      args: [
        randomUUID(),
        actor,
        action,
        id,
        JSON.stringify({ reason, solo, replacement: input.replacement ?? null }),
        now,
      ],
    })
    await tx.commit()
    return { id }
  } catch (error) {
    await tx.rollback()
    throw error
  }
}

// The server signs UTF-8 JSON with sorted object keys. Clients verify these exact bytes.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([, entry]) => entry !== undefined)
    return `{${entries
      .sort(([a], [b]) => (a < b ? -1 : Number(a > b)))
      .map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

export async function signedModelCatalog(
  db: Client,
  channelInput: unknown,
  pem = process.env.CASEPACKET_CATALOG_SIGNING_KEY,
  keyId = process.env.CASEPACKET_CATALOG_SIGNING_KEY_ID,
) {
  const channel = catalogChannel(channelInput)
  if (!pem || !keyId || !/^[\w.-]{1,80}$/.test(keyId)) applicationFailure(503)
  const key = createPrivateKey(pem.replaceAll('\\n', '\n'))
  if (key.asymmetricKeyType !== 'ed25519') applicationFailure(503)
  const [head, releases, revoked] = await db.batch(
    [
      'SELECT sequence, issued_at, rollback_from FROM ai_catalog_head WHERE id = 1',
      {
        sql: `SELECT v.*, r.bytes, r.revision, r.source_url, r.license,
        v.state = 'published' AND coalesce(a.enabled, 0) = 1 AND (v.legacy = 0 OR
          r.desktop_published_at = (SELECT max(other.desktop_published_at) FROM ai_model_release other WHERE other.model_id = v.model_id)) AS downloadable
        FROM ai_catalog_variant v JOIN ai_model_release r ON r.sha256 = v.sha256
        LEFT JOIN ai_model_availability a ON a.model_id = v.model_id
        WHERE (v.channel = 'stable' OR v.channel = ?) AND v.state IN ('published', 'retired')
        ORDER BY (v.channel = ?) DESC, v.published_at DESC, v.id`,
        args: [channel, channel],
      },
      `SELECT x.sha256, CASE WHEN v.state = 'published' THEN v.sha256 ELSE NULL END AS replacement
      FROM ai_catalog_revocation x LEFT JOIN ai_catalog_variant v ON v.id = x.replacement ORDER BY x.sha256`,
    ],
    'read',
  )
  if (!head?.rows[0] || !releases || !revoked) applicationFailure(503)
  const payload = Buffer.from(
    canonical({
      version: 3,
      channel,
      sequence: head.rows[0].sequence,
      issuedAt: head.rows[0].issued_at,
      rollbackFrom: head.rows[0].rollback_from ?? undefined,
      releases: releases.rows.map((row) => ({
        tier: row.tier,
        name: row.name,
        revision: row.revision,
        bytes: row.bytes,
        sha256: row.sha256,
        url: row.source_url,
        license: row.license,
        state: row.state,
        download_enabled: row.downloadable === 1,
        platform: row.platform,
        backend: row.backend,
        quantization: row.quantization,
        ...JSON.parse(String(row.profile)),
      })),
      revoked: revoked.rows.map((row) => ({ sha256: row.sha256, replacement: row.replacement })),
    }),
  )
  return {
    keyId,
    payload: payload.toString('base64url'),
    signature: sign(null, payload, key).toString('base64url'),
  }
}
