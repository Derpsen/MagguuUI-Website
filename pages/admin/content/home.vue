<template>
  <AdminContentEditor :editor="editor" title="Homepage" description="Hero, section headings and the three feature blocks." name="home" :changes="changes" :history-pages="['home']" history-label="the homepage">
    <template #tabs>
      <AdminTabs v-model="tab" :tabs="[{ id: 'edit', label: 'Edit' }, { id: 'preview', label: 'Preview' }]" label="View" />
    </template>

    <div v-if="tab === 'edit'" class="admin-form admin-form--wide">
      <AdminPanel title="Hero">
        <div class="admin-form-grid">
          <AdminField label="Heading line 1" :hint="`${form.hero.title?.length || 0}/40`" :over="(form.hero.title?.length || 0) > 40"><UInput v-model="form.hero.title" :disabled="editor.saving" placeholder="MagguuUI" /></AdminField>
          <AdminField label="Heading line 2" :hint="`${form.hero.title2?.length || 0}/30`" :over="(form.hero.title2?.length || 0) > 30"><UInput v-model="form.hero.title2" :disabled="editor.saving" placeholder="Full UI setup in one click." /></AdminField>
        </div>
        <AdminField label="Subtitle" group><TipTapEditor v-model="form.hero.description" placeholder="Short description..." min-height="80px" /></AdminField>
        <AdminField label="Eyebrow label"><UInput id="home-hero-eyebrow" v-model="form.hero.eyebrow" :disabled="editor.saving" data-testid="home-hero-eyebrow" :placeholder="HOME_HERO_EXTRA_DEFAULTS.eyebrow" /></AdminField>
        <AdminField v-for="n in 3" :key="n" :label="`Install step ${n}`" group><TipTapEditor v-model="form.hero[`step_${n}`]" placeholder="Step text..." min-height="48px" /></AdminField>
      </AdminPanel>

      <AdminPanel title="Section headings">
        <div class="admin-form-grid">
          <AdminField label="Addons: title"><UInput v-model="form.addons.title" :disabled="editor.saving" placeholder="Supported Addons" /></AdminField>
          <AdminField label="Addons: subtitle"><UInput v-model="form.addons.subtitle" :disabled="editor.saving" placeholder="Every external integration is optional" /></AdminField>
          <AdminField label="Features: title"><UInput v-model="form.features_heading.title" :disabled="editor.saving" placeholder="The module" /></AdminField>
          <AdminField label="Features: subtitle"><UInput v-model="form.features_heading.subtitle" :disabled="editor.saving" placeholder="A complete setup without forced dependencies" /></AdminField>
        </div>
      </AdminPanel>

      <AdminPanel v-for="n in 3" :key="n" :title="`Feature ${n}`">
        <div class="admin-form-grid">
          <AdminField label="Title"><UInput v-model="form.features[`feature_${n}_title`]" :disabled="editor.saving" :placeholder="`Feature ${n}`" /></AdminField>
          <AdminField label="Emoji or letter"><UInput v-model="form.features[`feature_${n}_emoji`]" :disabled="editor.saving" maxlength="2" placeholder="🎯" /></AdminField>
        </div>
        <AdminField label="Description" group><TipTapEditor v-model="form.features[`feature_${n}_text`]" placeholder="Feature description..." min-height="80px" /></AdminField>
      </AdminPanel>
    </div>

    <!-- Text only: the look belongs to the public page. -->
    <div v-else class="admin-preview">
      <h2>{{ form.hero.title || 'MagguuUI' }}<br>{{ form.hero.title2 || 'Full UI setup in one click.' }}</h2>
      <SafeHtml class="prose prose-sm max-w-none dark:prose-invert" :html="form.hero.description || '<em>No subtitle set</em>'" />
      <h3>{{ form.addons.title || 'Supported Addons' }}</h3>
      <p>{{ form.addons.subtitle || 'Every external integration is optional' }}</p>
      <h3>{{ form.features_heading.title || 'The module' }}</h3>
      <p>{{ form.features_heading.subtitle || 'A complete setup without forced external dependencies' }}</p>
      <template v-for="n in 3" :key="n">
        <h4>{{ form.features[`feature_${n}_emoji`] }} {{ form.features[`feature_${n}_title`] || `Feature ${n}` }}</h4>
        <SafeHtml class="prose prose-sm max-w-none dark:prose-invert" :html="form.features[`feature_${n}_text`] || '<em>No description</em>'" />
      </template>
    </div>
  </AdminContentEditor>
</template>

<script setup lang="ts">
import type { DraftItem } from "~/utils/contentDrafts"
import { diffContentForms, type ContentForm } from "~/utils/contentChanges"
import { HOME_HERO_EXTRA_DEFAULTS } from "~/utils/pageCopyDefaults"

definePageMeta({ layout: "admin" })

const { apiFetch } = useApi()
const tab = ref("edit")

const form = reactive({
  hero: {
    title: "MagguuUI",
    title2: "Full UI setup in one click.",
    ...HOME_HERO_EXTRA_DEFAULTS,
    description: "MagguuUI is a native EllesmereUI module for WoW Retail. Designed for 4K. Open /mui and run Apply Magguu profiles.",
  } as Record<string, string>,
  addons: {
    title: "Supported Addons",
    subtitle: "EllesmereUI is required. Everything else is optional.",
  } as Record<string, string>,
  features_heading: {
    title: "The module",
    subtitle: "An EllesmereUI setup with optional raid tools",
  } as Record<string, string>,
  features: {
    feature_1_emoji: "A",
    feature_1_title: "Native Ellesmere setup",
    feature_1_text: "Two sidebar rows: Options (Setup, Skinning, QoL) and Changelog. Gold Apply Magguu profiles, Magguu Settings and Load profiles side by side, required and optional imports, and WowUp copy strings live on Setup.",
    feature_2_emoji: "B",
    feature_2_title: "Current Retail layouts",
    feature_2_text: "Ellesmere profile MagguuUI at scale 0.58 with a fixed tooltip. Class layouts import as Magguu - Class Spec. Optional Magguu profiles for BigWigs, Northern Sky, EXBoss, Whisper Messenger, Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO, BugSack, and Smart Reminders.",
    feature_3_emoji: "C",
    feature_3_title: "Skinning and QoL included",
    feature_3_text: "Names and colors, QoL, Smart Tab, Quick Focus, audio device switcher, Boiling Point, and Targeted Spell Bars. Services stay untouched.",
  } as Record<string, string>,
})

const formDefaults = JSON.parse(JSON.stringify(form)) as typeof form

const sections = ["hero", "addons", "features_heading", "features"] as const
const serialize = () => JSON.stringify(Object.fromEntries(sections.map(section => [section, form[section]])))

function buildItems(): DraftItem[] {
  return sections.flatMap(section =>
    Object.entries(form[section]).map(([key, value]) => ({ page: "home", section, key, value, locale: "en" })))
}

const editor = useContentEditor({
  pages: ["home"],
  serialize,
  buildItems,
  async read(draft) {
    for (const section of sections) Object.assign(form[section], formDefaults[section])
    try {
      const data = await apiFetch<Record<string, Record<string, Record<string, string>>>>("/api/v1/admin/content/home")
      const source = data?.en || data?.de
      for (const section of sections) Object.assign(form[section], source?.[section])
    } catch {
      // Keep defaults.
    }

    // What the live site shows now; a draft only stores the cells that differ from it.
    draft.setPublished(buildItems())
    for (const item of await draft.fetchDrafts()) {
      if (item.page !== "home" || (item.locale || "en") !== "en") continue
      const target = (form as Record<string, Record<string, string>>)[item.section]
      if (target) target[item.key] = item.value
    }
  },
})

const changes = computed(() => editor.original
  ? diffContentForms(JSON.parse(editor.original) as ContentForm, JSON.parse(serialize()) as ContentForm)
  : [])
</script>
