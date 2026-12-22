<!--
  News index: published notes, newest first. Date, title, one sentence, source.
-->

<template>
  <div class="mg-page mg-container">
    <p v-if="isLoggedIn" class="news-edit"><NuxtLink to="/admin/content/news" class="mg-link">Edit news</NuxtLink></p>

    <header class="mg-page__head">
      <h1 class="mg-h1">News</h1>
      <p class="mg-lead">Short notes on World of Warcraft patches, WoW Forever and MagguuUI.</p>
      <p class="mt-2"><a href="/news/feed.xml" class="mg-link">RSS feed</a></p>
    </header>

    <div class="mg-page__body">
      <ul v-if="articles.length" class="news-list">
        <li v-for="article in articles" :key="article.slug">
          <NuxtLink :to="`/news/${article.slug}`" class="news-row">
            <time class="news-row__date" :datetime="toIsoDate(article.publishedAt)">{{ formatNewsDate(article.publishedAt) }}</time>
            <div>
              <h2 class="news-row__title news-title">{{ formatPublicHeading(article.title) }}</h2>
              <p class="news-row__summary">{{ article.summary }}</p>
            </div>
            <span v-if="sourceLabel(article)" class="news-row__source">{{ sourceLabel(article) }}</span>
          </NuxtLink>
        </li>
      </ul>

      <p v-else-if="pending" class="mg-muted" role="status" aria-live="polite">Loading news…</p>
      <p v-else class="mg-muted">No published news yet.</p>

      <NewsAlsoOnThisSite />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { NewsArticleListItem } from '~/utils/news'
import { formatNewsDate, toIsoDate } from '~/utils/newsDates'
import { formatPublicHeading } from '~/utils/formatPublicHeading'
import { publicNewsSource } from '~/utils/news'
import '~/assets/css/news.css'

const { isLoggedIn } = useAuth()

usePublicPageSeo({
  title: 'News',
  description: 'Magguu notes on World of Warcraft patches, Forever, and the addon.',
  path: '/news',
})

useHead({
  link: [
    { rel: 'alternate', type: 'application/rss+xml', title: 'MagguuUI news (RSS)', href: 'https://ui.magguu.xyz/news/feed.xml' },
  ],
})

const { data, pending } = await useFetch<{ data: NewsArticleListItem[] }>('/api/v1/news')
const articles = computed(() => data.value?.data ?? [])

const sourceLabel = (article: NewsArticleListItem) => publicNewsSource(article.sourceUrl, article.sourceName)?.label
</script>
