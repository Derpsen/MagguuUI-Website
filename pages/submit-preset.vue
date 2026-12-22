<!--
  Submit a preset: community presets (item A). Public input, so the form carries no account,
  no cookie and no personal data. Defences live on the server (server/utils/communityPresets.ts):
  honeypot, signed time token fetched after the page rendered, size limits, rate limits, moderation.
-->
<template>
  <article class="mg-page mg-container" data-testid="submit-preset-page">
    <header class="mg-page__head">
      <h1 class="mg-h1">Submit a preset</h1>
      <p class="mg-lead">
        Share an import string that works well for you. Every submission is reviewed before it appears on
        <NuxtLink to="/strings" class="mg-link">Import Strings</NuxtLink>, where it is marked as community-submitted, not verified or
        endorsed by MagguuUI.
      </p>
    </header>

    <div class="mg-page__body submit">
      <section v-if="done" class="mg-card submit-done" data-testid="submit-done">
        <h2 ref="successHeading" class="mg-h2" tabindex="-1">Preset sent</h2>
        <p role="status" data-testid="submit-success">{{ done }}</p>
        <p class="submit-actions">
          <button type="button" class="mg-btn mg-btn--secondary" data-testid="submit-another" @click="another">Submit another preset</button>
          <NuxtLink to="/strings" class="mg-link">Back to Import Strings</NuxtLink>
        </p>
      </section>

      <form v-else class="submit-form" novalidate aria-label="Preset" data-testid="submit-form" @submit.prevent="submit">
        <div class="submit-field">
          <label for="preset-name">Name</label>
          <p id="preset-name-hint" class="submit-hint">A short title that says what it is for, for example “Tank nameplates, 4K”. No links.</p>
          <p v-if="errors.name" id="preset-name-error" class="submit-error">{{ errors.name }}</p>
          <input id="preset-name" v-model="form.name" class="mg-input" :aria-invalid="errors.name ? true : undefined" :aria-describedby="describe('name', 'preset-name-hint')" data-testid="preset-name" type="text" :minlength="NAME_MIN" :maxlength="NAME_MAX" autocomplete="off" required>
        </div>
        <div class="submit-field">
          <label for="preset-addon">Addon</label>
          <p v-if="errors.addon" id="preset-addon-error" class="submit-error">{{ errors.addon }}</p>
          <select id="preset-addon" v-model="form.addon" class="mg-input" :aria-invalid="errors.addon ? true : undefined" :aria-describedby="describe('addon')" data-testid="preset-addon" required :disabled="!addons.length">
            <option value="" disabled>{{ addons.length ? 'Choose an addon' : tokenFailed ? 'Not available' : 'Loading…' }}</option>
            <option v-for="a in addons" :key="a" :value="a">{{ a }}</option>
          </select>
        </div>
        <div class="submit-field">
          <label for="preset-string">Preset string</label>
          <p id="preset-string-hint" class="submit-hint">Paste it exactly as the addon exports it.<span class="submit-count">{{ form.presetString.length.toLocaleString('en-US') }} of {{ STRING_MAX.toLocaleString('en-US') }} characters</span></p>
          <p v-if="errors.presetString" id="preset-string-error" class="submit-error">{{ errors.presetString }}</p>
          <textarea id="preset-string" v-model="form.presetString" class="mg-input submit-string" :aria-invalid="errors.presetString ? true : undefined" :aria-describedby="describe('presetString', 'preset-string-hint')" data-testid="preset-string" rows="7" :maxlength="STRING_MAX" spellcheck="false" autocomplete="off" required />
        </div>
        <div class="submit-field">
          <label for="preset-version">Tested with version <span class="submit-optional">(optional)</span></label>
          <p id="preset-version-hint" class="submit-hint">The version of the addon above that you used. Letters, digits and . , + _ ( ) / # : - only.</p>
          <p v-if="errors.testedVersion" id="preset-version-error" class="submit-error">{{ errors.testedVersion }}</p>
          <input id="preset-version" v-model="form.testedVersion" class="mg-input" :aria-invalid="errors.testedVersion ? true : undefined" :aria-describedby="describe('testedVersion', 'preset-version-hint')" data-testid="preset-version" type="text" :maxlength="VERSION_MAX" autocomplete="off">
        </div>
        <div class="submit-field">
          <label for="preset-note">Note <span class="submit-optional">(optional)</span></label>
          <p id="preset-note-hint" class="submit-hint">One or two sentences. No links.<span class="submit-count">{{ form.note.length }} of {{ NOTE_MAX }} characters</span></p>
          <p v-if="errors.note" id="preset-note-error" class="submit-error">{{ errors.note }}</p>
          <textarea id="preset-note" v-model="form.note" class="mg-input" :aria-invalid="errors.note ? true : undefined" :aria-describedby="describe('note', 'preset-note-hint')" data-testid="preset-note" rows="2" :maxlength="NOTE_MAX" autocomplete="off" />
        </div>

        <!-- Honeypot: invisible and unreachable for people; bots tend to fill every field. -->
        <div class="submit-trap" aria-hidden="true">
          <label for="preset-website">Website</label>
          <input id="preset-website" v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" data-testid="preset-website">
        </div>

        <div v-if="errorList.length" class="submit-problems" role="alert" data-testid="submit-error">
          <p><strong>Your preset was not sent.</strong></p>
          <ul>
            <li v-for="e in errorList" :key="e.field">{{ e.message }}</li>
          </ul>
        </div>

        <div class="submit-actions">
          <button type="submit" class="mg-btn mg-btn--primary" :disabled="sending || !token" data-testid="submit-button">{{ sending ? 'Sending…' : 'Send for review' }}</button>
          <p v-if="tokenFailed" class="submit-hint" role="alert">
            The form could not be prepared.
            <button type="button" class="mg-link submit-retry" @click="loadToken">Try again</button>
          </p>
        </div>
      </form>

      <section class="submit-data" aria-labelledby="submit-privacy" data-testid="submit-privacy">
        <h2 id="submit-privacy" class="mg-h3">Your data</h2>
        <ul>
          <li>No account, no cookies, and no personal data is requested. Please do not enter any.</li>
          <li>Your IP address and browser details are not stored with a submission.</li>
          <li>Submissions that are not approved are deleted automatically after {{ PENDING_KEEP_DAYS }} days. To have a preset removed, write to <ContactEmail :address="contactEmail" class="mg-link" />.</li>
          <li>Details are in the <NuxtLink to="/privacy" class="mg-link">privacy policy</NuxtLink>.</li>
        </ul>
      </section>
    </div>
  </article>
</template>

<script setup lang="ts">
import { errorMessage } from '~/utils/errors'

// Mirrors the server limits (server/utils/communityPresets.ts); the server enforces them.
const NAME_MIN = 3
const NAME_MAX = 60
const STRING_MIN = 20
const STRING_MAX = 16000
const NOTE_MAX = 200
const VERSION_MAX = 40
const PENDING_KEEP_DAYS = 30

const siteSettings = usePublicSiteSettings()
const contactEmail = computed(() => siteSettings.value.contact_email || 'contact@magguu.xyz')
usePublicPageSeo({
  title: 'Submit a preset',
  description: 'Send in your own addon preset for review. No account, no cookies, no personal data.',
  path: '/submit-preset',
  robots: 'noindex, follow',
})

const form = reactive({ name: '', addon: '', presetString: '', testedVersion: '', note: '', website: '' })
const addons = ref<string[]>([])
const token = ref('')
const tokenFailed = ref(false)
let readyAt = 0
const sending = ref(false)
/** Messages by field; `form` is for problems that belong to no field. */
type Field = 'name' | 'addon' | 'presetString' | 'testedVersion' | 'note' | 'form'
const errors = ref<Partial<Record<Field, string>>>({})
const FIELD_IDS: Record<Exclude<Field, 'form'>, string> = { name: 'preset-name', addon: 'preset-addon', presetString: 'preset-string', testedVersion: 'preset-version', note: 'preset-note' }
const errorList = computed(() => (['name', 'addon', 'presetString', 'testedVersion', 'note', 'form'] as const).flatMap(f => errors.value[f] ? [{ field: f, message: errors.value[f]! }] : []))
const done = ref('')

// The token is requested after the page rendered in the browser: its age is the time-trap.
async function loadToken() {
  token.value = ''
  tokenFailed.value = false
  try {
    const res = await $fetch<{ success: boolean, data: { token: string, minSeconds: number, addons: string[] } }>('/api/v1/community-presets/form-token')
    token.value = res.data.token
    addons.value = res.data.addons
    readyAt = Date.now() + (res.data.minSeconds + 1) * 1000
  } catch {
    tokenFailed.value = true
  }
}
onMounted(loadToken)

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/** Screen readers hear the hint and, once there is one, the error of a field. */
const describe = (field: Exclude<Field, 'form'>, hint?: string) => [errors.value[field] ? `${FIELD_IDS[field]}-error` : '', hint ?? ''].filter(Boolean).join(' ') || undefined

async function showErrors(next: Partial<Record<Field, string>>) {
  errors.value = next
  await nextTick()
  const first = errorList.value[0]
  if (first && first.field !== 'form') document.getElementById(FIELD_IDS[first.field])?.focus()
}

/** The API answers "name: Name must ..., note: Note must ..."; put each message at its field. */
function fieldErrors(message: string): Partial<Record<Field, string>> {
  const out: Partial<Record<Field, string>> = {}
  for (const part of message.split(/, (?=(?:name|addon|presetString|testedVersion|note): )/)) {
    const m = /^(name|addon|presetString|testedVersion|note): (.+)$/s.exec(part)
    if (m) out[m[1] as Field] ??= `${m[2]!.replace(/\.$/, '')}.`
    else out.form = part
  }
  return out
}

const successHeading = ref<HTMLElement | null>(null)

async function submit() {
  if (sending.value || !token.value) return
  const found: Partial<Record<Field, string>> = {}
  if (form.name.trim().length < NAME_MIN) found.name = `The name must be at least ${NAME_MIN} characters.`
  if (!form.addon) found.addon = 'Choose an addon.'
  if (!form.presetString.trim()) found.presetString = 'Paste the preset string.'
  else if (form.presetString.trim().length < STRING_MIN) found.presetString = `The preset string looks too short. It needs at least ${STRING_MIN} characters.`
  await showErrors(found)
  if (errorList.value.length) return
  sending.value = true
  try {
    // A very quick submit simply waits out the minimum form time instead of failing.
    const wait = readyAt - Date.now()
    if (wait > 0) await sleep(wait)
    const res = await $fetch<{ success: boolean, data: { message: string } }>('/api/v1/community-presets', {
      method: 'POST',
      body: { ...form, token: token.value },
    })
    done.value = res.data.message
    Object.assign(form, { name: '', addon: '', presetString: '', testedVersion: '', note: '', website: '' })
    await nextTick()
    successHeading.value?.focus()
    await loadToken()
  } catch (err) {
    await showErrors(fieldErrors(errorMessage(err, 'Could not send the preset. Please try again.')))
    await loadToken()
  } finally {
    sending.value = false
  }
}

async function another() {
  done.value = ''
  await nextTick()
  document.getElementById(FIELD_IDS.name)?.focus()
}
</script>

<style scoped>
.submit { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3rem clamp(2.5rem, 7vw, 7rem); align-items: start; }
@media (min-width: 1024px) { .submit { grid-template-columns: minmax(0, var(--mg-container-narrow)) minmax(0, 24rem); } }
.submit-form { display: grid; gap: 1.75rem; }
.submit-field { display: grid; gap: 0.375rem; min-width: 0; }
.submit-field label { font-weight: 600; line-height: 1.35; }
.submit-optional { font-weight: 400; color: var(--mg-fg-muted); }
.submit-hint { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1.5rem; font-size: var(--mg-fs-small); line-height: 1.45; color: var(--mg-fg-muted); }
.submit-count { font-variant-numeric: tabular-nums; }
.submit-error { font-size: var(--mg-fs-small); font-weight: 600; line-height: 1.45; color: var(--mg-danger); }
.submit .mg-input[aria-invalid='true'] { border-color: var(--mg-danger); }
.submit .mg-input:disabled { opacity: 0.6; }
.submit .submit-string { font-family: var(--font-mono); font-size: 0.875rem; line-height: 1.55; word-break: break-all; }
.submit-problems { padding: 0.875rem 1rem; border: 1.5px solid var(--mg-danger); border-radius: var(--mg-r-md); }
.submit-problems ul { margin-top: 0.25rem; }
.submit-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.5rem; }
.submit-retry { min-height: 2.75rem; cursor: pointer; }
.submit-trap { position: absolute; left: -10000px; top: auto; width: 1px; height: 1px; overflow: hidden; }
.submit-done { display: grid; gap: 1rem; padding: clamp(1.25rem, 3vw, 2rem); }
.submit-done h2:focus { outline: none; }
.submit-data ul { margin-top: 0.75rem; display: grid; gap: 0.75rem; color: var(--mg-fg-muted); }
</style>
