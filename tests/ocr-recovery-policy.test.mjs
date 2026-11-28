import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createClient } from '@libsql/client'
import {
  changeOcrRecoveryPolicy,
  readOcrRecoveryPolicy,
} from '../server/utils/ocr-recovery-policy.ts'

test('OCR download pause and execution authorization are independent and audited', async () => {
  const db = createClient({ url: ':memory:' })
  try {
    await db.execute(`CREATE TABLE audit_event (
      id TEXT PRIMARY KEY, actor_user_id TEXT, event_type TEXT, subject_type TEXT,
      subject_id TEXT, event_detail TEXT, created_at INTEGER
    )`)
    await db.execute(
      await readFile(new URL('../drizzle/0034_ocr_recovery_policy.sql', import.meta.url), 'utf8'),
    )
    const change = (control, enabled) =>
      changeOcrRecoveryPolicy(db, 'synthetic-staff', {
        action: 'ocr_recovery_policy',
        control,
        enabled,
      })
    assert.deepEqual(await readOcrRecoveryPolicy(db), {
      version: 1,
      download_enabled: false,
      execution_enabled: false,
    })
    await change('download', true)
    await change('execution', true)
    assert.deepEqual(await change('download', false), {
      version: 1,
      download_enabled: false,
      execution_enabled: true,
    })
    await change('download', false)
    assert.deepEqual(await change('execution', false), {
      version: 1,
      download_enabled: false,
      execution_enabled: false,
    })
    await assert.rejects(() => change('model', true))
    assert.deepEqual(
      (await db.execute('SELECT event_type FROM audit_event ORDER BY rowid')).rows.map(
        (row) => row.event_type,
      ),
      [
        'ocr_recovery.download',
        'ocr_recovery.execution',
        'ocr_recovery.download',
        'ocr_recovery.execution',
      ],
    )
  } finally {
    db.close()
  }
})
