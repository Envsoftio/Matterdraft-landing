<script setup lang="ts">
import { parseApiError } from '~/utils/api-error'

definePageMeta({ layout: false, pageTransition: false })
usePrivatePageSeo(
  'Customer details',
  'Review customer account and membership details in the staff workspace.',
)

type Detail = {
  customer: { id: string; name: string; email: string; emailVerified: boolean; createdAt: number }
  trials: {
    accountId: string
    accountName: string
    startedAt: number
    expiresAt: number
    status: 'active' | 'expired'
  }[]
  memberships: {
    accountId: string
    accountName: string
    accountType: string
    role: string
    joinedAt: number
  }[]
}
const route = useRoute()
const userId = computed(() => String(route.params.userId))
const { data, error, refresh, pending } = useDashboardFetch<Detail>(
  () => `/api/internal/customers/${encodeURIComponent(userId.value)}`,
  { watch: [userId] },
)
</script>

<template>
  <NuxtLayout
    :loading="!data && !error"
    :pending="pending"
    name="portal"
    :title="data?.customer.name || (error ? 'Customer unavailable' : 'Customer')"
    :description="data ? 'Customer' : undefined"
  >
    <div class="portal-content">
      <NuxtLink to="/internal/customers" class="portal-link">← Customers</NuxtLink>
      <template v-if="data">
        <dl class="portal-detail mt-8 grid gap-5 sm:grid-cols-2">
          <div>
            <dt>Email</dt>
            <dd class="mt-1 break-all font-semibold">{{ data.customer.email }}</dd>
          </div>
          <div>
            <dt>Email status</dt>
            <dd class="mt-1 font-semibold">
              {{ data.customer.emailVerified ? 'Verified' : 'Unverified' }}
            </dd>
          </div>
          <div>
            <dt>Registered</dt>
            <dd class="mt-1 font-semibold">
              <NuxtTime :datetime="data.customer.createdAt" date-style="short" />
            </dd>
          </div>
        </dl>
        <section class="mt-10" aria-labelledby="trial-history">
          <h2 id="trial-history" class="font-heading text-xl font-semibold">Free trial history</h2>
          <div
            v-if="data.trials.length"
            class="mt-5 overflow-x-auto border-y border-casepacket-rule"
          >
            <table class="w-full text-left text-sm" aria-labelledby="trial-history">
              <thead class="bg-casepacket-tint">
                <tr>
                  <th scope="col" class="p-3">Account</th>
                  <th scope="col" class="p-3">Status</th>
                  <th scope="col" class="p-3">Started</th>
                  <th scope="col" class="p-3">Expires</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="trial in data.trials"
                  :key="trial.accountId"
                  class="border-t border-casepacket-rule"
                >
                  <td class="p-3 font-semibold">{{ trial.accountName }}</td>
                  <td class="p-3">{{ trial.status === 'active' ? 'Active' : 'Expired' }}</td>
                  <td class="p-3">
                    <NuxtTime :datetime="trial.startedAt" date-style="medium" time-style="short" />
                  </td>
                  <td class="p-3">
                    <NuxtTime :datetime="trial.expiresAt" date-style="medium" time-style="short" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="mt-4 text-sm text-casepacket-muted">
            This customer has never started a free trial.
          </p>
        </section>
        <section class="mt-10">
          <h2 class="font-heading text-xl font-semibold">Account memberships</h2>
          <div class="mt-5 overflow-x-auto border-y border-casepacket-rule">
            <table v-if="data.memberships.length" class="w-full text-left text-sm">
              <thead class="bg-casepacket-tint">
                <tr>
                  <th scope="col" class="p-3">Account</th>
                  <th scope="col" class="p-3">Type</th>
                  <th scope="col" class="p-3">Role</th>
                  <th scope="col" class="p-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="membership in data.memberships"
                  :key="membership.accountId"
                  class="border-t border-casepacket-rule"
                >
                  <td class="p-3 font-semibold">{{ membership.accountName }}</td>
                  <td class="p-3 capitalize">{{ membership.accountType }}</td>
                  <td class="p-3 capitalize">{{ membership.role.replace('_', ' ') }}</td>
                  <td class="p-3">
                    <NuxtTime :datetime="membership.joinedAt" date-style="short" />
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-else class="p-5 text-sm text-casepacket-muted">
              This customer has no account memberships.
            </p>
          </div>
        </section>
        <div v-for="membership in data.memberships" :key="membership.accountId">
          <StaffLicenceTerms
            :account-id="membership.accountId"
            :account-name="membership.accountName"
            :personal="membership.accountType === 'personal'"
          />
          <ComputersPanel
            v-if="membership.accountType === 'personal'"
            :account-id="membership.accountId"
            staff
          />
        </div>
      </template>
      <div v-else-if="error" role="alert" class="mt-8">
        <p class="mt-3 text-casepacket-muted">{{ parseApiError(error).text }}</p>
        <button class="portal-button mt-5" @click="refresh()">Try again</button>
      </div>
    </div>
  </NuxtLayout>
</template>
