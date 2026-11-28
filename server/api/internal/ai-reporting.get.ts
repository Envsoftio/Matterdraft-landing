import { client } from '../../../lib/db'
import { applicationRoute } from '../../utils/application-error'
import { requireStaff } from '../../utils/customer-account'
import {
  aiReportingFilters,
  readAiInstallation,
  readAiReports,
  readAiReportUsage,
} from '../../utils/ai-reporting'

export default applicationRoute('/api/internal/ai-reporting', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const actor = await requireStaff(event, 'super_admin')
  const query = getQuery(event)
  const days = query.days === '7' ? 7 : query.days === '90' ? 90 : 30
  const page = Math.min(10_000, Math.max(1, Number.parseInt(String(query.page ?? '1'), 10) || 1))
  const installations = await readAiReports(client, actor.id, page, days, aiReportingFilters(query))
  const usage = await readAiReportUsage(client, days)
  const detail =
    typeof query.installation === 'string'
      ? await readAiInstallation(client, actor.id, query.installation, days)
      : null
  return { installations, usage, detail, page }
})
