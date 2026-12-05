<script setup lang="ts">
import type { readAiReportUsage } from '~~/server/utils/ai-reporting'

defineProps<{ usage: Awaited<ReturnType<typeof readAiReportUsage>> }>()

const features: Record<string, string> = {
  'AI-01': 'Organize documents',
  'AI-02': 'Suggest document type',
  'AI-03': 'Suggest tags',
  'AI-04': 'Summarize documents',
  'AI-05': 'Extract key information',
  'AI-06': 'Review bundle',
  'AI-07': 'Smart search',
  'AI-08': 'Extract chronology events',
  'AI-11': 'Matter overview',
  'AI-12': 'Organize bundle',
  'AI-13': 'Document factsheet',
  'AI-14': 'Extract court directions',
  'AI-15': 'Review references',
  'AI-16': 'Hearing preparation brief',
}
const modelNames: Record<string, string> = {
  'qwen3.5-2b': 'Essential',
  'qwen3.5-4b': 'Balanced',
  'qwen3.5-9b': 'Advanced',
  'qwen3.5-27b': 'Professional',
  'multilingual-e5-small-q8': 'Search model',
}
const healthLabels: Record<string, string> = {
  installed: 'Verified installs',
  test_failed: 'Runtime self-test failures',
  resource_wait: 'Resource waits',
  download_started: 'Downloads started',
  download_cancelled: 'Download cancellations',
  download_network: 'Download connection failures',
  download_storage: 'Download storage failures',
  download_integrity: 'Artifact verification failures',
  download_source: 'Download source failures',
  download_policy: 'Catalog or download permission failures',
  download_failed: 'Other local download failures',
  received_delayed: 'Reports received two hours or more after their reported UTC hour began',
  rejected_current_hour: 'Rejected events this UTC hour',
}
const alertLabels = {
  download_failures: 'Download failures',
  artifact_verification_failures: 'Artifact verification failures',
  runtime_self_test_failures: 'Runtime self test failures',
  resource_waits: 'Resource waits',
  runtime_attempt_failures: 'Model runtime failures',
  model_fallbacks: 'Model fallbacks',
  delayed_reports: 'Delayed reports',
}
</script>

<template>
  <div>
    <p class="mt-4 text-sm">
      {{ usage.desktop.users }} {{ usage.desktop.users === 1 ? 'user' : 'users' }} with reported
      desktop activity. {{ usage.coverage.enabled }} of {{ usage.coverage.accounts }} accounts have
      an enrolled installation. {{ usage.coverage.reporting }} reported in the past seven days.
      {{ usage.coverage.offline }} are offline or have an unknown status.
      {{ usage.coverage.neverReported }} have never reported. {{ usage.coverage.disabled }} have
      reporting disabled. {{ usage.coverage.aiEnabled }} last reported Local AI enabled.
      {{ usage.coverage.active }} reported model use in the selected period.
    </p>
    <p class="mt-2 text-sm">
      Active AI advocates · {{ usage.coverage.activeSevenDays }} in 7 days ·
      {{ usage.coverage.activeThirtyDays }} in 30 days
    </p>
    <p v-if="usage.coverage.droppedEvents" class="mt-2 text-sm">
      Desktops reported {{ usage.coverage.droppedEvents }} missing events in this period.
    </p>
    <p class="mt-2 text-sm text-casepacket-muted">
      Activity on other accounts is unknown. Tests and diagnostics are excluded from feature use.
    </p>
    <h3 class="mt-6 font-semibold">Feature activity</h3>
    <p v-if="!usage.features.length" class="mt-2 text-sm text-casepacket-muted">
      No feature activity was reported in this period.
    </p>
    <ul v-else class="mt-2 divide-y divide-casepacket-rule">
      <li v-for="feature in usage.features" :key="feature.feature" class="py-3 text-sm">
        <p class="font-semibold">{{ features[feature.feature] || feature.feature }}</p>
        <p>
          {{ feature.activeAccounts }} accounts reported model use · {{ feature.executed }} jobs ran
          a model
        </p>
        <p>
          {{ feature.requested }} requests · {{ feature.terminal }} reported outcomes ·
          {{ feature.completed }} completed
        </p>
        <p>
          {{ feature.partial }} partial · {{ feature.cancelled }} cancelled ·
          {{ feature.deferred }} deferred · {{ feature.failed }} failed
        </p>
        <p v-if="feature.fallback">{{ feature.fallback }} jobs tried a fallback model</p>
        <p v-if="feature.deterministic || feature.cached">
          {{ feature.deterministic }} deterministic completions · {{ feature.cached }} cached reuses
        </p>
        <p v-if="feature.reviewAccepted || feature.reviewEdited || feature.reviewRejected">
          Suggestions · {{ feature.reviewAccepted }} accepted · {{ feature.reviewEdited }} edited ·
          {{ feature.reviewRejected }} dismissed
        </p>
      </li>
    </ul>
    <h3 class="mt-6 font-semibold">Models and diagnostics</h3>
    <p v-if="usage.models.length > 1" class="mt-2 text-sm text-casepacket-muted">
      A job that used more than one model contributes to each model’s job count.
    </p>
    <p v-if="!usage.models.length" class="mt-2 text-sm text-casepacket-muted">
      No reports received.
    </p>
    <ul v-else class="mt-2 divide-y divide-casepacket-rule">
      <li v-for="model in usage.models" :key="model.model" class="py-3 text-sm">
        <p class="font-semibold">{{ modelNames[model.model] || model.model }}</p>
        <p>
          {{ model.installations }} reported installations across
          {{ model.installedAccounts }} accounts
        </p>
        <p>
          {{ model.jobs }} reported jobs · {{ model.completed }} completed ·
          {{ model.accounts }} accounts
        </p>
        <p>
          {{ model.passed }} tests passed · {{ model.failed }} failed ·
          {{ model.deferred }} resource waits
        </p>
        <p v-if="model.p50 !== null && model.p95 !== null">
          Single-model job duration · median {{ model.p50 }} ms · 95th percentile {{ model.p95 }} ms
          · {{ model.samples }} observations
        </p>
      </li>
    </ul>
    <template v-if="usage.releases.length">
      <h3 class="mt-6 font-semibold">Installed releases</h3>
      <ul class="mt-2 divide-y divide-casepacket-rule">
        <li v-for="row in usage.releases" :key="row.sha256" class="py-2 text-sm">
          {{ row.artifactId ?? modelNames[row.model] ?? row.model }} ·
          <code :title="row.sha256">{{ row.sha256.slice(0, 12) }}</code>
          · {{ row.installations }} last reported installations across {{ row.accounts }} accounts
        </li>
      </ul>
    </template>
    <template v-if="usage.attempts.length">
      <h3 class="mt-6 font-semibold">Model runtime attempts</h3>
      <ul class="mt-2 divide-y divide-casepacket-rule">
        <li v-for="row in usage.attempts" :key="row.release + row.backend" class="py-3 text-sm">
          <p class="font-semibold">
            {{ row.artifactId ?? modelNames[row.model] ?? row.model }} ·
            {{ row.backend === 'metal' ? 'Metal' : 'CPU' }}
            <span :title="row.release">· {{ row.release.slice(0, 12) }}</span>
          </p>
          <p>
            {{ row.attempts }} attempts · {{ row.executed }} ran inference ·
            {{ row.completed }} completed
          </p>
          <p>{{ row.loaded }} of {{ row.coldLoads }} cold loads succeeded</p>
          <p>
            {{ row.failed }} failed · {{ row.cancelled }} cancelled · {{ row.pressure }} stopped
            under memory pressure · {{ row.timedOut }} timed out
          </p>
          <p v-if="row.loadP50 !== null">
            Cold load · median {{ row.loadP50 }} ms · 95th percentile {{ row.loadP95 }} ms ·
            {{ row.loadSamples }} successful loads
          </p>
          <p v-if="row.inferenceP50 !== null">
            Inference per attempt · median {{ row.inferenceP50 }} ms · 95th percentile
            {{ row.inferenceP95 }} ms · {{ row.inferenceSamples }} completed attempts
          </p>
        </li>
      </ul>
    </template>
    <h3 class="mt-6 font-semibold">Operational health</h3>
    <ul class="mt-2 divide-y divide-casepacket-rule">
      <li v-for="row in usage.health" :key="row.signal" class="py-2 text-sm">
        {{ healthLabels[row.signal] || row.signal }} · {{ row.count }}
      </li>
    </ul>
    <h3 class="mt-6 font-semibold">Health alerts</h3>
    <p v-if="!usage.healthAlerts.length" class="mt-2 text-sm text-casepacket-muted">
      No spikes detected in this period.
    </p>
    <ul v-else class="mt-2 divide-y divide-casepacket-rule">
      <li
        v-for="alert in usage.healthAlerts"
        :key="alert.metric + alert.windowStart"
        class="py-2 text-sm"
      >
        {{ alertLabels[alert.metric] }} · {{ alert.count }} reports in the hour starting
        <NuxtTime
          :datetime="alert.windowStart"
          locale="en-GB"
          date-style="short"
          time-style="short"
          time-zone="UTC"
        />
        UTC
      </li>
    </ul>
  </div>
</template>
