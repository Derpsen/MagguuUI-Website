<!--
  Home hero: the real interface, whole, right in the first view. A bar with five parts moves the camera to one of them.
  Server HTML and no-JS: headline, download links and the whole picture (pure CSS). The bar only works after hydration.
-->
<script setup lang="ts">
import { screenshotSrcset, screenshotVariant } from '~/utils/screenshots'

/** The picture's own pixels; every rect below is measured in them. Re-measure when public/screenshots/hud.jpg is replaced. */
const IMAGE = { width: 2000, height: 1125 }
const SRC = '/screenshots/hud.jpg'

interface StagePart { id: string, name: string, text: string, rect: readonly [x: number, y: number, w: number, h: number] }
const PARTS: readonly StagePart[] = [
  { id: 'nameplates', name: 'Nameplates', rect: [612, 205, 786, 190], text: 'Health and percent on every plate, and arrows on the one you are targeting.' },
  { id: 'frames', name: 'Unit frames', rect: [500, 736, 900, 98], text: 'Your health on the left, your target on the right, just under your character.' },
  { id: 'cooldowns', name: 'Cooldowns', rect: [838, 740, 326, 100], text: 'Resource, cooldowns and procs in one block at the centre. This part comes from the layout for your class.' },
  { id: 'bars', name: 'Action bars', rect: [612, 1038, 776, 82], text: 'Four bars along the bottom edge, with the keybind on every button.' },
  { id: 'map', name: 'Buffs and map', rect: [1332, 0, 668, 226], text: 'Buffs run along the top edge and end at the minimap.' },
]
/** Air around the marked part, in picture pixels. */
const PAD = 8

const active = ref(-1)
const part = computed(() => PARTS[active.value] ?? null)
/** These two are marked in the upper part of the view, so their caption goes to the bottom of the picture. */
const captionEnd = computed(() => part.value?.id === 'nameplates' || part.value?.id === 'map')
const stage = ref<HTMLElement | null>(null)
const view = ref<HTMLElement | null>(null)
const camera = ref<HTMLElement | null>(null)
const tools = ref<HTMLElement | null>(null)
const cameraStyle = ref<Record<string, string>>({})
const ready = ref(false)
/** The 2000w file is only fetched once somebody looks closer. */
const closeUp = ref(false)
const sizes = computed(() => closeUp.value ? `${IMAGE.width}px` : '(min-width: 861px) 1400px, 238vw')

const spotStyle = computed(() => {
  if (!part.value) return {}
  const [x, y, w, h] = part.value.rect
  const pct = (value: number, of: number) => `${(value / of) * 100}%`
  return { left: pct(x - PAD, IMAGE.width), top: pct(y - PAD, IMAGE.height), width: pct(w + PAD * 2, IMAGE.width), height: pct(h + PAD * 2, IMAGE.height) }
})

/** Transform that brings the active part into view. The resting position is plain CSS, so "none" always goes back to it. */
function aim() {
  const box = view.value
  const cam = camera.value
  if (!part.value || !box || !cam) { cameraStyle.value = {}; return }
  const wide = window.innerWidth > 860
  const vw = box.clientWidth
  const vh = box.clientHeight
  const [x, y, w, h] = part.value.rect
  const cover = Math.max(vw / IMAGE.width, vh / IMAGE.height)
  const scale = Math.max(cover, Math.min((vw * (wide ? 0.6 : 0.94)) / w, (vh * 0.62) / h, wide ? vw / 860 : vw / 330))
  const clamp = (value: number, min: number) => Math.min(0, Math.max(min, value))
  const left = clamp(vw * (wide ? 0.64 : 0.5) - (x + w / 2) * scale, vw - IMAGE.width * scale)
  const top = clamp(vh * 0.5 - (y + h / 2) * scale, vh - IMAGE.height * scale)
  const rest = cam.offsetWidth / IMAGE.width
  cameraStyle.value = { transform: `translate(${left - cam.offsetLeft}px, ${top - cam.offsetTop}px) scale(${scale / rest})` }
}

function show(index: number) {
  active.value = active.value === index ? -1 : index
  if (active.value >= 0) closeUp.value = true
  aim()
}

/** Back to the whole screen; focus returns to the button of the part that was open. */
function reset() {
  const index = active.value
  if (index < 0) return
  show(index)
  tools.value?.querySelectorAll<HTMLElement>('button')[index]?.focus()
}

const hovering = ref(false)
function onKey(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (!hovering.value && !stage.value?.contains(document.activeElement)) return
  if ((event.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable]')) return
  const index = Number(event.key) - 1
  if (PARTS[index]) show(index)
  else if (event.key === 'Escape') reset()
}

let observer: ResizeObserver | undefined
onMounted(() => {
  ready.value = true
  window.addEventListener('keydown', onKey)
  if (view.value) {
    observer = new ResizeObserver(() => aim())
    observer.observe(view.value)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  observer?.disconnect()
})
</script>

<template>
  <section ref="stage" aria-label="Hero" class="stage" :class="{ 'is-close': part, 'is-caption-end': captionEnd }" @pointerenter="hovering = true" @pointerleave="hovering = false">
    <div class="stage__copy"><slot /></div>
    <div ref="view" class="stage__view">
      <div ref="camera" class="stage__camera" :style="cameraStyle">
        <picture>
          <source type="image/avif" :srcset="screenshotSrcset(SRC, 'avif')" :sizes="sizes">
          <source type="image/webp" :srcset="screenshotSrcset(SRC, 'webp')" :sizes="sizes">
          <img
            :src="screenshotVariant(SRC, 1280, 'jpg')"
            :srcset="screenshotSrcset(SRC, 'jpg')"
            :sizes="sizes"
            :width="IMAGE.width"
            :height="IMAGE.height"
            alt="A dungeon fight with MagguuUI: nameplates over the enemies, player, cooldowns and target below the character, action bars along the bottom edge."
            fetchpriority="high"
            decoding="async"
          >
        </picture>
        <span class="stage__spot" :style="spotStyle" aria-hidden="true" />
      </div>
    </div>
    <div class="stage__caption" aria-live="polite">
      <template v-if="part">
        <h2 class="mg-h3">{{ part.name }}</h2>
        <p>{{ part.text }}</p>
        <button type="button" class="mg-link" @click="reset">Show the whole screen</button>
      </template>
    </div>
    <div ref="tools" class="stage__bar" role="group" aria-label="Look closer at one part">
      <button
        v-for="(item, index) in PARTS"
        :key="item.id"
        type="button"
        :aria-pressed="active === index"
        :aria-keyshortcuts="String(index + 1)"
        :disabled="!ready"
        :data-part="item.id"
        @click="show(index)"
      >
        <span class="stage__slot">
          <img :src="`/hud-parts/${item.id}.webp`" alt="" width="56" height="56">
          <span class="stage__key" aria-hidden="true">{{ index + 1 }}</span>
        </span>
        {{ item.name }}
      </button>
    </div>
  </section>
</template>

<style scoped>
/* The stage is dark in both themes, like the game. */
.stage {
  --mg-fg: #f1f4f1;
  --mg-fg-muted: #c3d1d3;
  --mg-accent-text: #6fdccb;
  --mg-focus: #6fdccb;
  --stage: #0a1417;
  --bar: 6.25rem;
  position: relative;
  background: var(--stage);
  color: var(--mg-fg);
}
.stage__view { position: relative; overflow: hidden; container-type: size; height: calc(100svh - var(--mg-header-h) - var(--bar)); min-height: 26rem; max-height: 62rem; }
/* Resting position: the whole screen, flush right. --gap is the free strip on the left where the headline stands. */
.stage__camera { position: absolute; top: 0; right: 0; height: 100%; aspect-ratio: 2000 / 1125; transform-origin: 0 0; }
.stage__camera img { display: block; width: 100%; height: 100%; }
.stage__view::before,
.stage__view::after { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; --gap: max(0px, 100cqw - 100cqh * 2000 / 1125); }
.stage__view::before { background: linear-gradient(90deg, var(--stage) var(--gap), rgb(10 20 23 / 0.72) calc(var(--gap) + 13%), transparent calc(var(--gap) + 27%)); }
.stage__view::after {
  background: linear-gradient(90deg, rgb(10 20 23 / 0.9) calc(var(--gap) + 8%), rgb(10 20 23 / 0.74) calc(var(--gap) + 27%), transparent calc(var(--gap) + 47%));
  -webkit-mask-image: linear-gradient(#000 57%, transparent 72%);
  mask-image: linear-gradient(#000 57%, transparent 72%);
}
.stage__spot { position: absolute; visibility: hidden; box-shadow: 0 0 0 200vmax rgb(4 12 15 / 0.62); }
.is-close .stage__spot { visibility: visible; }
.is-close .stage__view::before,
.is-close .stage__view::after { content: none; }

.stage__copy,
.stage__caption { position: absolute; z-index: 2; top: clamp(1.5rem, 5vh, 3.75rem); left: max(var(--mg-gutter), calc((100% - var(--mg-container)) / 2 + var(--mg-gutter))); }
.stage__copy { width: min(39rem, 46%); }
.is-close .stage__copy { visibility: hidden; }
.stage__caption { padding: 1.25rem 1.5rem 1rem; border-radius: var(--mg-r-md); background: #0c1a1e; }
.stage__caption:empty,
.stage:not(.is-close) .stage__caption { display: none; }
.stage__caption p { margin-top: 0.375rem; line-height: 1.5; color: var(--mg-fg-muted); }
.stage__caption button { margin-top: 0.5rem; min-height: 2.75rem; cursor: pointer; }

.stage__bar { display: flex; align-items: center; justify-content: center; gap: clamp(0.5rem, 1.6vw, 1.75rem); height: var(--bar); padding-inline: var(--mg-gutter); }
.stage__bar button { display: flex; align-items: center; gap: 0.8rem; color: var(--mg-fg-muted); line-height: 1.15; text-align: left; cursor: pointer; }
.stage__bar button:is(:hover, [aria-pressed='true']) { color: var(--mg-fg); }
.stage__slot { position: relative; flex: none; width: 3.5rem; height: 3.5rem; outline: 1px solid #000; box-shadow: 0 0 0 2px #35525a; }
.stage__slot img { display: block; width: 100%; height: 100%; }
.stage__bar button:hover .stage__slot { box-shadow: 0 0 0 2px #7ba0a8; }
.stage__bar button[aria-pressed='true'] .stage__slot { box-shadow: 0 0 0 3px #efb04a; }
/* Keybind in the corner, as on an action button in game. */
.stage__key { position: absolute; top: 1px; right: 4px; font-size: 0.9375rem; font-weight: 700; line-height: 1.2; color: #fff; text-shadow: 0 0 3px #000, 0 1px 2px #000, 0 0 1px #000; }

@media (prefers-reduced-motion: no-preference) {
  .stage__camera { transition: transform 900ms cubic-bezier(0.3, 0.05, 0.15, 1); }
}

@media (max-width: 1100px) and (min-width: 861px) {
  .stage__bar button { font-size: 0.9375rem; gap: 0.6rem; }
}
/* From tablet up: a short window grows the picture so the headline stays above the bar.
   The caption always lies over the picture, never in a row of its own: the bar must not move when a part opens. */
@media (min-width: 861px) {
  .stage { display: grid; grid-template-columns: minmax(0, 1fr); }
  .stage__view,
  .stage__copy { grid-area: 1 / 1; }
  .stage__copy { position: relative; align-self: start; margin-bottom: 5rem; }
  /* height: auto makes the size container 0px tall, so --gap becomes the full width and ::before paints over the picture. */
  .stage__view {
    height: clamp(max(33rem, min(42vw, 58rem)), 100svh - var(--mg-header-h) - var(--bar), min(76vw, 62rem));
    min-height: 0;
    max-height: none;
  }
  .stage__caption { --edge: clamp(0.75rem, 3vh, 2.25rem); top: var(--edge); width: 20rem; }
  .is-caption-end .stage__caption { top: auto; bottom: calc(var(--bar) + var(--edge)); }
}
/* Little or no free strip on the left: headline and version line stand on the picture and need a stronger veil. */
@media (min-width: 861px) and (max-width: 1279px) {
  .stage__caption { width: 17rem; }
  .stage__view::before { background: linear-gradient(90deg, var(--stage) 6%, rgb(10 20 23 / 0.88) 40%, transparent 62%); }
}
/* Phone and tablet: copy, picture, bar and caption stack. */
@media (max-width: 860px) {
  .stage { display: grid; grid-template-columns: minmax(0, 1fr); }
  .stage__copy, .stage__caption { position: static; width: auto; padding-inline: var(--mg-gutter); }
  .stage__copy { padding-block: 1.75rem 1.5rem; }
  .is-close .stage__copy { visibility: visible; }
  .stage__view { height: 92vw; min-height: 0; max-height: 62svh; }
  .stage__view::before, .stage__view::after { content: none; }
  .stage__camera { top: auto; right: auto; bottom: 0; left: -69cqw; width: 238cqw; height: auto; }
  .stage__caption { order: 4; min-height: 11rem; padding-block: 0 1.25rem; background: none; }
  .stage__bar { order: 3; align-items: start; justify-content: space-between; gap: 0.25rem; height: auto; padding-block: 1rem 1.25rem; }
  .stage__bar button { flex: 1 1 0; min-width: 0; flex-direction: column; gap: 0.5rem; font-size: 0.875rem; text-align: center; }
}
</style>
