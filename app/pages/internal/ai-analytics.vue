<script setup lang="ts">
import { parseApiError } from '~/utils/api-error'

definePageMeta({ layout: false, pageTransition: false })
usePrivatePageSeo('AI analytics', 'View reported CasePacket AI activity.')
const days = ref('30')
const { data, error, refresh, pending } = useDashboardFetch('/api/internal/ai-analytics', {
  query: computed(() => ({ days: days.value })),
})
</script>

<template>
  <NuxtLayout name="portal" title="AI analytics" :loading="pending && !data" :pending="pending">
    <div class="portal-content">
      <p v-if="error" class="portal-error" role="alert">{{ parseApiError(error).text }}</p>
      <section v-if="data" class="border border-casepacket-rule p-4 sm:p-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <label class="text-sm">
            Report period
            <select v-model="days">
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </label>
          <p class="text-sm">
            Refreshed
            <NuxtTime :datetime="data.refreshedAt" date-style="short" time-style="short" />
          </p>
          <button
            type="button"
            class="portal-button-secondary"
            :disabled="pending"
            @click="refresh()"
          >
            Refresh reports
          </button>
        </div>
        <AiUsageReport :usage="data" />
      </section>
    </div>
  </NuxtLayout>
</template>
