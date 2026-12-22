<!--
  PublicSearch — Ctrl/Cmd+K full-text search over Guide, Changelog, FAQ, News and Strings.
  Loaded lazily (LazyPublicSearch) the first time search opens; the index is
  fetched once from /api/v1/search-index.
-->
<template>
  <UModal v-model:open="open" title="Search" description="Search the guide, changelog, FAQ and import strings." :ui="{ overlay: 'public-search-overlay', content: 'public-shell public-search' }">
    <template #content>
      <UCommandPalette
        v-model:search-term="term"
        :groups="groups"
        :loading="pending"
        placeholder="Search guide, changelog, FAQ, strings…"
        :input="{ 'aria-label': 'Search guide, changelog, FAQ and strings' }"
        size="xl"
        icon="i-heroicons-magnifying-glass"
        :ui="{ root: 'flex-1', content: 'flex-1 min-h-0', itemLabel: 'whitespace-normal', itemDescription: 'whitespace-normal line-clamp-2' }"
        data-testid="public-search"
        @update:model-value="go"
      >
        <template #empty="{ searchTerm }">
          {{ pending ? 'Loading…' : searchTerm ? `Nothing found for “${searchTerm}”.` : 'The search could not be loaded. Close it and try again.' }}
        </template>
      </UCommandPalette>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { searchEntries, type MatchableEntry } from '~/utils/searchMatch'

type SearchEntry = MatchableEntry

const open = defineModel<boolean>('open', { default: false })
const term = ref('')
const entries = ref<SearchEntry[]>([])
const pending = ref(false)
let loaded = false

async function loadIndex() {
  if (loaded) return
  loaded = true
  pending.value = true
  try {
    const res = await $fetch<{ data: SearchEntry[] }>('/api/v1/search-index')
    entries.value = res.data
  } catch {
    loaded = false
  } finally {
    pending.value = false
  }
}

watch(open, (v) => { if (v) void loadIndex() }, { immediate: true })

// Reka's listbox carries no accessible name of its own; name it for screen readers.
function nameListbox() {
  for (const box of document.querySelectorAll('[data-testid="public-search"] [role="listbox"], [role="listbox"][data-testid="public-search"]')) {
    box.setAttribute('aria-label', 'Search results')
  }
}
watch([open, entries, term], () => { void nextTick(() => requestAnimationFrame(nameListbox)) }, { flush: 'post' })
onMounted(() => requestAnimationFrame(nameListbox))

// Matching is done here (utils/searchMatch.ts), so the palette's own filter is
// switched off per group; hits carry a body snippet when only the full text matched.
const groups = computed(() => {
  const hits = searchEntries(entries.value, term.value)
  // With a query the group of the best hit comes first, so Enter opens the best hit.
  const order = term.value.trim() ? [...new Set(hits.map(h => h.entry.group))] : ['Guide', 'Changelog', 'FAQ', 'News', 'Strings']
  return order.map(id => ({
    id,
    label: id,
    ignoreFilter: true,
    items: hits.filter(h => h.entry.group === id).map(h => ({ id: h.entry.id, label: h.entry.label, description: plainSnippet(h.snippet), to: h.entry.to })),
  }))
})

/** Changelog notes are Markdown: show the words, not the markers. */
function plainSnippet(text: string): string | undefined {
  return text.replace(/#{2,6}\s|\*\*|`/g, '').trim() || undefined
}

function go(item: unknown) {
  const to = (item as { to?: string } | null)?.to
  if (!to) return
  open.value = false
  void navigateTo(to)
}
</script>

<style>
/* The dialog is teleported to <body>: it carries .public-shell for the tokens and maps them to the Nuxt UI variables. */
.public-search-overlay { background: rgb(5 12 14 / 0.65); }
.public-search {
  --ui-bg: var(--mg-surface);
  --ui-bg-elevated: var(--mg-surface-3);
  --ui-border: var(--mg-line);
  --ui-text: var(--mg-fg);
  --ui-text-highlighted: var(--mg-fg);
  --ui-text-toned: var(--mg-fg-muted);
  --ui-text-muted: var(--mg-fg-muted);
  --ui-text-dimmed: var(--mg-fg-muted);
  position: fixed;
  top: 5rem;
  max-width: 44rem;
  height: auto;
  max-height: min(42rem, calc(100dvh - 7rem));
  border: 1px solid var(--mg-line-strong);
  border-radius: var(--mg-r-xl);
  background: var(--mg-surface);
  box-shadow: none;
  translate: -50% 0;
}
.public-search input { font-size: 1.125rem; }
/* The caret and the marked row below show where the keyboard is; a ring inside the frame would only be cut off. */
.public-shell.public-search input:focus-visible { outline: none; }
.public-search [data-slot="label"] { padding-top: 0.75rem; font-weight: 600; font-size: var(--mg-fs-small); color: var(--mg-fg-muted); }
.public-search [data-slot="item"] { min-height: 2.75rem; padding: 0.5rem 0.75rem; }
.public-search [data-slot="item"]::before { border-radius: var(--mg-r-md); }
.public-search [data-slot="item"][data-highlighted]::before { background: var(--mg-surface-3); }
.public-search [data-slot="itemLabelBase"] { font-weight: 600; font-kerning: none; }
.public-search [data-slot="itemDescription"] { font-size: var(--mg-fs-small); line-height: 1.45; }
@media (max-width: 639px) {
  .public-search { top: 0.75rem; width: calc(100vw - 1.5rem); max-height: calc(100dvh - 1.5rem); }
}
</style>
