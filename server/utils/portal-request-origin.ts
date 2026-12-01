import { getHeader, getRequestURL, type H3Event } from 'h3'
import { portalOrigins } from '../../lib/portal-origins.ts'
import { applicationFailure } from './application-error.ts'

export function portalRequestOrigin(event: H3Event) {
  let origin: string
  try {
    origin = getRequestURL(event).origin
  } catch {
    return null
  }
  return portalOrigins().includes(origin) ? origin : null
}

export function requireSamePortalOrigin(event: H3Event) {
  const origin = portalRequestOrigin(event)
  if (!origin || getHeader(event, 'origin') !== origin) applicationFailure(403)
  return origin
}
