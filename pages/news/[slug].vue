<!--
  News article. Markdown is rendered through SafeHtml (sanitized).
-->

<template>
  <div class="mg-page mg-container">
    <p v-if="isLoggedIn" class="news-edit"><NuxtLink to="/admin/content/news" class="mg-link">Edit news</NuxtLink></p>

    <article v-if="article" class="news-measure">
      <p><NuxtLink to="/news" class="mg-link news-back">All news</NuxtLink></p>
      <h1 class="mg-h1 news-title news-headline">{{ articleTitle }}</h1>
      <p class="news-meta">
        <time :datetime="toIsoDate(article.publishedAt)">{{ formatNewsDate(article.publishedAt) }}</time>, by {{ article.author }}
      </p>
      <p class="mg-lead news-lead mt-6">{{ article.summary }}</p>

      <SafeHtml class="news-body mt-6 block" :html="publicBody" />

      <dl class="news-facts">
        <div v-if="source">
          <dt>Source</dt>
          <dd><a :href="source.href" rel="noopener noreferrer" class="mg-link" data-testid="news-source">{{ source.label }}</a></dd>
        </div>
        <div v-if="article.tags.length">
          <dt>Topics</dt>
          <dd>{{ article.tags.join(', ') }}</dd>
        </div>
      </dl>

      <NewsAlsoOnThisSite />
    </article>
  </div>
</template>

<script setup lang="ts">
import type { NewsArticle } from '~/utils/news'
import { formatNewsDate, toIsoDate } from '~/utils/newsDates'
import { formatPublicHeading } from '~/utils/formatPublicHeading'
import { publicNewsSource, rewriteNewsPrivateLinks } from '~/utils/news'
import '~/assets/css/news.css'

const { isLoggedIn } = useAuth()
const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))

const { data, error } = await useFetch<{ data: NewsArticle }>(() => `/api/v1/news/${slug.value}`)
if (error.value || !data.value?.data) {
  // SSR 404 is a normal response (no fatal log). Client navigation needs fatal
  // so Nuxt shows error.vue instead of leaving the page empty.
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: import.meta.client })
}

const article = computed(() => data.value?.data ?? null)
const articleTitle = computed(() => formatPublicHeading(article.value?.title || ''))
const source = computed(() => publicNewsSource(article.value?.sourceUrl, article.value?.sourceName))
const publicBody = computed(() => rewriteNewsPrivateLinks(article.value?.body || ''))

usePublicPageSeo({
  title: article.value?.title || 'News',
  description: article.value?.summary || 'Magguu notes on World of Warcraft patches, Forever, and the addon.',
  path: `/news/${slug.value}`,
})

useHead({
  script: [
    {
      type: 'application/ld+json',
      innerHTML: () => {
        const current = article.value
        if (!current) return '{}'
        return JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: current.title,
          description: current.summary,
          datePublished: new Date(current.publishedAt * 1000).toISOString(),
          author: { '@type': 'Organization', name: current.author },
          publisher: { '@type': 'Organization', name: 'MagguuUI', url: 'https://ui.magguu.xyz' },
          mainEntityOfPage: `https://ui.magguu.xyz/news/${current.slug}`,
          url: `https://ui.magguu.xyz/news/${current.slug}`,
          keywords: current.tags.join(', '),
        })
      },
    },
  ],
})
</script>
