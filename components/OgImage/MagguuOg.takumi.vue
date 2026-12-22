<script setup lang="ts">
// Preview card for shared links. Same look as the site (assets/css/tokens.css, dark): petrol ground, no glow, the HUD in
// game next to the text. Inline hex on purpose: the card is rendered without the site CSS.
// Text is set in the bundled Inter: the Takumi renderer only knows fonts that nuxt-og-image resolves at build time.
const props = withDefaults(defineProps<{
  title?: string
  description?: string
}>(), {
  title: 'MagguuUI',
  description: 'Native overhaul for EllesmereUI. Designed for 4K. Open /mui and run Apply Magguu profiles.',
})

const long = computed(() => props.title.length > 60)
const titleSize = computed(() => long.value ? '44px' : props.title.length > 34 ? '54px' : '76px')
</script>

<template>
  <div style="width: 100%; height: 100%; display: flex; background: #0c1a1e; color: #f1f4f1; font-family: 'Inter', sans-serif;">
    <div style="display: flex; flex-direction: column; width: 760px; height: 100%; padding: 60px 56px 56px 64px;">
      <div style="display: flex; align-items: center; gap: 16px;">
        <img src="/logo-300.png" width="52" height="52" style="width: 52px; height: 52px; border-radius: 9px;">
        <div style="display: flex; font-size: 32px; font-weight: 700;">MagguuUI</div>
      </div>
      <div :style="{ display: 'flex', marginTop: long ? '44px' : '64px', fontSize: titleSize, fontWeight: 700, lineHeight: 1.12, letterSpacing: '-0.02em' }">
        {{ title }}
      </div>
      <div v-if="description" :style="{ display: 'flex', marginTop: '24px', fontSize: long ? '25px' : '28px', lineHeight: 1.4, color: '#a9bcc0' }">
        {{ description }}
      </div>
      <div style="display: flex; margin-top: auto; font-size: 24px; color: #6fdccb;">ui.magguu.xyz</div>
    </div>
    <img src="/screenshots/hud-1280.jpg" width="440" height="630" style="width: 440px; height: 630px; object-fit: cover; object-position: 50% 50%;">
  </div>
</template>
