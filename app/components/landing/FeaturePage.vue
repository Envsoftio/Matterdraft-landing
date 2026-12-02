<script setup lang="ts">
import featureCopy from '~~/content/feature-copy.json'
import features from '~~/content/features.json'

const route = useRoute()
const page = features.find(({ path }) => path === route.path.replace(/\/?$/, '/'))
if (!page) throw createError({ statusCode: 404, statusMessage: 'Page not found' })

const copy = featureCopy[page.path as keyof typeof featureCopy]
const related = features.filter(({ path }) => copy.related.includes(path))
useSiteSeo(page, { marketing: true })
</script>

<template>
  <div class="casepacket-landing">
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="casepacket-header">
      <div class="frame header-inner">
        <NuxtLink to="/" aria-label="CasePacket home"><BrandLogo /></NuxtLink>
        <ThemeToggle />
      </div>
    </header>
    <main id="main" class="frame px-4 pb-16 text-casepacket-muted">
      <nav class="pt-8 text-sm" aria-label="Breadcrumb">
        <ol class="flex flex-wrap items-center gap-x-2">
          <li><NuxtLink to="/" class="underline">Home</NuxtLink></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{{ page.breadcrumbName }}</li>
        </ol>
      </nav>
      <article>
        <header class="max-w-3xl py-10 sm:py-16">
          <h1
            class="text-4xl font-bold tracking-tight text-balance text-casepacket-heading sm:text-6xl"
          >
            {{ copy.heading }}
          </h1>
          <p class="mt-5 max-w-2xl text-lg leading-relaxed text-pretty">{{ copy.intro }}</p>
          <div class="mt-6 flex flex-wrap items-center gap-4">
            <a href="/#early-access" class="action primary">Early access</a>
            <a :href="'/#' + copy.exampleAnchor" class="underline underline-offset-4">
              {{ copy.exampleLabel }}
            </a>
          </div>
        </header>

        <section aria-labelledby="feature-workflow" class="border-y border-casepacket-rule py-10">
          <h2 id="feature-workflow" class="text-3xl font-semibold text-casepacket-heading">
            How it works
          </h2>
          <div class="mt-6 grid gap-4 md:grid-cols-3">
            <section
              v-for="[heading, body] in copy.sections"
              :key="heading"
              class="rounded-xl border border-casepacket-rule bg-casepacket-surface p-5"
            >
              <h3 class="text-xl font-semibold text-balance text-casepacket-heading">
                {{ heading }}
              </h3>
              <p class="mt-3 leading-relaxed text-pretty">{{ body }}</p>
            </section>
          </div>
        </section>

        <section aria-labelledby="feature-faq" class="max-w-3xl py-10">
          <h2 id="feature-faq" class="text-3xl font-semibold text-casepacket-heading">
            Frequently asked questions
          </h2>
          <details
            v-for="[question, answer] in copy.faq"
            :key="question"
            class="border-b border-casepacket-rule py-4"
          >
            <summary class="cursor-pointer font-semibold text-casepacket-heading">
              {{ question }}
            </summary>
            <p class="mt-3 leading-relaxed text-pretty">{{ answer }}</p>
          </details>
        </section>

        <nav aria-labelledby="related-features" class="mb-8">
          <h2 id="related-features" class="text-xl font-semibold text-casepacket-heading">
            Related features
          </h2>
          <ul class="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            <li v-for="feature in related" :key="feature.path">
              <NuxtLink :to="feature.path" no-prefetch class="underline underline-offset-4">{{
                feature.breadcrumbName
              }}</NuxtLink>
            </li>
          </ul>
        </nav>
        <a href="/#early-access" class="action primary">Early access</a>
      </article>
    </main>
    <LandingFooter />
  </div>
</template>
