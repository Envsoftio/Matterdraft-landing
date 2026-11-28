import { expireAiReports } from '../../lib/ai-reporting-retention.ts'

export const config = { schedule: '@hourly' }

export default async function aiReportingRetention() {
  try {
    const { client } = await import('../../lib/db.ts')
    await expireAiReports(client)
  } catch {
    throw new Error('AI reporting retention could not run.')
  }
}
