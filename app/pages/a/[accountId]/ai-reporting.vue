<script setup lang="ts">
import { parseApiError } from '~/utils/api-error'

definePageMeta({ layout: false, pageTransition: false })
usePrivatePageSeo(
  'Usage reporting',
  'View installation activity and delete usage reports for your CasePacket account.',
)

const route = useRoute()
const url = `/api/accounts/${String(route.params.accountId)}/ai-reporting` as const
const { data, error, pending, refresh } = useDashboardFetch(url)
const busy = ref(false)
const confirmDelete = ref(false)
const problem = ref('')
const notice = ref('')
const utcTime = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

async function deleteReports() {
  if (busy.value) return
  busy.value = true
  problem.value = ''
  notice.value = ''
  try {
    await $fetch(url, { method: 'POST', body: { action: 'delete' } })
    confirmDelete.value = false
    notice.value = 'Your usage reports were deleted.'
    await refresh()
  } catch (error) {
    problem.value = parseApiError(error).text
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <NuxtLayout
    name="portal"
    title="Usage reporting"
    description="Manage Usage reporting for this account."
    :loading="pending && !data"
    :pending="pending"
  >
    <div class="portal-content customer-content customer-page">
      <p v-if="error" class="portal-error" role="alert">
        {{ parseApiError(error).text }}
        <button class="portal-link ml-2" type="button" @click="refresh()">Try again</button>
      </p>
      <section
        v-else-if="data"
        class="customer-section customer-section-first"
        aria-labelledby="reporting-installations"
      >
        <h2 id="reporting-installations" class="title-3">Your desktop installations</h2>
        <p v-if="!data.installations.length" class="mt-2 text-sm">
          You have no Usage reporting installations for this account.
        </p>
        <template v-else>
          <ul class="mt-2 divide-y divide-casepacket-rule">
            <li
              v-for="installation in data.installations"
              :key="installation.id"
              class="py-3 text-sm"
            >
              <p class="font-semibold">Installation {{ installation.id.slice(0, 8) }}</p>
              <p>
                {{
                  installation.lastReport
                    ? `Last reported ${utcTime.format(installation.lastReport)} UTC`
                    : 'No report on record'
                }}
              </p>
            </li>
          </ul>
        </template>
        <p class="mt-2 text-sm">
          Signed in desktop workspaces report app activity, AI feature usage and setup diagnostics.
          Deleting clears the usage reports and daily summaries held by CasePacket. Future activity
          continues to be reported.
        </p>
        <p v-if="problem" class="portal-error mt-4" role="alert">{{ problem }}</p>
        <p v-if="notice" class="portal-notice mt-4" role="status">{{ notice }}</p>
        <div class="mt-4 flex flex-wrap gap-3">
          <button
            v-if="data.installations.length && !confirmDelete"
            type="button"
            class="portal-button-secondary"
            :disabled="busy"
            @click="confirmDelete = true"
          >
            Delete my usage reports
          </button>
          <template v-if="confirmDelete">
            <button
              type="button"
              class="portal-button-secondary"
              :disabled="busy"
              @click="deleteReports()"
            >
              Confirm deletion
            </button>
            <button
              type="button"
              class="portal-link"
              :disabled="busy"
              @click="confirmDelete = false"
            >
              Keep my reports
            </button>
          </template>
        </div>
      </section>
    </div>
  </NuxtLayout>
</template>
