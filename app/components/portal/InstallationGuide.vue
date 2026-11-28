<script setup lang="ts">
import type { DesktopDownloadPlatform } from '~~/lib/desktop-download-platforms'

const props = defineProps<{
  installer: {
    platform: DesktopDownloadPlatform
    extension: string
    notarized: boolean | null
    unsigned: boolean
  }
  supportPath: string
}>()

const isMac = computed(() => props.installer.platform.startsWith('macos-'))
const warningHeading = useId()
const macTerminalCommands = `xattr -dr com.apple.quarantine "/Applications/MatterDraft Studio.app"
open "/Applications/MatterDraft Studio.app"`
</script>

<template>
  <div class="installation-guide-body">
    <template v-if="isMac">
      <section
        v-if="installer.notarized === false"
        class="installation-warning body-6"
        :aria-labelledby="warningHeading"
      >
        <h3 :id="warningHeading" class="title-3">If macOS blocks the app</h3>
        <p>This build is unsigned. <strong>Continue only if you trust this copy.</strong></p>
        <div class="installation-method">
          <h4 class="title-4">Open through System Settings</h4>
          <ol class="installation-steps">
            <li>Try opening MatterDraft Studio from <strong>Applications</strong>.</li>
            <li>Go to <strong>System Settings → Privacy &amp; Security</strong>.</li>
            <li>Select <strong>Open Anyway</strong>, then confirm with <strong>Open</strong>.</li>
          </ol>
        </div>
        <div class="installation-method">
          <h4 class="title-4">Run the app from Terminal</h4>
          <p>
            If macOS says the app is damaged, download a fresh copy first. Run these commands only
            for a trusted copy in Applications.
          </p>
          <p>
            Press <kbd>Command + Space</kbd> to open Spotlight. Type <strong>Terminal</strong> and
            press <kbd>Return</kbd>. Paste the commands below one at a time, pressing
            <kbd>Return</kbd> after each.
          </p>
          <pre><code>{{ macTerminalCommands }}</code></pre>
          <p>
            If the app still won’t open,
            <NuxtLink :to="supportPath" class="portal-link">contact support</NuxtLink>.
          </p>
        </div>
      </section>
    </template>
    <ol v-else-if="installer.platform === 'linux-x64'" class="installation-steps body-6">
      <li><strong>Download the .AppImage file.</strong></li>
      <li><strong>Allow the file to run as a program.</strong></li>
      <li><strong>Open MatterDraft Studio and sign in.</strong></li>
    </ol>
    <ol v-else class="installation-steps body-6">
      <li>
        <strong>Open the downloaded .{{ installer.extension }} file.</strong>
        <section
          v-if="installer.unsigned"
          class="installation-warning body-6"
          :aria-labelledby="warningHeading"
        >
          <h3 :id="warningHeading" class="title-3">If you see “Windows protected your PC”</h3>
          <p><strong>Continue only if you downloaded the installer here and trust it.</strong></p>
          <div class="installation-screenshots">
            <figure>
              <figcaption>Select <strong>More info</strong>.</figcaption>
              <img
                src="/install/windows-smartscreen-more-info.webp"
                width="1296"
                height="1214"
                alt="The initial SmartScreen warning with More info highlighted"
                loading="lazy"
              />
            </figure>
            <figure>
              <figcaption>Select <strong>Run anyway</strong>.</figcaption>
              <img
                src="/install/windows-smartscreen-run-anyway.webp"
                width="1292"
                height="1217"
                alt="The expanded SmartScreen warning with Run anyway highlighted"
                loading="lazy"
              />
            </figure>
          </div>
        </section>
      </li>
      <li><strong>Follow the installation wizard.</strong></li>
      <li>
        <strong>Open MatterDraft Studio from the Start menu.</strong>
        <span>Sign in with the same email address you used here.</span>
      </li>
    </ol>
  </div>
</template>
