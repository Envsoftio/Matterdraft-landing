<script setup lang="ts">
import { parseApiError } from '~/utils/api-error'

definePageMeta({ layout: false, pageTransition: false })
usePrivatePageSeo('Customers', 'Find customer accounts in the staff workspace.')

type Customer = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  createdAt: number
  accountCount: number
  trialStatus: 'unused' | 'active' | 'expired'
}
const route = useRoute()
const searchInput = ref(typeof route.query.search === 'string' ? route.query.search : '')
const search = computed(() => (typeof route.query.search === 'string' ? route.query.search : ''))
const trial = computed(() => (route.query.trial === 'used' ? 'used' : undefined))
const trialFilter = ref(trial.value ?? 'all')
watch([search, trial], () => {
  searchInput.value = search.value
  trialFilter.value = trial.value ?? 'all'
})
const page = computed(() => {
  const value = Number(route.query.page || 1)
  return Number.isSafeInteger(value) && value > 0 ? value : 1
})
const { data, error, pending, refresh } = useDashboardFetch<{
  customers: Customer[]
  page: number
  hasMore: boolean
}>('/api/internal/customers', {
  query: { search, trial, page },
  watch: [search, trial, page],
})

function submitSearch() {
  navigateTo({
    path: '/internal/customers',
    query: {
      search: searchInput.value.trim() || undefined,
      trial: trialFilter.value === 'used' ? 'used' : undefined,
    },
  })
}
function goToPage(nextPage: number) {
  navigateTo({
    path: '/internal/customers',
    query: { search: search.value || undefined, trial: trial.value, page: String(nextPage) },
  })
}
</script>

<template>
  <NuxtLayout
    :loading="!data && !error"
    :pending="pending"
    name="portal"
    title="Customers"
    description="Find customers and review their free trial history."
  >
    <div class="portal-content">
      <form class="flex max-w-xl flex-col gap-3 sm:flex-row" @submit.prevent="submitSearch">
        <label class="sr-only" for="customer-search">Search by name or email</label>
        <CasePacketField
          ><input
            id="customer-search"
            v-model="searchInput"
            class="portal-input flex-1"
            type="search"
            maxlength="100"
            placeholder="Search name or email"
            autocomplete="off"
        /></CasePacketField>
        <label class="sr-only" for="customer-trial">Free trial usage</label>
        <CasePacketSelect
          id="customer-trial"
          v-model="trialFilter"
          class="portal-input normal-case!"
          :options="[
            { value: 'all', label: 'All customers' },
            { value: 'used', label: 'Trial used' },
          ]"
        />
        <button class="portal-button" type="submit">Search</button>
      </form>

      <div v-if="error" role="alert" class="mt-8">
        <p class="portal-error">{{ parseApiError(error).text }}</p>
        <button class="portal-button-secondary mt-3" @click="refresh()">Try again</button>
      </div>
      <div v-else class="mt-8">
        <p v-if="pending && !data" role="status" class="text-sm text-casepacket-muted">
          Loading customers…
        </p>
        <div v-else-if="data" class="overflow-x-auto border-y border-casepacket-rule">
          <table class="w-full text-left text-sm">
            <thead class="bg-casepacket-tint">
              <tr>
                <th scope="col" class="p-3">Customer</th>
                <th scope="col" class="p-3">Email</th>
                <th scope="col" class="p-3">Accounts</th>
                <th scope="col" class="p-3">Free trial</th>
                <th scope="col" class="p-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="customer in data.customers"
                :key="customer.id"
                class="border-t border-casepacket-rule"
              >
                <td class="p-3 font-semibold">
                  <NuxtLink class="portal-link" :to="`/internal/customers/${customer.id}`">{{
                    customer.name
                  }}</NuxtLink>
                </td>
                <td class="p-3">
                  {{ customer.email
                  }}<span v-if="!customer.emailVerified" class="ml-2 text-xs text-casepacket-muted"
                    >Unverified</span
                  >
                </td>
                <td class="p-3 tabular-nums">{{ customer.accountCount }}</td>
                <td class="p-3">
                  {{
                    { active: 'Active', expired: 'Expired', unused: 'Unused' }[customer.trialStatus]
                  }}
                </td>
                <td class="p-3"><NuxtTime :datetime="customer.createdAt" date-style="short" /></td>
              </tr>
            </tbody>
          </table>
          <p v-if="!data.customers.length" class="p-5 text-sm text-casepacket-muted">
            {{ search || trial ? 'No customers match these filters.' : 'No customers yet.' }}
          </p>
        </div>
        <nav
          v-if="data && (page > 1 || data.hasMore)"
          aria-label="Customer pages"
          class="mt-5 flex items-center gap-4 text-sm"
        >
          <button
            class="portal-button-secondary"
            :disabled="page <= 1 || pending"
            @click="goToPage(page - 1)"
          >
            Previous
          </button>
          <span>Page {{ page }}</span>
          <button
            class="portal-button-secondary"
            :disabled="!data.hasMore || pending"
            @click="goToPage(page + 1)"
          >
            Next
          </button>
        </nav>
      </div>
    </div>
  </NuxtLayout>
</template>
