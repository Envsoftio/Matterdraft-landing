import { client } from '../../../../lib/db'
import { applicationFailure, applicationRoute } from '../../../utils/application-error'
import { requireAccount } from '../../../utils/customer-account'
import { canManageBilling } from '../../../utils/licence-access'
import { listLicencePlans, publicPlan } from '../../../utils/licence-plans'
import { getLicenceTrial, licenceTrialsEnabled } from '../../../utils/licence-trials'
import { accountPurchases, maxDeviceQuantity } from '../../../utils/licence-purchases'
import { checkoutEnabled } from '../../../utils/razorpay-payment-links'
import { listPrepaidDiscounts, publicDiscount } from '../../../utils/prepaid-discounts'
import {
  assignedLicenceSeats,
  currentLicenceTerm,
  staffTermEndedForPurchase,
} from '../../../utils/licence-terms'

export default applicationRoute('/api/accounts/[accountId]/billing', async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const { account } = await requireAccount(event, getRouterParam(event, 'accountId') || '')
  if (!canManageBilling(account.role)) applicationFailure(403)
  const [plans, trial, purchases, discounts, term, assignedSeats] = await Promise.all([
    listLicencePlans(client, account.accountType),
    getLicenceTrial(client, account.id),
    accountPurchases(client, account.id),
    listPrepaidDiscounts(client),
    currentLicenceTerm(client, account.id),
    assignedLicenceSeats(client, account.id),
  ])
  const trialsEnabled = licenceTrialsEnabled()
  const canCheckout = checkoutEnabled()
  const staffTermEnded =
    term?.source === 'purchase' &&
    (await staffTermEndedForPurchase(client, account.id, term.startsAt))
  return {
    ...purchases,
    licenceTerm: term
      ? {
          startsAt: term.startsAt,
          endsAt: term.endsAt,
          seatQuantity: term.seatQuantity,
          source: term.source,
        }
      : null,
    staffTermEnded,
    assignedSeats,
    canPurchase: canCheckout,
    checkoutEnabled: canCheckout,
    maxDeviceQuantity,
    plans: plans.map(publicPlan),
    discounts: discounts.map(publicDiscount),
    trial:
      trial.status !== 'available' || (trialsEnabled && account.role === 'owner') ? trial : null,
  }
})
