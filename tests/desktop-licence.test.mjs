import assert from 'node:assert/strict'
import { generateKeyPairSync, verify } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { issueDesktopLicence } from '../server/utils/desktop-licence.ts'
import {
  changeLicenceTerm,
  changeOrganisationSeat,
  currentLicenceTerm,
  endLicenceSeat,
} from '../server/utils/licence-terms.ts'

const oneDay = 24 * 60 * 60 * 1000
const now = Date.UTC(2026, 11, 5)
const term = {
  action: 'grant',
  seatQuantity: 1,
  startsAt: now,
  endsAt: now + 20 * oneDay,
  reference: 'pilot',
  reason: 'Synthetic term',
}

async function fixture(t, file = false) {
  const key = generateKeyPairSync('ed25519')
  const env = {
    CASEPACKET_DESKTOP_TRIAL_SIGNING_KEY_ID: 'test-licensing',
    CASEPACKET_DESKTOP_TRIAL_SIGNING_KEY: key.privateKey.export({ format: 'pem', type: 'pkcs8' }),
    CASEPACKET_LICENCE_OFFLINE_DAYS: '14',
    CASEPACKET_LICENCE_TRIALS_ENABLED: 'true',
  }
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key]
    process.env[key] = value
    t.after(() =>
      previous === undefined ? delete process.env[key] : (process.env[key] = previous),
    )
  }
  const directory = file ? mkdtempSync(join(tmpdir(), 'casepacket-licence-')) : null
  const url = directory ? `file:${join(directory, 'test.db')}` : 'file::memory:'
  const db = createClient({ url })
  t.after(() => {
    db.close()
    if (directory) rmSync(directory, { recursive: true, force: true })
  })
  await migrate(drizzle(db), { migrationsFolder: './drizzle' })
  await db.batch(
    [
      `INSERT INTO user (id,email,name) VALUES ('staff','staff@example.test','Staff'),('owner','owner@example.test','Owner'),
      ('a','a@example.test','A'),('b','b@example.test','B'),('billing','billing@example.test','Billing')`,
      `INSERT INTO customer_account (id,name,account_type,created_at) VALUES ('personal','Personal','personal',1),
      ('firm','Firm','organisation',1),('extra','Extra','organisation',1)`,
      `INSERT INTO account_membership (account_id,user_id,role,created_at) VALUES ('personal','owner','owner',1),
      ('firm','owner','owner',1),('firm','a','member',1),('firm','b','member',1),('firm','billing','billing_manager',1),('extra','owner','owner',1)`,
    ],
    'write',
  )
  const claims = (grant) => {
    const [header, payload, signature] = grant.split('.')
    assert.equal(JSON.parse(Buffer.from(header, 'base64url')).typ, 'casepacket-licence+jwt')
    assert.ok(
      verify(
        null,
        Buffer.from(`${header}.${payload}`),
        key.publicKey,
        Buffer.from(signature, 'base64url'),
      ),
    )
    return JSON.parse(Buffer.from(payload, 'base64url'))
  }
  return { db, url, claims }
}

test('staff-granted personal licence has an automatic seat and a bounded signed deadline', async (t) => {
  const { db, claims } = await fixture(t)
  const { id } = await changeLicenceTerm(db, 'personal', 'staff', term, now)
  const result = await issueDesktopLicence(db, 'personal', 'owner', 'refresh', now)
  assert.equal(result.status, 'active')
  assert.equal(result.expiresAt, now + 14 * oneDay)
  const signed = claims(result.grant)
  assert.equal(signed.kind, 'licence')
  assert.equal(signed.version, 4)
  assert.equal(signed.assignmentGeneration, 1)
  assert.equal(signed.exp * 1000, result.expiresAt)
  const shorter = await changeLicenceTerm(
    db,
    'personal',
    'staff',
    { ...term, action: 'revise', previousId: id, endsAt: now + oneDay },
    now,
  )
  assert.equal(
    (await issueDesktopLicence(db, 'personal', 'owner', 'refresh', now)).expiresAt,
    now + oneDay,
  )
  assert.equal(await currentLicenceTerm(db, 'personal', now + oneDay), null)
  await changeLicenceTerm(
    db,
    'personal',
    'staff',
    { action: 'revoke', previousId: shorter.id, reason: 'Synthetic revocation' },
    now,
  )
  assert.equal(
    (await issueDesktopLicence(db, 'personal', 'owner', 'refresh', now)).status,
    'term_ended',
  )
  assert.equal(
    (await db.execute("SELECT COUNT(*) AS n FROM licence_term WHERE account_id='personal'")).rows[0]
      .n,
    3,
  )
})

test('only one member can take the last seat, and reassignment and removal end refresh', async (t) => {
  const { db, url, claims } = await fixture(t, true)
  const other = createClient({ url })
  t.after(() => other.close())
  await changeLicenceTerm(db, 'firm', 'staff', term, now)
  assert.equal((await issueDesktopLicence(db, 'firm', 'a', 'refresh', now)).status, 'no_seat')
  await assert.rejects(
    changeOrganisationSeat(db, 'firm', 'billing', { action: 'assign', userId: 'a' }, now),
    { code: 'ACCESS_DENIED' },
  )
  const outcomes = await Promise.allSettled([
    changeOrganisationSeat(db, 'firm', 'owner', { action: 'assign', userId: 'a' }, now),
    changeOrganisationSeat(other, 'firm', 'owner', { action: 'assign', userId: 'b' }, now),
  ])
  assert.equal(outcomes.filter((result) => result.status === 'fulfilled').length, 1)
  const holder = outcomes[0].status === 'fulfilled' ? 'a' : 'b'
  const next = holder === 'a' ? 'b' : 'a'
  assert.equal(
    claims((await issueDesktopLicence(db, 'firm', holder, 'refresh', now)).grant)
      .assignmentGeneration,
    1,
  )
  await changeOrganisationSeat(
    db,
    'firm',
    'owner',
    { action: 'reassign', userId: next, previousUserId: holder },
    now + 1,
  )
  assert.equal(
    (await issueDesktopLicence(db, 'firm', holder, 'refresh', now + 1)).status,
    'assignment_removed',
  )
  await changeOrganisationSeat(
    db,
    'firm',
    'owner',
    { action: 'reassign', userId: holder, previousUserId: next },
    now + 2,
  )
  assert.equal(
    claims((await issueDesktopLicence(db, 'firm', holder, 'refresh', now + 3)).grant)
      .assignmentGeneration,
    3,
  )
  const tx = await db.transaction('write')
  try {
    await endLicenceSeat(tx, 'firm', holder, now + 4)
    await tx.execute({
      sql: "DELETE FROM account_membership WHERE account_id='firm' AND user_id=?",
      args: [holder],
    })
    await tx.commit()
  } finally {
    tx.close()
  }
  await assert.rejects(issueDesktopLicence(db, 'firm', holder, 'refresh', now + 5), {
    code: 'ACCESS_DENIED',
  })
})

test('a v4 trial can be refreshed but a second trial for the same person is refused', async (t) => {
  const { db, claims } = await fixture(t)
  const first = await issueDesktopLicence(db, 'personal', 'owner', 'activate', now)
  assert.equal(claims(first.grant).kind, 'trial')
  assert.equal(first.expiresAt, now + 7 * oneDay)
  assert.equal(
    (await issueDesktopLicence(db, 'personal', 'owner', 'refresh', now + oneDay)).expiresAt,
    first.expiresAt,
  )
  assert.equal(
    (await issueDesktopLicence(db, 'extra', 'owner', 'activate', now + 1000)).status,
    'trial_ended',
  )
})
