import { runAiHealthAlerts } from '../../lib/ai-health-alerts.ts'

export const config = { schedule: '@hourly' }

export default async function aiHealthAlerts() {
  try {
    const { client } = await import('../../lib/db.ts')
    await runAiHealthAlerts(client)
  } catch {
    throw new Error('AI health spike detection could not run.')
  }
}
