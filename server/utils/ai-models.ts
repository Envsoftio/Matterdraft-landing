import { randomUUID } from 'node:crypto'
import type { Client } from '@libsql/client'
import { applicationFailure } from './application-error.ts'

export function artifactModelId(path: string) {
  const filename = path
    .slice(path.lastIndexOf('/') + 1)
    .toLowerCase()
    .replaceAll('_', '-')
  return filename.replace(/\.gguf$/, '') || filename
}

function modelDefinition<const T extends { filename: string }>(model: T) {
  return { ...model, id: artifactModelId(model.filename) } as const
}

export const aiModel = modelDefinition({
  name: 'Qwen3.5 2B',
  platform: 'Apple Silicon',
  runtime: 'llama.cpp b12757',
  revision: 'f6d5376be1edb4d416d56da11e5397a961aca8ae',
  bytes: 2_012_012_800,
  sha256: '1b04acba824817554f4ce23639bc8495ff70453b8fcb047900c731521021f2c1',
  license: 'Apache-2.0',
  minimumRamGiB: 8,
  hostBudgetGiB: 4,
  source: 'https://huggingface.co/unsloth/Qwen3.5-2B-GGUF',
  filename: 'Qwen3.5-2B-Q8_0.gguf',
})

export const aiBalancedModel = modelDefinition({
  name: 'Qwen3.5 4B',
  revision: 'e87f176479d0855a907a41277aca2f8ee7a09523',
  bytes: 4_482_403_488,
  sha256: '10cc391b403021dd11c614679d2fd92f611c3681d29e29651b717316965d61e1',
  license: 'Apache-2.0',
  minimumRamGiB: 16,
  hostBudgetGiB: 8,
  source: 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF',
  filename: 'Qwen3.5-4B-Q8_0.gguf',
})

export const aiAdvancedModel = modelDefinition({
  name: 'Qwen3.5 9B',
  revision: '3885219b6810b007914f3a7950a8d1b469d598a5',
  bytes: 9_527_502_048,
  sha256: '809626574d0cb43d4becfa56169980da2bb448f2299270f7be443cb89d0a6ae4',
  license: 'Apache-2.0',
  minimumRamGiB: 24,
  hostBudgetGiB: 14,
  source: 'https://huggingface.co/unsloth/Qwen3.5-9B-GGUF',
  filename: 'Qwen3.5-9B-Q8_0.gguf',
})

export const aiProfessionalModel = modelDefinition({
  name: 'Qwen3.5 27B',
  revision: '3221f178a6b842d04f1fb42f1c413534adcc0a6a',
  bytes: 28_595_763_104,
  sha256: '6b0a101b0a86697fe11eabcc1a7db72699a9f3d4b18b6a1ac75ea3fb2c26c450',
  license: 'Apache-2.0',
  minimumRamGiB: 48,
  hostBudgetGiB: 36,
  source: 'https://huggingface.co/unsloth/Qwen3.5-27B-GGUF',
  filename: 'Qwen3.5-27B-Q8_0.gguf',
})

export const largerAiModels = [
  { tier: 'advanced', label: 'Advanced', model: aiAdvancedModel },
  { tier: 'professional', label: 'Professional', model: aiProfessionalModel },
] as const

export const aiSearchModel = modelDefinition({
  name: 'Multilingual E5 small',
  revision: '274299fdb785d87e8d907a24af76016cb1a8a1d8',
  bytes: 131_624_960,
  sha256: '0a34067a40f25d3149b36885faa62bee0e5284d0f9edc102acfc00e115d953e8',
  license: 'MIT',
  minimumRamGiB: 8,
  hostBudgetGiB: 1,
  source: 'https://huggingface.co/cstr/multilingual-e5-small-GGUF',
  filename: 'multilingual-e5-small-q8_0.gguf',
})

export const builtInAiModels = [
  { tier: 'essential', label: 'Essential', model: aiModel },
  { tier: 'balanced', label: 'Balanced', model: aiBalancedModel },
  ...largerAiModels,
  { tier: 'search', label: 'Search model', model: aiSearchModel },
] as const

export type BuiltInModelTier = (typeof builtInAiModels)[number]['tier']

// Persisted registry keys keep downloads and tier-level reporting tied to the same tier across releases.
export const modelRegistryIds = {
  essential: 'qwen3.5-2b-q4-k-m',
  balanced: 'qwen3.5-4b-q4-k-m',
  advanced: 'qwen3.5-9b-q4-k-m',
  professional: 'qwen3.5-27b-q4-k-m',
  search: 'multilingual-e5-small-q8',
} as const satisfies Record<BuiltInModelTier, string>

const legacyArtifacts = {
  essential: {
    revision: '802854bfd388ed92748de119df31327962811548',
    bytes: 1_280_835_840,
    sha256: 'aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223',
    filename: 'Qwen3.5-2B-Q4_K_M.gguf',
  },
  balanced: {
    revision: '720bb031aae5488eae5d6a78768e6d826662b2ae',
    bytes: 2_740_937_888,
    sha256: '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4',
    filename: 'Qwen3.5-4B-Q4_K_M.gguf',
  },
  advanced: {
    revision: 'dcb5858fb5302827076259ceafff1690cb56d736',
    bytes: 5_680_522_464,
    sha256: '03b74727a860a56338e042c4420bb3f04b2fec5734175f4cb9fa853daf52b7e8',
    filename: 'Qwen3.5-9B-Q4_K_M.gguf',
  },
  professional: {
    revision: '207d467c0085ba5f42a8552fff6d821ff2856996',
    bytes: 16_740_812_704,
    sha256: '84b5f7f112156d63836a01a69dc3f11a6ba63b10a23b8ca7a7efaf52d5a2d806',
    filename: 'Qwen3.5-27B-Q4_K_M.gguf',
  },
  search: {
    revision: '178420da727e544c2689e89b6648b205ad176eda',
    bytes: 476_618_048,
    sha256: '22b4685acd49e9ba54cece93e59c1f6f721960da7ac872601ac8aef4245f31e6',
    filename: 'multilingual-e5-small.gguf',
  },
} as const

type CatalogFormat = 'q8' | 'legacy'

export async function modelCatalog(db: Client, format: CatalogFormat = 'q8') {
  const { rows } = await db.execute('SELECT model_id FROM ai_model_availability WHERE enabled = 1')
  const enabled = new Set(rows.map(({ model_id }) => model_id))
  return {
    models: builtInAiModels.map(({ tier, model }) => {
      const artifact = format === 'q8' ? model : legacyArtifacts[tier]
      return {
        tier,
        revision: artifact.revision,
        bytes: artifact.bytes,
        sha256: artifact.sha256,
        url: `${model.source}/resolve/${artifact.revision}/${artifact.filename}`,
        download_enabled: enabled.has(modelRegistryIds[tier]),
      }
    }),
  }
}

export async function modelAvailability(db: Client, format: CatalogFormat = 'q8') {
  const result = await db.execute({
    sql: 'SELECT enabled, updated_at FROM ai_model_availability WHERE model_id = ?',
    args: [modelRegistryIds.essential],
  })
  const row = result.rows[0]
  return {
    model:
      format === 'q8' ? aiModel : { ...aiModel, ...modelDefinition(legacyArtifacts.essential) },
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
  const registryId = modelRegistryIds.essential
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
          registryId,
          JSON.stringify({ enabled: input.enabled, sha256: aiModel.sha256 }),
          now,
          registryId,
          enabled,
        ],
      },
      {
        sql: `INSERT INTO ai_model_availability (model_id, enabled, updated_at, updated_by_user_id)
        SELECT ?, ?, ?, ? WHERE COALESCE((SELECT enabled FROM ai_model_availability WHERE model_id = ?), 0) <> ?
        ON CONFLICT(model_id) DO UPDATE SET enabled = excluded.enabled,
          updated_at = excluded.updated_at, updated_by_user_id = excluded.updated_by_user_id`,
        args: [registryId, enabled, now, actorId, registryId, enabled],
      },
    ],
    'write',
  )
  return modelAvailability(db)
}
