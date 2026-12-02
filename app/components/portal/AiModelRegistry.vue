<script setup lang="ts">
import type { AdminAiModel } from '~~/server/utils/ai-model-registry'
import { parseApiError } from '~/utils/api-error'

const props = defineProps<{
  models: AdminAiModel[]
  refresh: () => Promise<void>
}>()

type EditableArtifact = Omit<AdminAiModel['artifact'], 'bytes'> & { bytes: number | '' }
type DesktopTier = NonNullable<AdminAiModel['tier']>

const desktopTiers: Record<DesktopTier, string> = {
  essential: 'Essential',
  balanced: 'Balanced',
  advanced: 'Advanced',
  professional: 'Professional',
  search: 'Search',
}
const publicationTiers = ref<Partial<Record<string, DesktopTier>>>({})

const editor = ref<{
  id: string
  version?: number
  name: string
  mode: string
  tier?: AdminAiModel['tier']
  artifact: EditableArtifact
}>()
const formTitle = ref<HTMLElement>()
let editorTrigger: HTMLElement | undefined
const busy = ref(false)
const notice = ref('')
const problem = ref('')
const fetchingMetadata = ref(false)
const metadataNotice = ref('')
const metadataProblem = ref('')

function downloadsDisabled(model: AdminAiModel) {
  return model.downloads !== true
}

function modelStatus(model: AdminAiModel) {
  if (!model.published) return 'Draft'
  return downloadsDisabled(model) ? 'Disabled' : 'Enabled'
}

async function openEditor(model: AdminAiModel | undefined, event: MouseEvent) {
  problem.value = ''
  notice.value = ''
  metadataNotice.value = ''
  metadataProblem.value = ''
  if (event.currentTarget instanceof HTMLElement) editorTrigger = event.currentTarget
  editor.value = model
    ? {
        id: model.id,
        version: model.version,
        name: model.name,
        mode: model.mode,
        tier: model.tier,
        artifact: { ...model.artifact },
      }
    : {
        id: '',
        name: '',
        mode: '',
        artifact: { url: '', revision: '', bytes: '', sha256: '', license: '' },
      }
  await nextTick()
  formTitle.value?.focus()
}

async function closeEditor() {
  editor.value = undefined
  problem.value = ''
  await nextTick()
  editorTrigger?.focus()
}

async function update(body: Record<string, unknown>, message: string) {
  if (busy.value) return
  busy.value = true
  notice.value = ''
  problem.value = ''
  try {
    await $fetch('/api/internal/ai-models', { method: 'POST', body })
    await props.refresh()
    busy.value = false
    if (editor.value) await closeEditor()
    notice.value = message
  } catch (error) {
    problem.value = parseApiError(error).text
  } finally {
    busy.value = false
  }
}

async function fetchMetadata(url: string) {
  const artifact = editor.value?.artifact
  if (!artifact || !url.trim() || busy.value || fetchingMetadata.value) return
  fetchingMetadata.value = true
  metadataNotice.value = ''
  metadataProblem.value = ''
  try {
    const metadata = await $fetch('/api/internal/ai-models/artifact-metadata', {
      method: 'POST',
      body: { url },
    })
    artifact.url = metadata.url
    artifact.revision = metadata.revision
    artifact.bytes = metadata.bytes
    artifact.sha256 = metadata.sha256 ?? ''
    metadataNotice.value = metadata.sha256
      ? 'Revision, download size and SHA-256 filled in.'
      : 'Revision and download size filled in. Enter the SHA-256 manually.'
  } catch (error) {
    const { code, text } = parseApiError(error)
    metadataProblem.value =
      code === 'INVALID_INPUT'
        ? 'Use a public Hugging Face GGUF file link or enter the artifact details manually.'
        : code === 'NOT_FOUND'
          ? 'Hugging Face did not return the file metadata. Check the link or enter the details manually.'
          : text
  } finally {
    fetchingMetadata.value = false
  }
}

function editArtifactUrl(event: Event) {
  const artifact = editor.value?.artifact
  if (!artifact) return
  const url = (event.target as HTMLInputElement).value
  if (url.trim() !== artifact.url.trim()) {
    Object.assign(artifact, { revision: '', bytes: '', sha256: '', license: '' })
    metadataNotice.value = ''
    metadataProblem.value = ''
  }
  artifact.url = url
  if (
    event instanceof InputEvent &&
    event.inputType === 'insertFromPaste' &&
    /^https:\/\/huggingface\.co\//i.test(url.trim())
  )
    void fetchMetadata(url)
}

function save() {
  const model = editor.value
  if (!model || fetchingMetadata.value) return
  const editing = model.version !== undefined
  return update(
    {
      action: editing ? 'edit' : 'create',
      id: model.id,
      version: model.version,
      name: model.name,
      mode: model.mode,
      artifact: model.artifact,
    },
    editing ? 'Model draft saved.' : 'Model draft added.',
  )
}

function toggleDownloads(model: AdminAiModel) {
  const enabled = downloadsDisabled(model)
  return update(
    { action: 'downloads', id: model.id, enabled },
    enabled ? 'Model downloads enabled.' : 'Model downloads disabled.',
  )
}

function publish(model: AdminAiModel) {
  const tier = model.tier ?? publicationTiers.value[model.id]
  if (!tier) return
  return update(
    { action: 'publish', id: model.id, version: model.version, tier },
    'Model release published.',
  )
}
</script>

<template>
  <section aria-labelledby="model-list-heading" class="portal-detail">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <h2 id="model-list-heading" class="text-xl font-semibold">Models</h2>
      <button
        type="button"
        class="portal-button"
        :disabled="busy || !!editor"
        @click="openEditor(undefined, $event)"
      >
        Add model
      </button>
    </header>
    <p v-if="notice" class="portal-notice mt-4" role="status">{{ notice }}</p>
    <p v-if="problem && !editor" class="portal-error mt-4" role="alert">{{ problem }}</p>

    <section
      v-if="editor"
      class="mt-6 border border-casepacket-rule p-4 sm:p-6"
      aria-labelledby="ai-model-form-heading"
    >
      <h3 id="ai-model-form-heading" ref="formTitle" tabindex="-1" class="text-lg font-semibold">
        {{ editor.version === undefined ? 'Add model' : 'Edit model' }}
      </h3>
      <p class="mt-1 text-sm text-casepacket-muted">
        Save the model as a draft, then publish it to make the release available to desktop users.
      </p>
      <form class="mt-4 grid gap-4 sm:grid-cols-2" @submit.prevent="save">
        <div>
          <label class="portal-label" for="ai-model-edit-name">Registry name</label>
          <CasePacketField
            ><input
              id="ai-model-edit-name"
              v-model="editor.name"
              class="portal-input"
              required
              maxlength="80"
          /></CasePacketField>
        </div>
        <div>
          <label class="portal-label" for="ai-model-edit-mode">Mode</label>
          <CasePacketField
            ><input
              id="ai-model-edit-mode"
              v-model="editor.mode"
              class="portal-input"
              required
              maxlength="40"
          /></CasePacketField>
        </div>
        <div v-if="editor.version === undefined" class="sm:col-span-2">
          <label class="portal-label" for="ai-model-edit-id">Registry ID</label>
          <CasePacketField
            ><input
              id="ai-model-edit-id"
              v-model="editor.id"
              class="portal-input"
              required
              maxlength="80"
              pattern="[a-z0-9]+(?:[.\-][a-z0-9]+)*"
              aria-describedby="ai-model-id-help"
          /></CasePacketField>
          <p id="ai-model-id-help" class="mt-1 text-sm text-casepacket-muted">
            Use lowercase letters, numbers, dots or hyphens. The ID is fixed after saving.
          </p>
        </div>
        <div class="sm:col-span-2">
          <label class="portal-label" for="ai-model-edit-url">GGUF artifact URL</label>
          <CasePacketField
            ><input
              id="ai-model-edit-url"
              :value="editor.artifact.url"
              class="portal-input"
              type="url"
              required
              maxlength="500"
              :readonly="fetchingMetadata"
              aria-describedby="ai-model-url-help"
              @input="editArtifactUrl"
          /></CasePacketField>
          <p id="ai-model-url-help" class="mt-1 text-sm text-casepacket-muted">
            Paste a public Hugging Face GGUF link to fill in its metadata.
          </p>
          <div class="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="portal-button-secondary"
              :disabled="busy || fetchingMetadata || !editor.artifact.url.trim()"
              @click="fetchMetadata(editor.artifact.url)"
            >
              {{ fetchingMetadata ? 'Fetching metadata…' : 'Fetch metadata' }}
            </button>
            <p v-if="metadataNotice" class="text-sm text-casepacket-muted" role="status">
              {{ metadataNotice }}
            </p>
          </div>
          <p v-if="metadataProblem" class="portal-error mt-2" role="alert">
            {{ metadataProblem }}
          </p>
        </div>
        <div>
          <label class="portal-label" for="ai-model-edit-revision">Artifact revision</label>
          <CasePacketField
            ><input
              id="ai-model-edit-revision"
              v-model="editor.artifact.revision"
              class="portal-input"
              required
              maxlength="100"
              :readonly="fetchingMetadata"
          /></CasePacketField>
        </div>
        <div>
          <label class="portal-label" for="ai-model-edit-bytes">Download size in bytes</label>
          <CasePacketField
            ><input
              id="ai-model-edit-bytes"
              v-model.number="editor.artifact.bytes"
              class="portal-input"
              type="number"
              min="1"
              step="1"
              required
              :readonly="fetchingMetadata"
          /></CasePacketField>
        </div>
        <div>
          <label class="portal-label" for="ai-model-edit-sha256">SHA-256</label>
          <CasePacketField
            ><input
              id="ai-model-edit-sha256"
              v-model="editor.artifact.sha256"
              class="portal-input"
              required
              maxlength="64"
              pattern="[0-9a-fA-F]{64}"
              :readonly="fetchingMetadata"
          /></CasePacketField>
        </div>
        <div>
          <label class="portal-label" for="ai-model-edit-license">Licence</label>
          <CasePacketField
            ><input
              id="ai-model-edit-license"
              v-model="editor.artifact.license"
              class="portal-input"
              required
              maxlength="80"
              :readonly="fetchingMetadata"
          /></CasePacketField>
        </div>
        <p v-if="problem" class="portal-error sm:col-span-2" role="alert">{{ problem }}</p>
        <div class="flex flex-wrap gap-3 sm:col-span-2">
          <button type="submit" class="portal-button" :disabled="busy || fetchingMetadata">
            {{ editor.version === undefined ? 'Save draft' : 'Save changes' }}
          </button>
          <button
            type="button"
            class="portal-button-secondary"
            :disabled="busy || fetchingMetadata"
            @click="closeEditor()"
          >
            Cancel
          </button>
        </div>
      </form>
    </section>

    <p
      class="mt-6 hidden gap-4 border-b border-casepacket-rule pb-3 text-sm font-semibold text-casepacket-muted lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_13rem]"
      aria-hidden="true"
    >
      <span>Model</span><span>Download size</span><span>Availability</span><span>Actions</span>
    </p>
    <ul class="divide-y divide-casepacket-rule">
      <li v-for="model in models" :key="model.id" class="py-4">
        <div
          class="grid items-start gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_13rem] lg:gap-4"
        >
          <div class="min-w-0">
            <h3 class="font-semibold break-words">{{ model.mode }}</h3>
            <p class="text-sm break-words text-casepacket-muted">{{ model.name }}</p>
          </div>
          <div class="text-sm">
            <p>
              {{ ((model.publishedArtifact?.bytes ?? model.artifact.bytes) / 1e9).toFixed(2) }} GB
            </p>
            <p v-if="model.minimumRamGiB" class="text-casepacket-muted">
              {{ model.minimumRamGiB }} GiB RAM minimum
            </p>
          </div>
          <p class="text-sm font-semibold">{{ modelStatus(model) }}</p>
          <div class="flex flex-wrap items-center gap-3 text-sm lg:justify-between">
            <button
              class="portal-link"
              type="button"
              :disabled="busy || !!editor"
              :aria-label="`Edit ${model.name}`"
              @click="openEditor(model, $event)"
            >
              Edit
            </button>
            <button
              v-if="model.published"
              class="portal-button-secondary"
              type="button"
              :disabled="busy || !!editor"
              :aria-label="`${downloadsDisabled(model) ? 'Enable' : 'Disable'} downloads for ${model.name}`"
              @click="toggleDownloads(model)"
            >
              {{ downloadsDisabled(model) ? 'Enable downloads' : 'Disable downloads' }}
            </button>
          </div>
        </div>
        <details class="mt-2 text-sm">
          <summary>
            {{ model.publishedArtifact ? 'Artifact draft details' : 'Artifact details'
            }}<span class="sr-only"> for {{ model.name }}</span>
          </summary>
          <dl class="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <dt class="font-semibold">Model ID</dt>
              <dd class="break-all">{{ model.artifactId }}</dd>
            </div>
            <div v-if="model.minimumRamGiB === null && model.id !== model.artifactId">
              <dt class="font-semibold">Registry ID</dt>
              <dd class="break-all">{{ model.id }}</dd>
            </div>
            <div>
              <dt class="font-semibold">Licence</dt>
              <dd>{{ model.artifact.license }}</dd>
            </div>
            <div>
              <dt class="font-semibold">Artifact revision</dt>
              <dd class="break-all font-mono">{{ model.artifact.revision }}</dd>
            </div>
            <div>
              <dt class="font-semibold">SHA-256</dt>
              <dd class="break-all font-mono">{{ model.artifact.sha256 }}</dd>
            </div>
            <div v-if="model.hostBudgetGiB">
              <dt class="font-semibold">Starting host budget</dt>
              <dd>{{ model.hostBudgetGiB }} GiB</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="font-semibold">Artifact source</dt>
              <dd class="break-all">
                <a
                  v-if="model.tier && !model.publishedArtifact"
                  :href="model.artifact.url.replace('/resolve/', '/blob/')"
                  class="portal-link"
                  >{{ model.artifact.url }}</a
                >
                <span v-else>{{ model.artifact.url }}</span>
              </dd>
            </div>
            <div v-if="model.publishedArtifact" class="sm:col-span-2">
              <dt class="font-semibold">Approved artifact source</dt>
              <dd class="break-all">
                <a
                  :href="model.publishedArtifact.url.replace('/resolve/', '/blob/')"
                  class="portal-link"
                  >{{ model.publishedArtifact.url }}</a
                >
              </dd>
            </div>
          </dl>
        </details>
        <div v-if="model.hasDraft" class="mt-3 flex flex-wrap items-end gap-3">
          <div v-if="!model.tier">
            <label class="portal-label" :for="`desktop-tier-${model.id}`">Desktop tier</label>
            <CasePacketField>
              <select
                :id="`desktop-tier-${model.id}`"
                v-model="publicationTiers[model.id]"
                class="portal-input"
                :disabled="busy || !!editor"
              >
                <option :value="undefined" disabled>Choose a tier</option>
                <option v-for="(label, tier) in desktopTiers" :key="tier" :value="tier">
                  {{ label }}
                </option>
              </select>
            </CasePacketField>
          </div>
          <button
            class="portal-button-secondary"
            type="button"
            :disabled="busy || !!editor || (!model.tier && !publicationTiers[model.id])"
            :aria-label="`Publish draft for ${model.name}`"
            @click="publish(model)"
          >
            Publish draft
          </button>
        </div>
      </li>
    </ul>
    <p class="mt-3 text-sm text-casepacket-muted">
      Disabling downloads pauses new downloads. People can continue using an installed model.
    </p>
  </section>
</template>
