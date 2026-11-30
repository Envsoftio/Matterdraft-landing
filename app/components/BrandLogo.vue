<script setup lang="ts">
defineProps<{ dark?: boolean }>()
</script>

<template>
  <span class="brand-logo-wrap" :class="{ 'brand-logo-force-dark': dark }">
    <picture class="brand-logo-light">
      <source srcset="/brand/casepacket-wordmark-light.svg" type="image/svg+xml" />
      <img
        class="brand-logo"
        src="/brand/casepacket-wordmark-light.png"
        alt="CasePacket"
        width="220"
        height="52"
      />
    </picture>
    <picture class="brand-logo-dark">
      <source srcset="/brand/casepacket-wordmark-dark.svg" type="image/svg+xml" />
      <img
        class="brand-logo"
        src="/brand/casepacket-wordmark-dark.png"
        alt="CasePacket"
        width="220"
        height="52"
      />
    </picture>
  </span>
</template>
