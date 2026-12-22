<!-- Analytics, "Routes": views per route and copied items over a selectable range. -->
<template>
  <section class="space-y-4" data-testid="traffic-tab" aria-label="Views per route">
    <fieldset class="flex flex-wrap items-center gap-4" data-testid="traffic-range">
      <legend class="sr-only">Range</legend>
      <label v-for="r in ranges" :key="r" class="inline-flex items-center gap-2">
        <input v-model.number="range" type="radio" name="traffic-range" :value="r">
        <span>{{ r }} days</span>
      </label>
    </fieldset>
    <p v-if="error" class="admin-note admin-note--warn" role="alert">{{ error }}</p>
    <p v-else-if="!traffic" class="admin-loading">Loading…</p>
    <template v-else>
      <p data-testid="traffic-totals">{{ traffic.from }} to {{ traffic.to }}: {{ traffic.totals.views }} views, {{ traffic.totals.visitors }} daily visitors, {{ traffic.totals.copies }} copies.</p>
      <div class="admin-columns">
        <AdminPanel title="Views per route" data-testid="traffic-routes">
          <ul v-if="traffic.routes.length" class="admin-rows">
            <li v-for="r in traffic.routes" :key="r.path" :data-testid="`traffic-route-${r.path}`">
              <span class="font-mono">{{ r.path }}</span>
              <span>{{ r.views }} <small>views, {{ r.visitors }} visitors</small></span>
            </li>
          </ul>
          <p v-else class="admin-note">No views counted in this range yet.</p>
        </AdminPanel>
        <AdminPanel title="Top copied items" data-testid="traffic-copied">
          <ul v-if="traffic.copied.length" class="admin-rows">
            <li v-for="c in traffic.copied" :key="`${c.type}-${c.id}`"><span>{{ c.name }} <small>{{ c.type }}</small></span><span>{{ c.copies }}</span></li>
          </ul>
          <p v-else class="admin-note">No copies counted in this range yet.</p>
        </AdminPanel>
      </div>
    </template>
    <p class="admin-note" data-testid="traffic-note">
      UTC days, today included. Visitors are daily uniques added up: the visitor hash changes every day, so nobody is followed across days.
      Detail rows are kept 14 days, daily totals longer.
    </p>
  </section>
</template>

<script setup lang="ts">
interface TrafficReport {
  from: string
  to: string
  totals: { views: number, visitors: number, copies: number }
  routes: Array<{ path: string, views: number, visitors: number }>
  copied: Array<{ type: string, id: number, name: string, copies: number }>
}

const { apiFetch } = useApi()
const ranges = [7, 30, 90]
const range = ref(7)
const traffic = ref<TrafficReport | null>(null)
const error = ref('')

async function load() {
  traffic.value = null
  error.value = ''
  try {
    traffic.value = await apiFetch<TrafficReport>(`/api/v1/admin/stats/traffic?days=${range.value}`)
  } catch (e) {
    error.value = errorMessage(e, 'The traffic report could not be loaded.')
  }
}
watch(range, load)
onMounted(load)
defineExpose({ load })
</script>
