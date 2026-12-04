<script setup lang="ts">
import { parseApiError } from '~/utils/api-error'

definePageMeta({ layout: false, pageTransition: false })
usePrivatePageSeo('AI reporting', 'Manage optional AI reports for your CasePacket account.')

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

async function update(action: 'withdraw' | 'delete') {
  if (busy.value) return
  busy.value = true
  problem.value = ''
  notice.value = ''
  try {
    await $fetch(url, { method: 'POST', body: { action } })
    confirmDelete.value = false
    notice.value =
      action === 'delete' ? 'Your AI reports were deleted.' : 'Your AI reporting is off.'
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
    title="AI reporting"
    description="Manage AI reporting for this account."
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
          You have no AI reporting installations for this account.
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
                  installation.diagnostics
                    ? 'Setup and diagnostics on'
                    : 'Setup and diagnostics off'
                }}
                ·
                {{ installation.featureActivity ? 'Feature activity on' : 'Feature activity off' }}
              </p>
              <p>
                {{
                  installation.enrollmentSource === 'default'
                    ? installation.enabled
                      ? 'On by default'
                      : 'Originally on by default'
                    : installation.enrollmentSource === 'explicit'
                      ? 'Turned on by you'
                      : 'Previous reporting setting'
                }}
              </p>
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
        <p v-if="data.optedOut" class="mt-2 text-sm">
          Reporting stays off on new installations for this account.
        </p>
        <p v-else class="mt-2 text-sm">
          New installations use default reporting settings and respect your previous choices.
        </p>
        <p class="mt-2 text-sm">
          Turn off uploads across your installations for this account. Deleting also clears reports
          and daily usage summaries held by CasePacket. You can turn reporting back on for an
          installation in the desktop app.
        </p>
        <p v-if="problem" class="portal-error mt-4" role="alert">{{ problem }}</p>
        <p v-if="notice" class="portal-notice mt-4" role="status">{{ notice }}</p>
        <div class="mt-4 flex flex-wrap gap-3">
          <button
            v-if="!data.optedOut || data.installations.some((item) => item.enabled)"
            type="button"
            class="portal-button-secondary"
            :disabled="busy || confirmDelete"
            @click="update('withdraw')"
          >
            Turn off AI reporting
          </button>
          <button
            v-if="data.installations.length && !confirmDelete"
            type="button"
            class="portal-button-secondary"
            :disabled="busy"
            @click="confirmDelete = true"
          >
            Delete my AI reports
          </button>
          <template v-if="confirmDelete">
            <button
              type="button"
              class="portal-button-secondary"
              :disabled="busy"
              @click="update('delete')"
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
