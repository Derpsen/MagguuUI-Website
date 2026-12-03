---
title: "Retail: MagguuUI Now Lists WoW 12.1.7 (Interface 120107), Not Yet in a Release"
slug: magguuui-wow-12-1-7-interface-120107
date: 2026-12-02
summary: "MagguuUI's main branch lists Interface 120107 for WoW 12.1.7. The latest release, v12.1.9, does not, so the game may mark it out of date."
tags:
  - magguuui
  - retail
  - wow-12-1-7
  - compatibility
sources:
  - https://github.com/Derpsen/MagguuUI/commit/93945cfbb2e8ed5398f489e52abb135e435d0f54
  - https://github.com/Derpsen/MagguuUI/issues/91
---

WoW 12.1.7 (build 71138, Interface 120107) is live on Retail. MagguuUI's automatic interface watch flagged it on December 1, 2026, and the fix landed on MagguuUI's main branch on December 2, 2026.

**This is not a tagged release.** The latest MagguuUI release is still v12.1.9 from November 8, 2026. Its addon files list Interface numbers up to 120105 (plus 16001 for WoW Forever), not 120107.

## What changed

The number `120107` is now listed in all four addon files: MagguuUI, MagguuUI [Data], MagguuUI [EUI] and MagguuUI [Media]. The commit also updates the matching check in MagguuUI's tests and docs.

## What this means for your UI / MagguuUI

- **Retail:** the game can mark an addon as out of date when its files do not list the current Interface number. If that happens with v12.1.9 on 12.1.7, tick **Load out of date AddOns** on the character-select addon list until a release with the new number is out.
- **WoW Forever:** no change. Forever uses Interface 16001, which MagguuUI already lists. It is the same set of addon files, so there is no separate Forever file to update.

## Sources

- [fix(retail): list Interface 120107 (WoW 12.1.7) in all four TOCs](https://github.com/Derpsen/MagguuUI/commit/93945cfbb2e8ed5398f489e52abb135e435d0f54) — GitHub commit, 2026-12-02
- [Interface watch: retail 12.1.7 (Interface 120107) is live](https://github.com/Derpsen/MagguuUI/issues/91) — GitHub issue, opened 2026-12-01
- [MagguuUI v12.1.9 release](https://github.com/Derpsen/MagguuUI/releases/tag/v12.1.9) — GitHub (latest tagged release)
