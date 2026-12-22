<!-- Values over time (line) or per hour (bar), drawn in the token colours. -->
<template>
  <div class="h-56 w-full">
    <VChart v-if="data.length" :option="option" autoresize class="h-full w-full" />
    <p v-else class="admin-note">No data yet.</p>
  </div>
</template>

<script setup lang="ts">
import VChart from 'vue-echarts'
import '~/utils/echartsSetup'

const props = withDefaults(defineProps<{ data: Array<{ label: string, value: number }>, type?: 'line' | 'bar' }>(), { type: 'line' })
const tokens = useChartTokens()

const option = computed(() => {
  const { text, fg, line, surface, accent } = tokens.value
  const axisLabel = { color: text, fontSize: 11 }
  return {
    grid: { top: 8, right: 8, bottom: 24, left: 40 },
    xAxis: { type: 'category' as const, data: props.data.map(d => d.label), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { ...axisLabel, hideOverlap: true } },
    yAxis: { type: 'value' as const, minInterval: 1, splitLine: { lineStyle: { color: line } }, axisLabel },
    tooltip: { trigger: 'axis' as const, backgroundColor: surface, borderColor: line, textStyle: { color: fg, fontSize: 12 } },
    series: [props.type === 'bar'
      ? { type: 'bar' as const, data: props.data.map(d => d.value), barWidth: '60%', itemStyle: { color: accent } }
      : { type: 'line' as const, data: props.data.map(d => d.value), symbol: 'none', lineStyle: { color: accent, width: 2 } }],
  }
})
</script>
