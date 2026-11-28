import { randomUUID } from 'node:crypto'
import type { Client } from '@libsql/client'
import { applicationFailure } from './application-error.ts'

export const aiModel = {
  id: 'qwen3.5-2b-q4-k-m',
  name: 'Qwen3.5 2B',
  platform: 'Apple Silicon',
  runtime: 'llama.cpp b12757',
  revision: '802854bfd388ed92748de119df31327962811548',
  bytes: 1_280_835_840,
  sha256: 'aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223',
  license: 'Apache-2.0',
  minimumRamGiB: 8,
  hostBudgetGiB: 3,
  source: 'https://huggingface.co/unsloth/Qwen3.5-2B-GGUF',
  filename: 'Qwen3.5-2B-Q4_K_M.gguf',
} as const

export const aiBalancedModel = {
  id: 'qwen3.5-4b-q4-k-m',
  name: 'Qwen3.5 4B',
  revision: '720bb031aae5488eae5d6a78768e6d826662b2ae',
  bytes: 2_740_937_888,
  sha256: '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4',
  license: 'Apache-2.0',
  minimumRamGiB: 16,
  hostBudgetGiB: 5,
  source: 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF',
  filename: 'Qwen3.5-4B-Q4_K_M.gguf',
} as const

export const aiAdvancedModel = {
  id: 'qwen3.5-9b-q4-k-m',
  name: 'Qwen3.5 9B',
  revision: 'dcb5858fb5302827076259ceafff1690cb56d736',
  bytes: 5_680_522_464,
  sha256: '03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8',
  license: 'Apache-2.0',
  minimumRamGiB: 24,
  hostBudgetGiB: 10,
  source: 'https://huggingface.co/unsloth/Qwen3.5-9B-GGUF',
  filename: 'Qwen3.5-9B-Q4_K_M.gguf',
} as const

export const aiProfessionalModel = {
  id: 'qwen3.5-27b-q4-k-m',
  name: 'Qwen3.5 27B',
  revision: '207d467c0085ba5f42a8552fff6d821ff2856996',
  bytes: 16_740_812_704,
  sha256: '84b5f7f112156d63836a01a69dc3f11a6ba63b10a23b8ca7a7efaf52d5a2d806',
  license: 'Apache-2.0',
  minimumRamGiB: 48,
  hostBudgetGiB: 25,
  source: 'https://huggingface.co/unsloth/Qwen3.5-27B-GGUF',
  filename: 'Qwen3.5-27B-Q4_K_M.gguf',
} as const

export const largerAiModels = [
  { tier: 'advanced', label: 'Advanced', model: aiAdvancedModel },
  { tier: 'professional', label: 'Professional', model: aiProfessionalModel },
] as const

export const aiSearchModel = {
  // Keep the existing registry identity for download controls and reporting.
  id: 'multilingual-e5-small-q8',
  name: 'Multilingual E5 small',
  revision: '178420da727e544c2689e89b6648b205ad176eda',
  bytes: 476_618_048,
  sha256: '22b4685acd49e9ba54cece93e59c1f6f721960da7ac872601ac8aef4245f31e6',
  license: 'MIT',
  minimumRamGiB: 8,
  hostBudgetGiB: 1,
  source: 'https://huggingface.co/cstr/multilingual-e5-small-GGUF',
  filename: 'multilingual-e5-small.gguf',
} as const

export const builtInAiModels = [
  { tier: 'essential', label: 'Essential', model: aiModel },
  { tier: 'balanced', label: 'Balanced', model: aiBalancedModel },
  ...largerAiModels,
  { tier: 'search', label: 'Search model', model: aiSearchModel },
] as const

export type BuiltInModelTier = (typeof builtInAiModels)[number]['tier']

export async function modelCatalog(db: Client) {
  const { rows } = await db.execute('SELECT model_id FROM ai_model_availability WHERE enabled = 1')
  const enabled = new Set(rows.map(({ model_id }) => model_id))
  return {
    models: builtInAiModels.map(({ tier, model }) => ({
      tier,
      revision: model.revision,
      bytes: model.bytes,
      sha256: model.sha256,
      url: `${model.source}/resolve/${model.revision}/${model.filename}`,
      download_enabled: enabled.has(model.id),
    })),
  }
}

export async function modelAvailability(db: Client) {
  const result = await db.execute({
    sql: 'SELECT enabled, updated_at FROM ai_model_availability WHERE model_id = ?',
    args: [aiModel.id],
  })
  const row = result.rows[0]
  return {
    model: aiModel,
    enabled: row?.enabled === 1,
    updatedAt: row ? Number(row.updated_at) : null,
  }
}

export async function setModelAvailability(db: Client, actorId: string, input: unknown) {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).length !== 1 ||
    !('enabled' in input) ||
    typeof input.enabled !== 'boolean'
  )
    applicationFailure(422)

  const now = Date.now()
  const enabled = Number(input.enabled)
  // The audit insert and change commit together. Repeated identical requests are idempotent.
  await db.batch(
    [
      {
        sql: `INSERT INTO audit_event
        (id, actor_user_id, event_type, subject_type, subject_id, event_detail, created_at)
        SELECT ?, ?, ?, 'ai_model', ?, ?, ?
        WHERE COALESCE((SELECT enabled FROM ai_model_availability WHERE model_id = ?), 0) <> ?`,
        args: [
          randomUUID(),
          actorId,
          enabled ? 'ai_model.publish' : 'ai_model.pause',
          aiModel.id,
          JSON.stringify({ enabled: input.enabled, sha256: aiModel.sha256 }),
          now,
          aiModel.id,
          enabled,
        ],
      },
      {
        sql: `INSERT INTO ai_model_availability (model_id, enabled, updated_at, updated_by_user_id)
        SELECT ?, ?, ?, ? WHERE COALESCE((SELECT enabled FROM ai_model_availability WHERE model_id = ?), 0) <> ?
        ON CONFLICT(model_id) DO UPDATE SET enabled = excluded.enabled,
          updated_at = excluded.updated_at, updated_by_user_id = excluded.updated_by_user_id`,
        args: [aiModel.id, enabled, now, actorId, aiModel.id, enabled],
      },
    ],
    'write',
  )
  return modelAvailability(db)
}
