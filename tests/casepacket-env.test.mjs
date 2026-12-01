import assert from 'node:assert/strict'
import test from 'node:test'
import { casePacketEnv } from '../lib/casepacket-env.mjs'
import { getEarlyAccessDestination } from '../lib/early-access-sheets.mjs'

test('portal configuration reads only CasePacket environment keys', () => {
  const env = {
    MATTERDRAFT_RELEASES_GITHUB_TOKEN: 'retired-fixture',
    CASEPACKET_DESKTOP_VAULT_RECOVERY_ENCRYPTION_KEY: 'fixture-key',
    CASEPACKET_EARLY_ACCESS_GOOGLE_SHEETS_URL: 'https://script.google.com/macros/s/id/exec',
    CASEPACKET_EARLY_ACCESS_GOOGLE_SHEETS_SECRET: 'f'.repeat(32),
  }
  assert.equal(casePacketEnv('RELEASES_GITHUB_TOKEN', env), undefined)
  assert.equal(casePacketEnv('DESKTOP_VAULT_RECOVERY_ENCRYPTION_KEY', env), 'fixture-key')
  assert.equal(
    casePacketEnv('RELEASES_GITHUB_TOKEN', { ...env, CASEPACKET_RELEASES_GITHUB_TOKEN: 'fixture' }),
    'fixture',
  )
  assert.ok(getEarlyAccessDestination(env))
  assert.equal(
    getEarlyAccessDestination({ ...env, CASEPACKET_EARLY_ACCESS_GOOGLE_SHEETS_SECRET: '' }),
    null,
  )
})
