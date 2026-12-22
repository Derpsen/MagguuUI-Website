<!-- One slash command to type in game, as a copy button. For commands inside a sentence use CopyBadge. -->
<template>
  <button type="button" class="command-copy" :data-copied="copied ? 'true' : undefined" @click="copy">
    <code>{{ command }}</code>
    <span class="command-copy__action">{{ copied ? 'Copied' : 'Copy' }}</span>
    <span class="sr-only" role="status" aria-live="polite">{{ copied ? 'Copied' : '' }}</span>
  </button>
</template>

<script setup lang="ts">
import { copyTextToClipboard } from '~/utils/clipboard'

const props = defineProps<{ command: string }>()
const toast = useToast()
const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  if (await copyTextToClipboard(props.command)) {
    copied.value = true
    clearTimeout(timer)
    timer = setTimeout(() => { copied.value = false }, 1800)
  } else {
    toast.add({ title: 'Copy failed', description: `Type ${props.command} in game chat.`, color: 'error', duration: 2500 })
  }
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.command-copy { display: inline-flex; align-items: stretch; min-height: 3rem; border: 1.5px solid var(--mg-line-strong); border-radius: var(--mg-r-md); background: var(--mg-surface); color: var(--mg-fg); cursor: pointer; }
.command-copy:hover { border-color: var(--mg-fg-subtle); }
.command-copy code { display: flex; align-items: center; min-width: 7rem; padding-inline: 1rem; font-family: var(--font-mono); font-size: 1.125rem; font-weight: 700; }
.command-copy__action { display: flex; align-items: center; justify-content: center; min-width: 5rem; padding-inline: 0.875rem; border-left: 1px solid var(--mg-line-strong); font-size: 1rem; font-weight: 600; color: var(--mg-fg-muted); }
.command-copy[data-copied] .command-copy__action { background: var(--mg-fg); color: var(--mg-bg); }
</style>
