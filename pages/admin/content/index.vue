<template>
  <div class="admin-page">
    <AdminPageHeader title="Content" description="Pick a public page to edit." />
    <table class="admin-table">
      <thead>
        <tr><th>Page</th><th>What it holds</th></tr>
      </thead>
      <tbody>
        <tr v-for="entry in entries" :key="entry.to">
          <td class="admin-table__main"><NuxtLink :to="entry.to" class="admin-link">{{ entry.label }}</NuxtLink></td>
          <td class="admin-table__wide text-mg-fg-muted">{{ entry.hint }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const entries = [
  { to: '/admin/content/home', label: 'Homepage', hint: 'Hero, section headings, feature blocks' },
  { to: '/admin/content/guide', label: 'Guide', hint: 'Install steps and onboarding copy' },
  { to: '/admin/content/faq', label: 'FAQ', hint: 'Questions and answers, by category' },
  { to: '/admin/content/news', label: 'News', hint: 'Public news articles and their sources' },
  { to: '/admin/content/changelog', label: 'Changelog', hint: 'Public release notes' },
  { to: '/admin/content/pages', label: 'Pages', hint: 'About, Legal notice and Privacy' },
]
</script>
