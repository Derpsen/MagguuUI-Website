---
title: "MagguuUI 12.1.9 Is Out: New Retail Bars and One Package for Retail and WoW Forever"
slug: magguuui-12-1-9-release
date: 2026-11-08
summary: "MagguuUI v12.1.9 adds DoT Coverage, a Wild Guardian bar and a combined M+ enemy text on Retail, and one MagguuUI download that also covers WoW Forever."
tags:
  - magguuui
  - release
  - retail
  - wow-forever
sources:
  - https://github.com/Derpsen/MagguuUI/releases/tag/v12.1.9
  - https://github.com/Derpsen/MagguuUI/blob/v12.1.9/CHANGELOG.md
---

**Update, December 22, 2026:** v12.1.10 replaced this version on December 3, 2026. The [Changelog](/changelog) lists what is new.

MagguuUI v12.1.9 was published on November 8, 2026. It was the latest MagguuUI release until v12.1.10. Entries below are labeled **Retail**, **WoW Forever**, or **Both**; the Retail and Forever profiles and settings stay fully separate.

## Retail

- **DoT Coverage** for Assassination and Subtlety Rogue: an icon that lights up while your Rupture (Assassination: or Garrote) is on your target. Its number counts the enemy nameplates with your bleed where WoW allows it. Settings are under QoL, and the icon moves in Unlock Mode.
- **Wild Guardian bar** for Guardian Druid: a bar for your guardian spirit, and a full bar in the charge color while a spirit is ready.
- **Boiling Point bar** shows a held proc with its own bar and color. An optional glow marks a proc banked behind a running echo.
- **Combined enemy text for the M+ timer**: a new toggle for the EllesmereUI M+ timer, on by default. Enemy forces read like `78.42% | 188/240 | 52 left`.
- **Updated Magguu profiles** for EllesmereUI, BigWigs, Northern Sky, Whisper Messenger, Waypoint UI, HandyNotes, EXBoss and the HUD layout, plus new Cooldown Manager layouts for Druid, Paladin, Priest and Warrior. Click **Apply Magguu profiles** to get them.
- **Updated Smart Reminders**, a new **Non-player auras** filter for Co-Tank debuffs, and a new `/magguu check` command. It prints one report of your EllesmereUI version, MagguuUI and companion addons, profile status and client. `/magguu check support` gives a short text for support requests without character, realm, guild or account names.
- Fixes include the Boiling Point bar no longer counting down an echo when a proc expires unspent, Co-Tank boss debuffs no longer showing twice, and the Magguu setup page no longer opening by itself in dungeons, raids, Mythic+ or combat.

## WoW Forever

- **One MagguuUI package**: the same download as on Retail, with Magguu profiles for the Forever client.
- **A setup page like Retail**: copy the WowUp collection, **Apply Magguu profiles**, **Load on this character** and single imports. New characters are asked whether to load your Magguu profiles, and the Magguu start page opens on your first login.
- **Updated Magguu profiles** for EllesmereUI, BigWigs, Northern Sky, Whisper Messenger, Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO and BugSack, plus Cooldown Manager layouts for all nine Forever classes. The Forever Optional pack has changed since, see the separate note on HandyNotes.
- Options like Retail: two-tone names on their own Skinning tab, **Include Magguu Settings** and **Apply Magguu Settings**. The Exports page and Magguu Tools also work like Retail.
- Fixes: Patch Notes open again, the new-version reminder dot works again, and **Apply Magguu profiles** no longer stops after its first chat message.

## Both

- **Exports name Retail or WoW Forever at the top**: every Magguu export starts with one line naming the client, version and date. Old exports without that line still import, and an export from the other client is refused.
- **Complete EllesmereUI import**: **Apply Magguu profiles** now brings over every EllesmereUI setting from the Magguu profile, including window positions, chat bubbles and the Window & Tooltip Skins.

## What this means for your UI / MagguuUI

Leave MagguuUI, MagguuUI [Data], MagguuUI [EUI] and MagguuUI [Media] enabled. The latest EllesmereUI must be installed and enabled. If an older MagguuUI still has Data, EUI or Media folders inside the MagguuUI folder, delete those nested copies and keep the sibling addons. Type `/mui` to open MagguuUI.

## Sources

- [MagguuUI v12.1.9 release](https://github.com/Derpsen/MagguuUI/releases/tag/v12.1.9) — GitHub (published 2026-11-08)
- [CHANGELOG.md at tag v12.1.9](https://github.com/Derpsen/MagguuUI/blob/v12.1.9/CHANGELOG.md) — GitHub
