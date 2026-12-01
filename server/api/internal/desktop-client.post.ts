import { applicationRoute, applicationFailure } from '../../utils/application-error'
import {
  builtInDesktopClientId,
  desktopRedirectUri,
  isRegisteredDesktopClient,
} from '../../../lib/registered-desktop-client'
import { requireStaff } from '../../utils/customer-account'
import { requireSamePortalOrigin } from '../../utils/portal-request-origin'

export default applicationRoute('/api/internal/desktop-client', async (event) => {
  await requireStaff(event, 'super_admin')
  requireSamePortalOrigin(event)
  // Compatibility for older admin callers. Registration is now deployment data;
  // never recreate or re-enable a disabled client from this endpoint.
  if (!(await isRegisteredDesktopClient(builtInDesktopClientId))) applicationFailure(503)
  return { clientId: builtInDesktopClientId, redirectUri: desktopRedirectUri, created: false }
})
