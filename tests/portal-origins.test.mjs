import assert from 'node:assert/strict'
import test from 'node:test'
import { portalBaseUrl, portalOrigins } from '../lib/portal-origins.ts'

test('production defaults to CasePacket and development supports isolated portal origins', (t) => {
  const previous = { NODE_ENV: process.env.NODE_ENV, BETTER_AUTH_URL: process.env.BETTER_AUTH_URL }
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
  delete process.env.BETTER_AUTH_URL
  process.env.NODE_ENV = 'production'
  assert.deepEqual(portalOrigins(), ['https://casepacket.legal'])
  process.env.NODE_ENV = 'development'
  assert.equal(portalBaseUrl(), 'http://localhost:3000')
  process.env.BETTER_AUTH_URL = 'https://preview.example.test'
  assert.deepEqual(portalOrigins(), ['https://preview.example.test'])
})

test('each portal trusts only its configured origin', () => {
  assert.deepEqual(portalOrigins('https://casepacket.legal'), ['https://casepacket.legal'])
  assert.deepEqual(portalOrigins('https://preview.example.test'), ['https://preview.example.test'])
})
