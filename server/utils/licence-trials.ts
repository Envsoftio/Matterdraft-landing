import type { Client, Row } from '@libsql/client'
import { casePacketEnv } from '../../lib/casepacket-env.mjs'

export const trialDuration = 7 * 24 * 60 * 60 * 1000

export function licenceTrialsEnabled() {
  return (casePacketEnv('LICENCE_TRIALS_ENABLED') || 'true') === 'true'
}

function trialView(trial: Row | undefined, now: number) {
  if (!trial)
    return { status: 'available' as const, startedAt: null, expiresAt: null, access: null }
  const expiresAt = Number(trial.expires_at)
  const active = expiresAt > now
  return {
    status: active ? ('active' as const) : ('ended' as const),
    startedAt: Number(trial.started_at),
    expiresAt,
    access: active ? ('full' as const) : null,
  }
}

export async function getLicenceTrial(db: Client, accountId: string, now = Date.now()) {
  const { rows } = await db.execute({
    sql: 'SELECT started_at, expires_at FROM licence_trial WHERE account_id = ?',
    args: [accountId],
  })
  return trialView(rows[0], now)
}

export async function trialAlreadyUsed(db: Pick<Client, 'execute'>, userId: string) {
  const { rows } = await db.execute({
    sql: 'SELECT 1 FROM licence_trial WHERE started_by_user_id=? LIMIT 1',
    args: [userId],
  })
  return rows.length > 0
}

export async function listDesktopTrialExpiries(db: Client, userId: string) {
  const { rows } = await db.execute({
    sql: `SELECT t.account_id, t.expires_at
      FROM licence_trial t JOIN account_membership m ON m.account_id = t.account_id
      WHERE m.user_id = ? AND m.role IN ('owner', 'billing_manager')`,
    args: [userId],
  })
  const usedTrial = await trialAlreadyUsed(db, userId)
  return {
    serverTime: Date.now(),
    canStart: licenceTrialsEnabled() && !usedTrial,
    expiries: Object.fromEntries(
      rows.map((row) => [String(row.account_id), Number(row.expires_at)]),
    ),
  }
}
