import { randomUUID } from 'node:crypto'
import type { Client } from '@libsql/client'
import { applicationFailure } from './application-error.ts'

export async function readOcrRecoveryPolicy(db: Client) {
  const { rows } = await db.execute(
    'SELECT download_enabled, execution_enabled FROM ocr_recovery_policy WHERE id = 1',
  )
  return {
    version: 1,
    download_enabled: rows[0]?.download_enabled === 1,
    execution_enabled: rows[0]?.execution_enabled === 1,
  }
}

export async function changeOcrRecoveryPolicy(db: Client, actor: string, input: unknown) {
  if (
    !input ||
    typeof input !== 'object' ||
    !('action' in input) ||
    input.action !== 'ocr_recovery_policy' ||
    !('control' in input) ||
    (input.control !== 'download' && input.control !== 'execution') ||
    !('enabled' in input) ||
    typeof input.enabled !== 'boolean'
  ) {
    applicationFailure(422)
  }
  const column = input.control === 'download' ? 'download_enabled' : 'execution_enabled'
  const enabled = Number(input.enabled)
  const now = Date.now()
  await db.batch(
    [
      {
        sql: `INSERT INTO audit_event (id, actor_user_id, event_type, subject_type, subject_id, event_detail, created_at)
        SELECT ?, ?, ?, 'ocr_recovery_policy', '1', ?, ?
        WHERE coalesce((SELECT ${column} FROM ocr_recovery_policy WHERE id=1), 0) <> ?`,
        args: [
          randomUUID(),
          actor,
          `ocr_recovery.${input.control}`,
          JSON.stringify({ enabled: input.enabled }),
          now,
          enabled,
        ],
      },
      {
        sql: `INSERT INTO ocr_recovery_policy (id, ${column}, updated_at, updated_by_user_id)
        VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET ${column}=excluded.${column},
        updated_at=excluded.updated_at, updated_by_user_id=excluded.updated_by_user_id
        WHERE ${column}<>excluded.${column}`,
        args: [enabled, now, actor],
      },
    ],
    'write',
  )
  return readOcrRecoveryPolicy(db)
}
