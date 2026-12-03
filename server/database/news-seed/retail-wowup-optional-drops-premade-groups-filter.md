---
title: "Retail: Premade Groups Filter Leaves MagguuUI and the WowUp Optional Pack"
slug: retail-wowup-optional-drops-premade-groups-filter
date: 2026-11-19
summary: "Retail only: Premade Groups Filter is no longer part of MagguuUI, because EllesmereUI covers group finder filtering. The Optional pack now has 13 addons."
tags:
  - magguuui
  - retail
  - wowup
  - premade-groups-filter
sources:
  - https://github.com/Derpsen/MagguuUI/commit/ae261f19faba4e3b32a051a2942cebf454e1dcc5
---

On November 19, 2026, MagguuUI removed Premade Groups Filter from its **Retail** setup. EllesmereUI now covers group finder filtering, so MagguuUI no longer ships anything for it.

**This is not a tagged release.** The change is on MagguuUI's main branch. The latest tagged release, v12.1.9 from November 8, 2026, still lists Premade Groups Filter in its notes. The WowUp Optional collection on this site already reflects the change.

## What changed on Retail

- Premade Groups Filter is no longer in the **Retail Optional** WowUp collection. It has **13 addons**: BugGrabber, BugSack, HandyNotes, HandyNotes: MapNotes, Mythic Dungeon Tools (MDT), Raider.IO, Simulationcraft, Talent Tree Tweaks, Whisper Messenger, Waypoint UI, GTFO, Auctionator and Naowh Smart Reminders.
- **Apply Magguu profiles** and **Load profiles** no longer touch Premade Groups Filter.
- MagguuUI no longer ships Premade Groups Filter data or an export row for it.
- Your own Premade Groups Filter settings stay exactly as they are.

## WoW Forever

No change. The Forever packs are separate from Retail, and Premade Groups Filter was already not part of the Forever profiles.

## What this means for your UI / MagguuUI

MagguuUI does not uninstall Premade Groups Filter or change its settings; it just no longer manages it. New installs get the 13-addon pack without it. The Starter pack is unchanged.

## Sources

- [chore(retail): remove Premade Groups Filter (EllesmereUI covers it) (#71)](https://github.com/Derpsen/MagguuUI/commit/ae261f19faba4e3b32a051a2942cebf454e1dcc5) — GitHub commit, 2026-11-19
- [MagguuUI v12.1.9 release](https://github.com/Derpsen/MagguuUI/releases/tag/v12.1.9) — GitHub (latest tagged release)
