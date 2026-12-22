import { EUI_MIN_VERSION, EUI_TESTED_FOREVER, EUI_TESTED_RETAIL, WOW_INTERFACE_RETAIL, WOW_PATCH_RETAIL } from '../../utils/addonRequirements'

// A changed default reaches an existing database only through an exact marker in bootContentMarkers.ts.
export const DEFAULT_HOME_CONTENT = [
  { page: 'home', section: 'hero', key: 'title', value: 'MagguuUI', type: 'text', sortOrder: 0, locale: 'en' },
  { page: 'home', section: 'hero', key: 'title2', value: 'One click, and your screen looks like this.', type: 'text', sortOrder: 1, locale: 'en' },
  { page: 'home', section: 'hero', key: 'subtitle', value: 'A native overhaul for EllesmereUI.', type: 'text', sortOrder: 2, locale: 'en' },
  { page: 'home', section: 'hero', key: 'description', value: 'MagguuUI sets up EllesmereUI and the addons around it: frames, cooldowns, action bars and boss timers. Built for WoW Retail at 4K.', type: 'html', sortOrder: 3, locale: 'en' },
  { page: 'home', section: 'hero', key: 'badge', value: `Ready for WoW ${WOW_PATCH_RETAIL}`, type: 'text', sortOrder: 4, locale: 'en' },

  { page: 'home', section: 'features', key: 'feature_1_title', value: 'Native Ellesmere setup', type: 'text', sortOrder: 0, locale: 'en' },
  { page: 'home', section: 'features', key: 'feature_1_text', value: '<ul><li><strong>Options</strong> — Setup, Skinning, QoL</li><li><strong>Apply Magguu profiles</strong> — profile, settings, and installed companions</li><li><strong>Magguu Settings</strong> — overlay and QoL only</li><li><strong>Load on this character</strong> — activate the profiles on an alt</li><li>Open with <code>/mui</code>. Tools with <code>/mui tools</code></li></ul>', type: 'html', sortOrder: 1, locale: 'en' },
  { page: 'home', section: 'features', key: 'feature_1_icon', value: 'i-heroicons-cursor-arrow-rays', type: 'text', sortOrder: 2, locale: 'en' },

  { page: 'home', section: 'features', key: 'feature_2_title', value: 'Current Retail layouts', type: 'text', sortOrder: 3, locale: 'en' },
  { page: 'home', section: 'features', key: 'feature_2_text', value: '<ul><li>Ellesmere profile <strong>MagguuUI</strong>, scale <strong>0.58</strong></li><li>Class layouts as <strong>Magguu - Class Spec</strong></li><li>BigWigs, Northern Sky, EXBoss, Whisper Messenger, Waypoint UI</li><li>HandyNotes, Talent Tree Tweaks, GTFO, BugSack, Smart Reminders</li></ul>', type: 'html', sortOrder: 4, locale: 'en' },
  { page: 'home', section: 'features', key: 'feature_2_icon', value: 'i-heroicons-squares-2x2', type: 'text', sortOrder: 5, locale: 'en' },

  { page: 'home', section: 'features', key: 'feature_3_title', value: 'Skinning and QoL included', type: 'text', sortOrder: 6, locale: 'en' },
  { page: 'home', section: 'features', key: 'feature_3_text', value: '<ul><li><strong>Names &amp; colors</strong> — two-tone unit, party, and raid names (default + class color); class-colored keybind modifiers</li><li><strong>QoL</strong> — Death Release, Co-Tank, Stealth/Stance, Spell Alerts, party and raid item level (2P/4P)</li><li><strong>Smart Tab</strong>, <strong>Quick Focus</strong>, audio device switcher, <strong>Boiling Point</strong>, <strong>Targeted Spell Bars</strong></li><li>Services stay untouched</li></ul>', type: 'html', sortOrder: 7, locale: 'en' },
  { page: 'home', section: 'features', key: 'feature_3_icon', value: 'i-heroicons-sparkles', type: 'text', sortOrder: 8, locale: 'en' },

  { page: 'home', section: 'features_heading', key: 'title', value: 'What is in it', type: 'text', sortOrder: 0, locale: 'en' },
  { page: 'home', section: 'features_heading', key: 'subtitle', value: 'Everything lives inside the EllesmereUI options. There is no separate installer.', type: 'text', sortOrder: 1, locale: 'en' },

  { page: 'home', section: 'addons', key: 'title', value: 'Only EllesmereUI is required', type: 'text', sortOrder: 0, locale: 'en' },
  { page: 'home', section: 'addons', key: 'subtitle', value: 'Everything else is up to you. Copy a pack into WowUp to install the whole list at once.', type: 'text', sortOrder: 1, locale: 'en' },

  { page: 'home', section: 'hero', key: 'title', value: 'MagguuUI', type: 'text', sortOrder: 0, locale: 'de' },
  { page: 'home', section: 'hero', key: 'title2', value: 'Komplettes UI-Setup mit einem Klick.', type: 'text', sortOrder: 1, locale: 'de' },
  { page: 'home', section: 'hero', key: 'subtitle', value: 'Ein natives Overhaul für EllesmereUI.', type: 'text', sortOrder: 2, locale: 'de' },
  { page: 'home', section: 'hero', key: 'description', value: 'Natives <strong>EllesmereUI</strong>-Modul für WoW Retail. Für 4K ausgelegt. EllesmereUI und MagguuUI bei CurseForge, Wago oder WoWInterface laden, <code>/mui</code> öffnen und <strong>Magguu-Profile übernehmen</strong>.', type: 'html', sortOrder: 3, locale: 'de' },
  { page: 'home', section: 'hero', key: 'badge', value: `Bereit für WoW ${WOW_PATCH_RETAIL}`, type: 'text', sortOrder: 4, locale: 'de' },

  { page: 'home', section: 'features', key: 'feature_1_title', value: 'Natives Ellesmere-Setup', type: 'text', sortOrder: 0, locale: 'de' },
  { page: 'home', section: 'features', key: 'feature_1_text', value: '<ul><li><strong>Optionen</strong> — Setup, Skinning, QoL</li><li><strong>Magguu-Profile übernehmen</strong> — Profil, Settings und installierte Begleiter</li><li><strong>Magguu Settings</strong> — nur Overlay und QoL</li><li><strong>Profile laden</strong> — auf diesem Charakter aktivieren</li><li>Öffnen mit <code>/mui</code>. Tools mit <code>/mui tools</code></li></ul>', type: 'html', sortOrder: 1, locale: 'de' },
  { page: 'home', section: 'features', key: 'feature_1_icon', value: 'i-heroicons-cursor-arrow-rays', type: 'text', sortOrder: 2, locale: 'de' },

  { page: 'home', section: 'features', key: 'feature_2_title', value: 'Aktuelle Retail-Layouts', type: 'text', sortOrder: 3, locale: 'de' },
  { page: 'home', section: 'features', key: 'feature_2_text', value: '<ul><li>Ellesmere-Profil <strong>MagguuUI</strong>, Scale <strong>0.58</strong></li><li>Klassen-Layouts als <strong>Magguu - Class Spec</strong></li><li>BigWigs, Northern Sky, EXBoss, Whisper Messenger, Waypoint UI</li><li>HandyNotes, Talent Tree Tweaks, GTFO, BugSack, Smart Reminders</li></ul>', type: 'html', sortOrder: 4, locale: 'de' },
  { page: 'home', section: 'features', key: 'feature_2_icon', value: 'i-heroicons-squares-2x2', type: 'text', sortOrder: 5, locale: 'de' },

  { page: 'home', section: 'features', key: 'feature_3_title', value: 'Skinning und QoL inklusive', type: 'text', sortOrder: 6, locale: 'de' },
  { page: 'home', section: 'features', key: 'feature_3_text', value: '<ul><li><strong>Namen &amp; Farben</strong> — zweifarbige Unit-, Party- und Raid-Namen (Standard + Klassenfarbe); klassenfarbige Keybind-Modifier</li><li><strong>QoL</strong> — Death Release, Co-Tank, Stealth/Stance, Spell Alerts, Itemlevel in Party und Raid (2P/4P)</li><li><strong>Smart Tab</strong>, <strong>Quick Focus</strong>, Audio-Umschalter, <strong>Boiling Point</strong>, <strong>Targeted Spell Bars</strong></li><li>Services bleiben unangetastet</li></ul>', type: 'html', sortOrder: 7, locale: 'de' },
  { page: 'home', section: 'features', key: 'feature_3_icon', value: 'i-heroicons-sparkles', type: 'text', sortOrder: 8, locale: 'de' },

  { page: 'home', section: 'features_heading', key: 'title', value: 'Das Modul', type: 'text', sortOrder: 0, locale: 'de' },
  { page: 'home', section: 'features_heading', key: 'subtitle', value: 'Ein EllesmereUI-Setup mit optionalen Raid-Tools', type: 'text', sortOrder: 1, locale: 'de' },

  { page: 'home', section: 'addons', key: 'title', value: 'Unterstützte Addons', type: 'text', sortOrder: 0, locale: 'de' },
  { page: 'home', section: 'addons', key: 'subtitle', value: 'EllesmereUI ist erforderlich. Alles andere ist optional.', type: 'text', sortOrder: 1, locale: 'de' },
] as const

export const DEFAULT_GUIDE_CONTENT = [
  { page: 'guide', section: 'intro', key: 'title', value: 'Installation Guide', locale: 'en', type: 'text', sortOrder: 0 },
  { page: 'guide', section: 'intro', key: 'text', value: 'Download the latest EllesmereUI and MagguuUI from CurseForge, Wago, or WoWInterface. Open /mui and run Apply Magguu profiles. Everything except EllesmereUI is optional.', locale: 'en', type: 'text', sortOrder: 1 },

  { page: 'guide', section: 'steps', key: 'step_1_title', value: '1. Install EllesmereUI', locale: 'en', type: 'text', sortOrder: 10 },
  { page: 'guide', section: 'steps', key: 'step_1', value: 'Install the latest **EllesmereUI** from CurseForge, Wago, or WoWInterface. Keep it enabled and up to date. MagguuUI will not load without it. MagguuUI Setup opens on that login instead of the Ellesmere start popup.', locale: 'en', type: 'markdown', sortOrder: 11 },

  { page: 'guide', section: 'steps', key: 'step_2_title', value: '2. Install MagguuUI', locale: 'en', type: 'text', sortOrder: 20 },
  { page: 'guide', section: 'steps', key: 'step_2', value: 'Download **MagguuUI** from CurseForge, Wago, or WoWInterface. Leave it enabled next to EllesmereUI.', locale: 'en', type: 'markdown', sortOrder: 21 },

  { page: 'guide', section: 'steps', key: 'step_3_title', value: '3. Add optional raid tools', locale: 'en', type: 'text', sortOrder: 30 },
  { page: 'guide', section: 'steps', key: 'step_3', value: 'Optional only — MagguuUI skips missing addons.\n\n- **WowUp starter:** EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky, EXBoss, EXCore\n- **WowUp optional:** BugGrabber, BugSack, HandyNotes, HandyNotes MapNotes, MDT, Raider.IO, Simulationcraft, Talent Tree Tweaks, Whisper Messenger, Waypoint UI, GTFO, Auctionator, Smart Reminders\n\nCopy the packs from Magguu Setup, or from Import Strings, then paste in WowUp.', locale: 'en', type: 'markdown', sortOrder: 31 },

  { page: 'guide', section: 'steps', key: 'step_4_title', value: '4. Open Setup and Apply Magguu profiles', locale: 'en', type: 'text', sortOrder: 40 },
  { page: 'guide', section: 'steps', key: 'step_4', value: 'Open MagguuUI with `/mui` (or EllesmereUI → MagguuUI → Options → Setup).\n\n- **Apply Magguu profiles** (gold) — fresh install: Magguu Ellesmere profile at scale `0.58`, Magguu Settings, companions if present, class layouts, HUD layout MagguuUI once\n- **Apply Magguu Settings** — overlay/QoL only (does not re-import profiles)\n- **Load on this character** — activate Magguu profiles on this character\n- Setup import buttons (each while that addon is installed): BigWigs, Northern Sky, EXBoss, Smart Reminders, Whisper Messenger, Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO, BugSack. LittleWigs uses the BigWigs settings\n\nWait until out of combat. Alts can load the same profiles on login.', locale: 'en', type: 'markdown', sortOrder: 41 },

  { page: 'guide', section: 'steps', key: 'step_5_title', value: '5. Skinning and QoL', locale: 'en', type: 'text', sortOrder: 50 },
  { page: 'guide', section: 'steps', key: 'step_5', value: 'In **MagguuUI → Options**:\n\n- **Skinning** — NAMES & COLORS: two-tone unit-frame / party-raid names (default + class color), class-colored keybinds\n- **QoL** — Death Release, Co-Tank, stealth/stance, spell alerts, party/raid item level, Smart Tab, Quick Focus, audio switcher, Boiling Point, Targeted Spell Bars\n- **Aggro Check** (Retail) — a big warning while enemies attack you. It has its own page and is off until you turn it on\n- **DoT Coverage** (Retail) — counts how many enemies have your DoTs. It has its own page and is on by default', locale: 'en', type: 'markdown', sortOrder: 51 },

  { page: 'guide', section: 'steps', key: 'step_6_title', value: '6. Commands and tools', locale: 'en', type: 'text', sortOrder: 60 },
  { page: 'guide', section: 'steps', key: 'step_6', value: '**Commands:** `/mui` · `/mui setup` · `/mui qol` · `/mui tools` (or five clicks on the EllesmereUI banner at the top of the options).\n\nAfter a Cooldown Viewer import, confirm the Ellesmere reload when prompted.', locale: 'en', type: 'markdown', sortOrder: 61 },
] as const

export const DEFAULT_FAQS = [
  {
    category: 'general',
    question: 'What is MagguuUI?',
    answer: `MagguuUI is a **native overhaul and curated profile companion for EllesmereUI** on World of Warcraft Retail and [WoW Forever](/forever). Both use the same download, and their profiles stay separate.

It has no standalone installer and no options window of its own. Everything lives in EllesmereUI under **MagguuUI → Options**, and that Setup tab is what opens on your first login.

Download EllesmereUI and MagguuUI from CurseForge, Wago, or WoWInterface, open \`/mui\`, and run **Apply Magguu profiles**.`,
    sortOrder: 0,
  },
  {
    category: 'general',
    question: 'Is MagguuUI free?',
    answer: `**Yes, MagguuUI is free.**

You can download it from:
- [CurseForge](https://www.curseforge.com/wow/addons/magguuui)
- [Wago Addons](https://addons.wago.io/addons/5NR84pK3)
- [WoWInterface](https://www.wowinterface.com/downloads/info27061)

There is no paid tier, no premium content, and no ads.`,
    sortOrder: 1,
  },
  {
    category: 'general',
    question: 'Which addons do I actually need?',
    answer: `You need two things:

- **EllesmereUI**, the latest version — required host UI
- **MagguuUI**, from CurseForge, Wago, or WoWInterface. Leave it enabled.

**BigWigs**, **LittleWigs**, and **Northern Sky Raid Tools** are optional. MagguuUI configures them when they are installed and skips them otherwise. On Retail, optional Magguu profiles also include EXBoss, Whisper Messenger, Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO, BugSack, and Smart Reminders.`,
    sortOrder: 2,
  },
  {
    category: 'general',
    question: 'Will MagguuUI overwrite my existing profiles?',
    answer: `No. MagguuUI creates its own Ellesmere profile named **"MagguuUI"** and class layouts named **"Magguu - Class Spec"**, so your personal profiles stay untouched.

If a MagguuUI profile from a previous install is found, the import will ask before overwriting it.`,
    sortOrder: 3,
  },
  {
    category: 'general',
    question: 'Which WoW version does MagguuUI support?',
    answer: `MagguuUI targets **WoW Retail 12.1**. The newest build in its TOC is Interface ${WOW_INTERFACE_RETAIL} (WoW ${WOW_PATCH_RETAIL}), and it still loads on Midnight 12.0. The same download also covers [WoW Forever](/forever).

Install the **latest EllesmereUI** and keep it up to date. The Retail profiles are currently tested with EllesmereUI ${EUI_TESTED_RETAIL}, the Forever profiles with EllesmereUI ${EUI_TESTED_FOREVER}. The technical minimum is EllesmereUI ${EUI_MIN_VERSION}. Other Classic clients are not supported.`,
    sortOrder: 4,
  },

  {
    category: 'installation',
    question: 'How do I set up MagguuUI from scratch?',
    answer: `Four steps:

1. Install the latest **EllesmereUI** and leave it enabled
2. Install **MagguuUI** from CurseForge, Wago, or WoWInterface and leave it enabled
3. Optionally install the WowUp starter and optional packs (Retail and Forever lists differ), or install those addons yourself. MagguuUI skips anything that is not installed
4. Log in, type \`/mui\`, and run **Apply Magguu profiles** on Setup. Use **Magguu Settings** (overlay/QoL only) and **Load on this character** (activate only) side by side, and copy WowUp packs from the same tab

Ellesmere's start popup is skipped. MagguuUI Setup opens so you can run Apply Magguu profiles.

MagguuUI skips any optional addon that is not installed.`,
    sortOrder: 0,
  },
  {
    category: 'installation',
    question: 'How do I open MagguuUI?',
    answer: `Any of these:

- Type \`/mui\` or \`/mui setup\` in chat
- Open EllesmereUI and choose **MagguuUI → Options**
- \`/mui qol\` jumps to the QoL tab
- \`/mui tools\` opens hidden Tools

There is no minimap button and no separate Magguu installer window.`,
    sortOrder: 1,
  },
  {
    category: 'installation',
    question: 'Do I have to repeat everything on my alts?',
    answer: `Ellesmere profiles are account-wide, so the MagguuUI profile is already there after the first Apply Magguu profiles.

On a new character MagguuUI asks whether to **load those profiles** onto the alt. You can also press **Load on this character** on Setup.

**Load on this character** activates existing MagguuUI profiles onto this character. It does not re-import Magguu profiles. Class layouts are installed per character. Spec changes use layouts named \`Magguu - Class Spec\`.`,
    sortOrder: 2,
  },
  {
    category: 'installation',
    question: 'Can I use MagguuUI without EllesmereUI?',
    answer: `**No.** MagguuUI lives inside EllesmereUI.

It will not load unless EllesmereUI is installed **and enabled**.`,
    sortOrder: 3,
  },

  {
    category: 'addons',
    question: 'What does Apply Magguu profiles configure?',
    answer: `In order:

- **EllesmereUI** profile \`MagguuUI\` at UI scale **0.58**
- **BigWigs** profile and boss options, if BigWigs is present (MagguuUI accepts the BigWigs MagguuUI popup for you)
- **Northern Sky Raid Tools** and **EXBoss** (MagguuUI appearance and MagguuUI role configs; re-import replaces MagguuUI configs), if those addons are present
- **Whisper Messenger**, **Waypoint UI**, **HandyNotes**, **Talent Tree Tweaks**, **GTFO**, **BugSack**, and **Smart Reminders**, if those addons are present
- **Cooldown Viewer** class layouts, then a reload confirm popup

Per-addon MagguuUI imports live on **Setup**. Gold **Apply Magguu profiles**, then **Magguu Settings** (overlay/QoL only) and **Load on this character** (activate only) side by side, plus WowUp copy popups.`,
    sortOrder: 0,
  },
  {
    category: 'addons',
    question: 'How do class layouts work?',
    answer: `MagguuUI ships **Cooldown Viewer layouts** for every class.

Import applies them as \`Magguu - Class Spec\` and activates the current specialization. MagguuUI then asks you to reload so the layouts stick.

Tools can copy a layout for you to paste.`,
    sortOrder: 1,
  },
  {
    category: 'addons',
    question: 'What happened to ElvUI, Plater, and MagguuUI_Data?',
    answer: `This Ellesmere build **does not ship those integrations**.

- There is no ElvUI profile, \`[mui:*]\` tags, or ElvUI keybind module
- There is no Plater / Platynator / Details / MRT installer
- Install MagguuUI from CurseForge, Wago, or WoWInterface and leave the addon enabled.`,
    sortOrder: 2,
  },
  {
    category: 'addons',
    question: 'What is the difference between Apply Magguu profiles and individual profiles?',
    answer: `**Apply Magguu profiles** — Magguu Ellesmere profile at scale 0.58 plus Magguu Settings, then BigWigs / Northern Sky / EXBoss / Whisper Messenger / Waypoint UI / HandyNotes / Talent Tree Tweaks / GTFO / BugSack / Smart Reminders if present, then class layouts.

**Individual profiles** — import only the piece you want from **Setup**. Required: EllesmereUI and class layouts. Optional Setup buttons, each while that addon is installed: BigWigs, Northern Sky, EXBoss, Smart Reminders, Whisper Messenger, Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO, BugSack. LittleWigs uses the BigWigs settings.

**Magguu Settings** applies MagguuUI overlay/QoL only (fonts, class colors, Giant options panel, Skinning NAMES & COLORS toggles, MagguuUI chat size, MagguuUI extras, fixed tooltip). It does **not** re-import Magguu profiles. **Magguu Settings** and **Load on this character** sit side by side below Apply Magguu profiles. Scale \`0.58\` comes with Apply Magguu profiles / Magguu Settings; Magguu Settings does not re-import Ellesmere — there is no Set-scale-only button. **Load on this character** activates MagguuUI profiles and does not re-import them (class layouts still install per character).

Import buttons: green means the Magguu profile is loaded on this character, orange means installed but not loaded here, red means missing. WowUp copy buttons turn green when every addon in that pack is installed.

On a new character MagguuUI asks whether to load those profiles onto the alt.`,
    sortOrder: 3,
  },
  {
    category: 'addons',
    question: 'Are the WowUp strings still required?',
    answer: `No. Install EllesmereUI and MagguuUI from CurseForge, Wago, or WoWInterface.

Copy the packs from Magguu **Setup** (\`/mui\`) and paste them in [WowUp](https://wowup.io/). The Strings page is a backup of the same strings. MagguuUI shows a copy popup; it does not install addons itself.

On **Retail**:

- **Starter pack** — EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky, EXBoss, and EXCore
- **Optional pack** — BugGrabber, BugSack, HandyNotes, HandyNotes MapNotes, MDT, Raider.IO, Simulationcraft, Talent Tree Tweaks, Whisper Messenger, Waypoint UI, GTFO, Auctionator, and Smart Reminders

**WoW Forever** has its own packs. Copy them from [Forever packs](/forever/strings).

WowUp copy buttons turn green when every addon in that pack is installed. They are recommendations, not requirements.`,
    sortOrder: 4,
  },
  {
    category: 'addons',
    question: 'Why are my action bar keybinds tinted in my class color?',
    answer: `That's **Skinning → class-colored keybind modifiers**. MagguuUI recolors the modifier letters on Ellesmere action bars in your class color.

It only affects the modifier hint text, not the icons. Turn it off on the Skinning tab.`,
    sortOrder: 5,
  },
  {
    category: 'addons',
    question: 'Where are export tools and Discord boost?',
    answer: `They live on hidden **Tools**.

Open them with \`/mui tools\` or \`/mui export\`. Click the EllesmereUI banner at the top of the options five times to unlock the sidebar row permanently. That unlock is saved on your account.`,
    sortOrder: 6,
  },
  {
    category: 'addons',
    question: 'What QoL options are included?',
    answer: `On the **QoL** tab:

- Death-release protection
- Co-tank frame and debuffs
- Stealth and stance reminders
- Spell-alert opacity
- Per-spec proc-overlay hiding
- Party and raid item level (and 2P/4P)
- Smart Tab (chat channel cycling)
- Quick Focus (modifier-click to focus)
- Audio device switcher on the Ellesmere speaker icon
- Boiling Point (Blood Death Knight echo bar)
- Targeted Spell Bars

On **Retail**, two more features have their own page next to QoL:

- **Aggro Check** — a big AGGRO warning while enemies attack you, not in tank specs. It is off until you turn it on, and by default it only warns in Mythic+
- **DoT Coverage** — counts how many enemies have your DoT, for every DoT class. It is on by default, and you pick the tracked debuffs per class and spec

Settings are stored in the MagguuUI Ellesmere profile. **Magguu Settings** also turns on MagguuUI extras such as quick loot, skip cinematics, hide talking head, and auto repair — overlay/QoL only, no Ellesmere reimport. MagguuUI_EUI keeps Boiling Point; TopBar, Hearth-Picker, and MagguuUI FPS/MS are not shipped. Tooltips stay at the MagguuUI exported position and do not follow the mouse.`,
    sortOrder: 7,
  },
  {
    category: 'addons',
    question: 'Do I copy addon folders by hand?',
    answer: `No. Install MagguuUI from CurseForge, Wago, or WoWInterface and leave it enabled. Then open \`/mui\` and run **Apply Magguu profiles**.`,
    sortOrder: 8,
  },
  {
    category: 'addons',
    question: 'What slash commands exist?',
    answer: `- \`/mui\` / \`/magguu\` — Setup
- \`/mui setup\` — Setup
- \`/mui qol\` — QoL
- \`/mui profile\` — Setup
- \`/mui tools\` / \`/mui export\` — Tools (\`/mui werkzeuge\` works too)

Older installer commands are gone.`,
    sortOrder: 9,
  },
  {
    category: 'addons',
    question: 'How do two-tone names work?',
    answer: `**Skinning → NAMES & COLORS** (two columns) shows player names in two tones: first half white (default), second half class or reaction color.

- **Two-tone unit-frame names**
- **Two-tone party and raid names**
- **Class-colored keybind modifiers**

Protected or hidden names stay single-color white. Magguu Settings turns these on (AuraBuff counts centered). Reset turns them off. Turn the toggles off on the Skinning tab if you prefer a single color.`,
    sortOrder: 10,
  },
  {
    category: 'addons',
    question: 'Why is the UI scale 0.58?',
    answer: `That's MagguuUI's current Ellesmere profile. **Apply Magguu profiles** and **Magguu Settings** apply \`0.58\` after Ellesmere commits the import. There is no Set-scale-only button.

You can still change scale later in EllesmereUI; MagguuUI will not keep rewriting it unless you run Apply Magguu profiles again.`,
    sortOrder: 11,
  },

  {
    category: 'troubleshooting',
    question: "Apply Magguu profiles didn't do anything",
    answer: `Check these:

1. **EllesmereUI is installed, enabled and up to date.** Use the latest version; ${EUI_MIN_VERSION} is the minimum
2. **MagguuUI is installed and enabled**
3. **You are out of combat**
4. **Ellesmere import popups** — confirm those. MagguuUI accepts the BigWigs MagguuUI popup for you

Re-open Setup with \`/mui\` and run **Apply Magguu profiles** again.`,
    sortOrder: 0,
  },
  {
    category: 'troubleshooting',
    question: 'MagguuUI does not appear in EllesmereUI',
    answer: `MagguuUI registers through Ellesmere's module API and will not load without it.

Update EllesmereUI to the latest version (${EUI_MIN_VERSION} is the minimum), confirm that EllesmereUI and MagguuUI are enabled, then \`/reload\`. Open with \`/mui\` rather than looking for a minimap button.`,
    sortOrder: 1,
  },
  {
    category: 'troubleshooting',
    question: 'How do I reset MagguuUI and start fresh?',
    answer: `Re-run **Apply Magguu profiles** from \`/mui\` → Setup.

Companion settings live in the Ellesmere MagguuUI profile. The Tools row stays unlocked on the account after five clicks on the EllesmereUI banner.`,
    sortOrder: 2,
  },
  {
    category: 'troubleshooting',
    question: 'Where can I report a bug or ask for help?',
    answer: `Best places:

- **CurseForge / Wago / WoWInterface** comments
- **GitHub** link in the footer
- **Email** link in the footer

When reporting a bug, include:
- Your WoW version
- Your EllesmereUI version
- Your MagguuUI version

This makes fixes much faster.`,
    sortOrder: 3,
  },
] as const

export const DEFAULT_SITE_CONTENT = [
  ...DEFAULT_HOME_CONTENT,
  ...DEFAULT_GUIDE_CONTENT,
] as const
