import { CURRENT_ADDON_VERSION } from '~/utils/currentAddonVersion'

export const CURRENT_ADDON_CHANGELOG = {
  version: CURRENT_ADDON_VERSION,
  publishedAt: new Date('2026-12-03T00:00:00Z'),
  content: `Ready for WoW 12.1.7 and EllesmereUI 10. MagguuUI lives inside EllesmereUI. Type \`/mui\` to open it. One changelog for both clients: entries marked **Retail** or **WoW Forever** apply only there.

### What's new

- **Retail** - **DoT Coverage** for every DoT class: a count like 3/5 shows how many enemies have your DoT, in combat, dungeons and raids. Pick the tracked debuffs per class and spec on its own page.
- **Retail** - **Aggro Check**: a big AGGRO warning while enemies attack you (not in tank specs), with its own page and a Preview.
- **Retail** - Leveling guide addon settings now come with **Apply Magguu profiles**, on your main, on alts and on a second account.
- **WoW Forever** - Polestar, LayerSwap and OneForAll settings now come with **Apply Magguu profiles**, plus a QoL tab with the same toggles as Retail where Forever supports them.

### Additional features

- Needs **EllesmereUI 9.0.6+** and works with EllesmereUI 10. Download MagguuUI and EllesmereUI from CurseForge, Wago, or WoWInterface.
- **Apply Magguu profiles** brings updated Magguu profiles, a new layout for resource and buff bars and a refreshed HUD layout, and still turns on **Targeted Spell Bars**.
- **Retail** - Cooldown Manager holds 8 icons in the top row, and Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO and BugSack each get their own button under Optional.
- **QoL** keeps Item Level and **Boiling Point**; Item Level now detects healers more reliably.
- **Retail** - Group finder filtering now comes from EllesmereUI, so MagguuUI and the Optional pack no longer set up a separate group finder addon. Your own settings stay as they are.
- **WoW Forever** - Class-colored keybind modifiers, export and import of Polestar, LayerSwap and OneForAll settings, and HandyNotes is no longer part of the Forever pack.

### Bug fixes

- The question to load Magguu profiles on an alt now appears only once per session.
- **Retail** - Two-tone names switch right away again, no game restart needed.
- **WoW Forever** - Unlocked Tools stay unlocked after your next login, and Forever no longer writes settings into your Retail settings.

### Install notes

- Download **MagguuUI** and **EllesmereUI 9.0.6+** from CurseForge, Wago, or WoWInterface, and leave them enabled.
- Open \`/mui\` and run **Apply Magguu profiles**.
- **WowUp starter:** EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky, EXBoss, EXCore. **Optional:** BugGrabber, BugSack, HandyNotes, HandyNotes MapNotes, MDT, Raider.IO, Simulationcraft, Talent Tree Tweaks, Whisper Messenger, Waypoint UI, GTFO, Auctionator, Smart Reminders.
- **WoW Forever WowUp:** Starter EllesmereUI, MagguuUI, BigWigs, BigWigs Forever, LittleWigs. Optional Auctionator, Whisper Messenger, Waypoint UI, Talent Tree Tweaks, GTFO, BugSack, BugGrabber, Polestar Guides, OneForAll - Forever, Layer-Swap. These are the current packs on this site; the copy buttons in v12.1.10 still have the older lists.
- Works on WoW 12.1.7 and still loads on Midnight 12.0.
- UI is available in every WoW client language MagguuUI ships.`,
} as const

export const PREVIOUS_ADDON_CHANGELOGS = [
  {
    version: 'v12.1.9',
    publishedAt: new Date('2026-11-08T00:00:00Z'),
    content: `Ready for WoW 12.1.5 and now also on WoW Forever. MagguuUI lives inside EllesmereUI. Type \`/mui\` to open it. One changelog for both clients: entries marked **Retail** or **WoW Forever** apply only there.

### What's new

- **Retail** - **DoT Coverage** for Assassination and Subtlety Rogue: an icon that lights up while your Rupture is on your target. Moves in Unlock Mode.
- **Retail** - **Wild Guardian bar** for Guardian Druid, and the **Boiling Point** bar now shows a held proc with its own color.
- **Retail** - Combined enemy text for the EllesmereUI M+ timer, on by default.
- **WoW Forever** - One MagguuUI package with its own Magguu profiles and a Setup page like Retail. Forever settings stay fully separate from Retail.

### Additional features

- Needs **EllesmereUI 9.0.6+**. Download MagguuUI and EllesmereUI from CurseForge, Wago, or WoWInterface.
- Every Magguu export names Retail or WoW Forever at the top. An export from the other client is refused.
- **Apply Magguu profiles** now brings over every EllesmereUI setting from the Magguu profile and still turns on **Targeted Spell Bars**.
- **Retail** - Updated Magguu profiles, new Cooldown Manager layouts for Druid, Paladin, Priest and Warrior, and updated Smart Reminders.
- **Retail** - New \`/magguu check\` report and a redesigned Boost tab with one numbered post for all your boost characters.
- **WoW Forever** - Updated Magguu profiles, class cooldown layouts for all nine classes, and two-tone names on their own Skinning tab.

### Bug fixes

- **Retail** - Boiling Point, Co-Tank, tooltip buffs, bag currencies and BigWigs options now follow the Magguu setup correctly.
- **Retail** - **Apply Magguu profiles** keeps your own settings that the Magguu profile does not set.
- **WoW Forever** - Patch Notes and the new-version dot work again, and there is no second install prompt.

### Install notes

- Download **MagguuUI** and **EllesmereUI 9.0.6+** from CurseForge, Wago, or WoWInterface, and leave them enabled.
- Open \`/mui\` and run **Apply Magguu profiles**.
- **WowUp starter:** EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky, EXBoss, EXCore. **Optional:** BugGrabber, BugSack, HandyNotes, HandyNotes MapNotes, MDT, Raider.IO, Simulationcraft, Talent Tree Tweaks, Whisper Messenger, Waypoint UI, GTFO, Auctionator, Smart Reminders.
- **WoW Forever WowUp:** Starter EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky Raid Tools. Optional Auctionator, Whisper Messenger, Waypoint UI, Talent Tree Tweaks, GTFO, BugSack, BugGrabber.
- Works on WoW 12.1.5 and still loads on Midnight 12.0.
- UI is available in every WoW client language MagguuUI ships.`,
  },
  {
    version: 'v12.1.8',
    publishedAt: new Date('2026-10-14T00:00:00Z'),
    content: `Ready for WoW 12.1.5. MagguuUI lives inside EllesmereUI. Type \`/mui\` to open it.

### What's new

- **Changelog** now matches the EllesmereUI Patch Notes: one collapsible card per version, newest open.
- **Ready for WoW 12.1.5.** MagguuUI loads without the out-of-date addons setting.
- Updated Magguu profiles for EllesmereUI, BigWigs, Northern Sky, Whisper Messenger, and the HUD Edit Mode layout. Use the gold **Apply Magguu profiles** button.

### Additional features

- Needs **EllesmereUI 9.0.6+** (live **9.2.9**). Download MagguuUI and EllesmereUI from CurseForge, Wago, or WoWInterface.
- **Apply Magguu profiles** writes the HUD Edit Mode layout **MagguuUI** and turns on **Targeted Spell Bars**.
- **QoL** includes party and raid item level (and 2P/4P) and **Boiling Point**.
- Setup import buttons: BigWigs, Northern Sky, EXBoss, Whisper Messenger, Smart Reminders.

### Bug fixes

- **Northern Sky** import works with the Northern Sky update for WoW 12.1.5.

### Install notes

- Download **MagguuUI** and **EllesmereUI 9.0.6+** from CurseForge, Wago, or WoWInterface, and leave them enabled.
- Open \`/mui\` and run **Apply Magguu profiles**.
- **WowUp starter:** EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky, EXBoss, EXCore. **Optional:** BugGrabber, BugSack, HandyNotes, HandyNotes MapNotes, MDT, Raider.IO, Simulationcraft, Talent Tree Tweaks, Whisper Messenger, Waypoint UI, GTFO, Premade Groups Filter, Auctionator, Smart Reminders.
- Works on WoW 12.1.5 and still loads on Midnight 12.0.
- UI is available in every WoW client language MagguuUI ships.`,
  },
  {
    version: 'v12.1.7',
    publishedAt: new Date('2026-10-10T00:00:00Z'),
    content: `Ready for WoW 12.1. MagguuUI lives inside EllesmereUI. Type \`/mui\` to open it.

  ### What's new

  - Updated Magguu profiles for EllesmereUI, BigWigs, Northern Sky, EXBoss, HandyNotes, GTFO, Smart Reminders, and Whisper Messenger. Use the gold **Apply Magguu profiles** button.
  - Rogue and Warlock class layouts changed. Apply them on that character.
  - **Whisper Messenger** is the whisper addon. Chat history stays on this character.
  - On a new character, Magguu asks before it loads profiles.
  - Setup splits **First install** from **Already installed**. Gold **Apply Magguu profiles** is first install. **Apply Magguu Settings** and **Load on this character** sit under Already installed and do not reinstall profiles.
  - First-install toggle is **Include Magguu Settings** (default on). Afterwards, Magguu Settings is overlay and QoL only.
  - **HandyNotes MapNotes** Magguu settings apply with HandyNotes when you use **Apply Magguu profiles** or **Load profiles**. Still on WowUp Optional.
  - **Raider.IO Talent Builds**: left-click a build to load it. Auto-open once per party or raid instance.
  - Magguu chat size still applies. Magguu does not join, leave, or hide Services — you manage that channel.

  ### Additional features

  - Needs **EllesmereUI 9.0.6+** (live **9.2.9**). Download MagguuUI and EllesmereUI from CurseForge, Wago, or WoWInterface.
  - Gold Setup is **Apply Magguu profiles**. Below it: **Apply Magguu Settings** and **Load profiles**. Scale \`0.58\`. Magguu Settings is overlay/QoL only. Load profiles switches existing Magguu profiles; it does not re-import them.
  - **Apply Magguu profiles** writes the HUD Edit Mode layout **MagguuUI** once.
  - Ellesmere start popup is skipped; MagguuUI Setup opens on that login.
  - **WowUp starter:** EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky, EXBoss, EXCore. **Optional:** BugGrabber, BugSack, HandyNotes, HandyNotes MapNotes, MDT, Raider.IO, Simulationcraft, Talent Tree Tweaks, Whisper Messenger, Waypoint UI, GTFO, Premade Groups Filter, Auctionator, Smart Reminders.
  - **Skinning** is one **NAMES & COLORS** section (two columns): split unit-frame names, split party and raid names, and class-colored keybind modifiers. Magguu Settings turns these on; reset turns them off.
  - **QoL** includes party and raid item level (and 2P/4P) and **Boiling Point**. AuraBuff counts stay centered.
  - **Apply Magguu profiles** turns on **Targeted Spell Bars**.
  - The BigWigs keystone viewer stays closed when a Mythic+ run ends.
  - Setup import buttons: BigWigs, Northern Sky, EXBoss, Whisper Messenger, Smart Reminders.

  ### Install notes

  - Download **MagguuUI** and **EllesmereUI 9.0.6+** from CurseForge, Wago, or WoWInterface, and leave them enabled.
  - Open \`/mui\` and run **Apply Magguu profiles**.
  - BigWigs, LittleWigs, Northern Sky, EXBoss, and EXCore are in the WowUp starter list. MagguuUI still loads without them.
  - Works on WoW 12.1 and still loads on Midnight 12.0.
  - UI is available in every WoW client language MagguuUI ships.`,
  },
  {
    version: 'v12.1.6',
    publishedAt: new Date('2026-09-26T00:00:00Z'),
    content: `Ready for WoW 12.1. Open MagguuUI with \`/mui\`.

### What's new

- Updated Magguu profiles. Use the gold **Apply Magguu profiles** button.
- **Smart Reminders** import includes trash alerts.
- Setup splits **First install** from **Already installed**.
- **HandyNotes MapNotes** settings apply with HandyNotes.
- **Raider.IO Talent Builds**: left-click a build to load it.
- Magguu does not join, leave, or hide Services.`,
  },
  {
    version: 'v12.1.5',
    publishedAt: new Date('2026-09-21T00:00:00Z'),
    content: `Ready for WoW 12.1. Open MagguuUI with \`/mui\`.

### What's new

- Setup splits **First install** from **Already installed**. Gold **Apply Magguu profiles** is the first install.
- **Apply Magguu Settings** and **Load on this character** sit under Already installed and do not reinstall profiles.
- **Include Magguu Settings** starts on. Afterwards Magguu Settings is overlay and QoL only.
- **HandyNotes MapNotes** settings apply with HandyNotes.
- **Raider.IO Talent Builds**: left-click a build to load it.
- Magguu does not join, leave, or hide Services.`,
  },
  {
    version: 'v12.1.4',
    publishedAt: new Date('2026-09-11T00:00:00Z'),
    content: `Ready for WoW 12.1. Open MagguuUI with \`/mui\`.

### What's new

- **Smart Reminders** can be imported from Setup. **Apply Magguu profiles** also imports it.
- HandyNotes, Talent Tree Tweaks, GTFO, BugSack, and Premade Groups Filter apply with **Apply Magguu profiles** and **Load profiles**.
- **HandyNotes MapNotes** settings apply with HandyNotes.
- The BigWigs keystone viewer stays closed when a Mythic+ run ends.`,
  },
  {
    version: 'v12.1.3',
    publishedAt: new Date('2026-09-09T00:00:00Z'),
    content: `Ready for WoW 12.1. Open MagguuUI with \`/mui\`.

### What's new

- Updated Magguu profiles for EllesmereUI, BigWigs, Northern Sky, EXBoss, WIM, and Waypoint UI. Use **Apply Magguu profiles**.
- KeystoneLoot is no longer part of MagguuUI.
- **Auctionator** is on the WowUp optional list.
- **Apply Magguu profiles** turns on **Targeted Spell Bars**.`,
  },
] as const

const PUBLISHED_CHANGELOG_REPLACEMENTS = [
  [' Leave **EXBoss MythicCast OFF**.', ''],
  [' Leave **EXBoss MythicCast off**.', ''],
  [' Leave EXBoss MythicCast OFF.', ''],
  [' Leave EXBoss MythicCast off.', ''],
  [' (via Ellesmere; leave EXBoss MythicCast off)', ''],
  [' (leave EXBoss MythicCast off)', ''],
  ['it does not reimport the bake', 'it does not re-import profiles'],
  [
    'Bundled MagguuUI profiles recaptured from MagguuUI Tools (bake 9.0.8 on Ellesmere live 9.1.6; Northern Sky and EXBoss).',
    'Bundled MagguuUI profiles include Northern Sky and EXBoss.',
  ],
] as const

export function scrubPublishedChangelog(text: string): string {
  let next = text
  for (const [from, to] of PUBLISHED_CHANGELOG_REPLACEMENTS) {
    next = next.split(from).join(to)
  }
  return next
}
