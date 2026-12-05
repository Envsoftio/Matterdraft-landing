import test from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@libsql/client'
import { listCustomers, listCustomerTrials } from '../server/utils/customer-directory.ts'

test('customer directory filters safely, counts memberships, and pages without repeats', async () => {
  const db = createClient({ url: 'file::memory:' })
  try {
    await db.execute(
      'CREATE TABLE user (id TEXT PRIMARY KEY, name TEXT, email TEXT, email_verified INTEGER, created_at INTEGER)',
    )
    await db.execute('CREATE TABLE account_membership (account_id TEXT, user_id TEXT)')
    await db.execute('CREATE TABLE staff_access (user_id TEXT PRIMARY KEY, active INTEGER)')
    await db.execute('CREATE TABLE customer_account (id TEXT PRIMARY KEY, name TEXT)')
    await db.execute(
      'CREATE TABLE licence_trial (account_id TEXT PRIMARY KEY, started_by_user_id TEXT, started_at INTEGER, expires_at INTEGER)',
    )
    for (let index = 0; index < 27; index++) {
      const id = `user_${String(index).padStart(2, '0')}`
      await db.execute({
        sql: 'INSERT INTO user VALUES (?, ?, ?, ?, ?)',
        args: [id, `Customer ${index}`, `customer${index}@example.test`, index % 2, index],
      })
    }
    await db.execute("INSERT INTO account_membership VALUES ('a', 'user_26'), ('b', 'user_26')")
    await db.execute("INSERT INTO user VALUES ('staff', 'Staff', 'staff@example.test', 1, 28)")
    await db.execute("INSERT INTO staff_access VALUES ('staff', 1)")

    await db.execute("INSERT INTO customer_account VALUES ('a', 'Solo'), ('old', 'Former firm')")
    await db.execute(
      "INSERT INTO licence_trial VALUES ('a', 'user_26', 100, 200), ('old', 'user_01', 10, 100), ('staff-account', 'staff', 100, 200)",
    )

    const first = await listCustomers(db, '', 1)
    const second = await listCustomers(db, '', 2)
    assert.equal(first.customers.length, 25)
    assert.equal(first.hasMore, true)
    assert.equal(first.customers[0].id, 'user_26')
    assert.equal(first.customers[0].accountCount, 2)
    assert.deepEqual(
      second.customers.map((customer) => customer.id),
      ['user_01', 'user_00'],
    )
    assert.equal(second.hasMore, false)
    assert.equal(
      new Set([...first.customers, ...second.customers].map((customer) => customer.id)).size,
      27,
    )

    const filtered = await listCustomers(db, 'CUSTOMER26@EXAMPLE.TEST', 1)
    assert.deepEqual(
      filtered.customers.map((customer) => customer.id),
      ['user_26'],
    )
    const trialUsers = await listCustomers(db, '', 1, true, 100)
    assert.deepEqual(
      trialUsers.customers.map(({ id, trialStatus }) => ({ id, trialStatus })),
      [
        { id: 'user_26', trialStatus: 'active' },
        { id: 'user_01', trialStatus: 'expired' },
      ],
    )
    assert.equal(second.customers[1].trialStatus, 'unused')
    assert.deepEqual((await listCustomers(db, 'customer0@example.test', 1, true)).customers, [])
    assert.deepEqual(await listCustomerTrials(db, 'user_01', 100), [
      {
        accountId: 'old',
        accountName: 'Former firm',
        startedAt: 10,
        expiresAt: 100,
        status: 'expired',
      },
    ])
    assert.deepEqual(await listCustomerTrials(db, 'user_00'), [])
    assert.deepEqual((await listCustomers(db, "' OR 1=1 --", 1)).customers, [])
  } finally {
    db.close()
  }
})
