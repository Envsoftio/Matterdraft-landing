import assert from 'node:assert/strict'
import test from 'node:test'
import { casePacketEnv } from '../lib/casepacket-env.mjs'
import { getEarlyAccessDestination } from '../lib/early-access-sheets.mjs'

test('existing portal secrets work during rollout and explicit replacements take priority', () => {
  const previous = {
    MATTERDRAFT_RELEASES_GITHUB_TOKEN: 'previous-fixture',
    DESKTOP_VAULT_RECOVERY_ENCRYPTION_KEY: 'previous-fixture-key',
    EARLY_ACCESS_GOOGLE_SHEETS_URL: 'https://script.google.com/macros/s/id/exec',
    EARLY_ACCESS_GOOGLE_SHEETS_SECRET: 'f'.repeat(32),
  }
  assert.equal(casePacketEnv('RELEASES_GITHUB_TOKEN', previous), 'previous-fixture')
  assert.equal(
    casePacketEnv('DESKTOP_VAULT_RECOVERY_ENCRYPTION_KEY', previous),
    'previous-fixture-key',
  )
  assert.ok(getEarlyAccessDestination(previous))
  assert.equal(
    casePacketEnv('RELEASES_GITHUB_TOKEN', {
      ...previous,
      CASEPACKET_RELEASES_GITHUB_TOKEN: 'current-fixture',
    }),
    'current-fixture',
  )
  assert.equal(
    getEarlyAccessDestination({ ...previous, CASEPACKET_EARLY_ACCESS_GOOGLE_SHEETS_SECRET: '' }),
    null,
  )
})
