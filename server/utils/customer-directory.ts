import type { Client } from '@libsql/client'

export const customerPageSize = 25

export async function listCustomers(
  db: Client,
  search: string,
  page: number,
  trialUsed = false,
  now = Date.now(),
) {
  const term = search.toLowerCase()
  const result = await db.execute({
    sql: `SELECT u.id, u.name, u.email, u.email_verified, u.created_at,
      COUNT(m.account_id) AS account_count,
      trial.expires_at AS trial_expires_at
      FROM user u LEFT JOIN account_membership m ON m.user_id = u.id
      LEFT JOIN (
        SELECT started_by_user_id, MAX(expires_at) AS expires_at
        FROM licence_trial GROUP BY started_by_user_id
      ) trial ON trial.started_by_user_id = u.id
      WHERE NOT EXISTS (SELECT 1 FROM staff_access WHERE user_id = u.id)
        AND (? = '' OR instr(lower(u.name), ?) > 0 OR instr(lower(u.email), ?) > 0)
        AND (? = 0 OR trial.expires_at IS NOT NULL)
      GROUP BY u.id
      ORDER BY u.created_at DESC, u.id DESC LIMIT ? OFFSET ?`,
    args: [
      term,
      term,
      term,
      Number(trialUsed),
      customerPageSize + 1,
      (page - 1) * customerPageSize,
    ],
  })
  return {
    customers: result.rows.slice(0, customerPageSize).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      email: String(row.email),
      emailVerified: Boolean(row.email_verified),
      createdAt: Number(row.created_at),
      accountCount: Number(row.account_count),
      trialStatus:
        row.trial_expires_at == null ? 'unused' : trialStatus(Number(row.trial_expires_at), now),
    })),
    page,
    hasMore: result.rows.length > customerPageSize,
  }
}

function trialStatus(expiresAt: number, now: number) {
  return expiresAt > now ? 'active' : 'expired'
}

export async function listCustomerTrials(db: Client, userId: string, now = Date.now()) {
  const { rows } = await db.execute({
    sql: `SELECT a.id, a.name, t.started_at, t.expires_at
      FROM licence_trial t JOIN customer_account a ON a.id = t.account_id
      WHERE t.started_by_user_id = ?
      ORDER BY t.started_at DESC, t.account_id`,
    args: [userId],
  })
  return rows.map((row) => ({
    accountId: String(row.id),
    accountName: String(row.name),
    startedAt: Number(row.started_at),
    expiresAt: Number(row.expires_at),
    status: trialStatus(Number(row.expires_at), now),
  }))
}
