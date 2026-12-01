export function portalBaseUrl() {
  return (
    process.env.BETTER_AUTH_URL ||
    (process.env.NODE_ENV === 'production' ? 'https://casepacket.legal' : 'http://localhost:3000')
  )
}

export function portalOrigins(baseURL = portalBaseUrl()) {
  return [new URL(baseURL).origin]
}
