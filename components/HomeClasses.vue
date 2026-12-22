<!-- Home: pick a class, copy its cooldown layout. The list is slim (view=meta); the string itself loads on copy. -->
<script setup lang="ts">
import { trackCopy } from '~/utils/beacon'
import { copyTextToClipboard } from '~/utils/clipboard'
import { wowClassIcon, wowClassTextStyle } from '~/utils/wowClassIcons'
import { SHARED_LAYOUT_SPEC, layoutSpecChoices, wowSpecIcon } from '~/utils/wowSpecs'

interface LayoutRow { id: number, className: string | null, spec: string | null, updatedAt: string }
const { data } = useFetch<{ data: LayoutRow[] }>('/api/v1/layouts?view=meta')
const toast = useToast()

const classes = computed(() => {
  const byClass = new Map<string, LayoutRow[]>()
  for (const row of data.value?.data ?? []) {
    if (!row.className) continue
    byClass.set(row.className, [...(byClass.get(row.className) ?? []), row])
  }
  return [...byClass].sort(([a], [b]) => a.localeCompare(b)).map(([name, rows]) => ({
    name,
    icon: wowClassIcon(name),
    specs: layoutSpecChoices(name, rows.map(row => row.spec)).map(spec => ({ name: spec, icon: wowSpecIcon(name, spec) })),
    /** One string covers every spec. Classes with a string per spec go to /strings, where the spec can be chosen. */
    shared: rows.find(row => row.spec === SHARED_LAYOUT_SPEC) ?? (rows.length === 1 ? rows[0]! : null),
  }))
})

const selected = ref('')
const current = computed(() => classes.value.find(item => item.name === selected.value) ?? classes.value[0] ?? null)
const updated = computed(() => {
  const value = current.value?.shared?.updatedAt
  return value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''
})

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(selected, () => { copied.value = false })
async function copy() {
  const row = current.value?.shared
  if (!row) return
  let text = ''
  try {
    text = (await $fetch<{ data?: { importString?: string } }>(`/api/v1/layouts/${row.id}`)).data?.importString ?? ''
  } catch { /* reported below */ }
  if (!text || !(await copyTextToClipboard(text))) {
    toast.add({ title: 'Could not copy. Open Import Strings and copy it there.', color: 'error' })
    return
  }
  copied.value = true
  trackCopy('layout', row.id)
  clearTimeout(timer)
  timer = setTimeout(() => { copied.value = false }, 2000)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section v-if="current" aria-labelledby="home-classes" class="mg-container classes" data-testid="home-classes">
    <h2 id="home-classes" class="mg-h2">Cooldown layouts by class</h2>
    <p class="mt-2 mg-muted">Included in Apply Magguu profiles. Copy one here if you only want the cooldowns.</p>
    <ul class="classes__list">
      <li v-for="item in classes" :key="item.name">
        <button type="button" :aria-pressed="item.name === current.name" @click="selected = item.name">
          <img v-if="item.icon" :src="item.icon" alt="" width="48" height="48" loading="lazy" decoding="async">
          <span :class="{ 'mg-class': item.name === current.name }" :style="wowClassTextStyle(item.name)">{{ item.name }}</span>
        </button>
      </li>
    </ul>
    <div class="classes__result">
      <div>
        <h3 class="mg-h3">{{ current.name }}</h3>
        <ul class="classes__specs" :aria-label="`${current.name} specs in this layout`">
          <li v-for="spec in current.specs" :key="spec.name">
            <img v-if="spec.icon" :src="spec.icon" alt="" width="24" height="24" loading="lazy" decoding="async">{{ spec.name }}
          </li>
        </ul>
      </div>
      <p v-if="updated" class="mg-small mg-muted">Updated {{ updated }}</p>
      <button v-if="current.shared" type="button" class="mg-btn mg-btn--secondary" :class="{ 'is-copied': copied }" :aria-label="copied ? undefined : `Copy layout: ${current.name}`" @click="copy">
        {{ copied ? 'Copied' : 'Copy layout' }}
      </button>
      <NuxtLink v-else :to="`/strings?tab=layouts&class=${encodeURIComponent(current.name)}`" class="mg-btn mg-btn--secondary">Choose a spec</NuxtLink>
      <span class="sr-only" role="status">{{ copied ? `${current.name} layout copied` : '' }}</span>
    </div>
  </section>
</template>

<style scoped>
.classes { padding-top: clamp(3rem, 5vw, 4.75rem); }
.classes__list { display: grid; grid-template-columns: repeat(auto-fit, minmax(4.75rem, 1fr)); gap: 0.75rem 0.25rem; margin-top: 1.75rem; }
.classes__list button { display: grid; width: 100%; height: 100%; justify-items: center; align-content: start; gap: 0.6rem; padding: 0.35rem 0; font-size: 1rem; line-height: 1.2; text-align: center; color: var(--mg-fg-muted); cursor: pointer; }
.classes__list button:hover { color: var(--mg-fg); }
.classes__list img { width: 3rem; height: 3rem; border-radius: var(--mg-r-md); }
.classes__list button[aria-pressed='true'] { font-weight: 600; }
.classes__list button[aria-pressed='true'] img { box-shadow: 0 0 0 2px var(--mg-bg), 0 0 0 4px var(--mg-accent); }
.classes__result { display: grid; gap: 0.875rem 2.5rem; align-items: center; margin-top: 1.5rem; padding-top: 1.25rem; border-top: 1px solid var(--mg-line); }
.classes__specs { display: flex; flex-wrap: wrap; gap: 0.375rem 1.25rem; margin-top: 0.375rem; color: var(--mg-fg-muted); }
.classes__specs li { display: flex; align-items: center; gap: 0.5rem; }
.classes__specs img { border-radius: var(--mg-r-sm); }
@media (min-width: 768px) { .classes__result { grid-template-columns: minmax(0, 1fr) auto auto; } }
@media (min-width: 1200px) { .classes__list { grid-template-columns: repeat(13, minmax(0, 1fr)); } }
</style>
