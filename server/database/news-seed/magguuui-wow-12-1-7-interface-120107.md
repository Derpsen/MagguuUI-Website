---
title: "Retail: MagguuUI v12.1.10 Loads on WoW 12.1.7 (Interface 120107)"
slug: magguuui-wow-12-1-7-interface-120107
date: 2026-12-02
summary: "MagguuUI v12.1.10 lists Interface 120107, so it loads on WoW 12.1.7 without an out-of-date warning. v12.1.9 did not list it yet."
tags:
  - magguuui
  - retail
  - wow-12-1-7
  - compatibility
sources:
  - https://github.com/Derpsen/MagguuUI/commit/93945cfbb2e8ed5398f489e52abb135e435d0f54
  - https://github.com/Derpsen/MagguuUI/issues/91
---

**Update, December 22, 2026:** The fix is part of MagguuUI v12.1.10, released on December 3, 2026. If you see an out-of-date warning, update MagguuUI.

WoW 12.1.7 (build 71138, Interface 120107) is live on Retail. MagguuUI's automatic interface watch flagged it on December 1, 2026, the fix was ready on December 2, and v12.1.10 delivered it on December 3.

The release before it, v12.1.9 from November 8, 2026, lists Interface numbers up to 120105 (plus 16001 for WoW Forever), not 120107.

## What changed

The number `120107` is now listed in all four addon files: MagguuUI, MagguuUI [Data], MagguuUI [EUI] and MagguuUI [Media].

## What this means for your UI / MagguuUI

- **Retail:** install v12.1.10 or newer. The game can mark v12.1.9 as out of date on 12.1.7, because its files do not list the new Interface number.
- **WoW Forever:** no change. Forever uses Interface 16001, which MagguuUI already lists. It is the same set of addon files, so there is no separate Forever file to update.

## Sources

- [fix(retail): list Interface 120107 (WoW 12.1.7) in all four TOCs](https://github.com/Derpsen/MagguuUI/commit/93945cfbb2e8ed5398f489e52abb135e435d0f54) — GitHub commit, 2026-12-02
- [Interface watch: retail 12.1.7 (Interface 120107) is live](https://github.com/Derpsen/MagguuUI/issues/91) — GitHub issue, opened 2026-12-01
- [MagguuUI v12.1.10 changelog](https://github.com/Derpsen/MagguuUI/blob/v12.1.10/CHANGELOG.md) — released 2026-12-03
