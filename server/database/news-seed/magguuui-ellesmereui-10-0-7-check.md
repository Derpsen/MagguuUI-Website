---
title: "MagguuUI Checked Against EllesmereUI 10.0.7 on Retail and Forever, Not Yet in a Release"
slug: magguuui-ellesmereui-10-0-7-check
date: 2026-12-03
summary: "MagguuUI main passes its EllesmereUI 10.0.7 check with no new settings and 0 failed values. Forever change tracking stays on 9.9.6. Not in a release yet."
tags:
  - magguuui
  - retail
  - wow-forever
  - ellesmereui
sources:
  - https://github.com/Derpsen/MagguuUI/commit/43936d6
  - https://github.com/Derpsen/MagguuUI/commit/7fcfdd2
  - https://github.com/Derpsen/MagguuUI/commit/3eb2a41
---

EllesmereUI 10 is a major release, and MagguuUI's main branch has been checked against EllesmereUI 10.0.4, 10.0.6 and 10.0.7. The newest check, EllesmereUI **10.0.7**, was recorded on December 3, 2026.

**This is not a tagged release.** The latest MagguuUI release is still v12.1.9 from November 8, 2026, and the checks below describe MagguuUI's main branch only.

## Retail

- **10.0.7 (December 3):** no new settings. The list MagguuUI tracks stays at 317 settings. Applying the Magguu profile had 0 failed values.
- **10.0.6 (December 3):** same result, no new settings and 0 failed values.
- **10.0.4 (December 2):** 45 new EllesmereUI settings, such as Blizzard window borders, loot window and menu border gradients, and Timer Bars backgrounds. MagguuUI now knows these settings but leaves their values to you, so Apply Magguu profiles does not change your own choices there. The apply check had 0 failed values.
- MagguuUI still asks for EllesmereUI 9.0.6 or newer.

## WoW Forever

The same apply check had 0 failed values on Forever. MagguuUI's Forever change-tracking data, though, stays on **EllesmereUI 9.9.6** until a Forever update is ordered, so 9.9.6 is the Forever version MagguuUI is tested with.

## What this means for your UI / MagguuUI

Nothing to do. For the new EllesmereUI options, the Magguu profile leaves your own values alone. Check the Changelog page for the next tagged release.

## Sources

- [data: pin EllesmereUI 10.0.7 (#94)](https://github.com/Derpsen/MagguuUI/commit/43936d6) — GitHub commit, 2026-12-03
- [data: pin EllesmereUI 10.0.6 (#93)](https://github.com/Derpsen/MagguuUI/commit/7fcfdd2) — GitHub commit, 2026-12-03
- [data: carry new keys of EllesmereUI 10.0.4 (#92)](https://github.com/Derpsen/MagguuUI/commit/3eb2a41) — GitHub commit, 2026-12-02
