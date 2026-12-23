# Changelog

All notable changes to the latest MagguuUI release are documented here.

## v12.1.10 (2026-12-03)
MagguuUI lives inside EllesmereUI. Type `/mui` to open it. One changelog for both clients: entries marked **Retail** or **WoW Forever** apply only there, unmarked entries apply to both.

### Major features

- **WoW Forever** - **Polestar, LayerSwap and OneForAll settings come with Apply Magguu profiles**: Apply Magguu profiles and Load on this character now also set up Polestar, LayerSwap and OneForAll the way Magguu has them, on your main, on alts and on a second account. An addon that is not enabled is simply skipped, without any message. The import button in Magguu Tools stays for pasting your own export.
- **Retail** - **Leveling guide addon settings come with Apply Magguu profiles**: Apply Magguu profiles and Load on this character now also set up leveling guide addons the way Magguu has them, on your main, on alts and on a second account. A guide addon that is not enabled is simply skipped, without any message. The separate import button in Magguu Tools is gone.
- **Retail** - **Aggro Check and DoT Coverage pages**: Aggro Check now has its own page next to DoT Coverage with all of its settings, plus a Preview to see the warning and drag it into place. The tracked debuffs list now sits at the top of the DoT Coverage page instead of on a page of its own.
- **Retail** - **DoT Coverage for every DoT class**: DoT Coverage now counts how many enemies have your DoT on them for every DoT class, in combat, dungeons and raids too, as a count like 3/5 on one icon per debuff. It has its own page next to QoL, with the tracked debuffs list on top to pick which debuffs count per class and spec. Can show the count on your Cooldown Manager icons. On by default. Rogues: this replaces the old Rupture icon for your target; your icon size, colors and number offset are kept.
- **Retail** - **Aggro Check**: New: a big AGGRO warning while enemies attack you (not in tank specs). Turn it on on its own Aggro Check page. By default it only warns in Mythic+. Color, size, pulse, hold time and sound are adjustable. Moves in Unlock Mode.
- **WoW Forever** - **QoL tab on WoW Forever**: Death Release, Spell Alerts, Co-Tank, Stealth, Quick Focus, Smart Tab, Aura Buff text, Audio Switch and Item Level — same toggles as Retail where Forever supports them.

### Additional features

- **WoW Forever** - **Updated Magguu profiles, Hunter layout and HUD layout**: New Magguu profiles for EllesmereUI, Northern Sky, BigWigs, BugSack, GTFO, Talent Tree Tweaks, Waypoint UI and Whisper Messenger, a new Cooldown Manager layout for Hunter and a refreshed HUD layout in Edit Mode.
- **Retail** - **Ready for WoW 12.1.7**: MagguuUI now loads on WoW 12.1.7 without an out-of-date warning.
- **Ready for EllesmereUI 10**: Apply Magguu profiles now brings over the new EllesmereUI 10 settings as well, such as the new window borders, and works with EllesmereUI 10.0.7.
- **Retail** - **Updated Magguu profiles and HUD layout**: New Magguu profiles for EllesmereUI, BigWigs, Northern Sky, Smart Reminders, Waypoint UI and Whisper Messenger, plus a refreshed HUD layout in Edit Mode.
- **Retail** - **Own import buttons for Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO and BugSack**: Under Optional each of these addons gets its own button, as soon as it is enabled and loaded, so you can apply its Magguu profile on its own.
- **WoW Forever** - Own import buttons for Waypoint UI, Talent Tree Tweaks, GTFO and BugSack as soon as the addon is enabled and loaded. Under Optional each of these addons gets its own button, so you can apply its Magguu profile on its own.
- **WoW Forever** - **HandyNotes is no longer part of MagguuUI on WoW Forever**: HandyNotes and MapNotes are not available on WoW Forever anymore, so the Optional pack, the import button and Apply Magguu profiles leave them out. Retail is unchanged.
- **WoW Forever** - **Export and import Polestar, LayerSwap and OneForAll settings**: In Magguu Tools you can now export the settings of Polestar, LayerSwap and OneForAll to a text and import them again on another account or character.
- **Chat font size from your profile**: The chat window uses the font size and lock from the Magguu profiles.
- **Item Level detects healers more reliably**: Healer specs are recognized more reliably on party and raid frames.
- **Ready for EllesmereUI 9.8.4**: MagguuUI works with the current EllesmereUI version.
- **Smoother Patch Notes and Options**: Opening them several times in a row costs less performance.
- **Retail** - **Premade Groups Filter is no longer part of MagguuUI**: EllesmereUI now covers group finder filtering. Apply Magguu profiles no longer changes Premade Groups Filter, and the optional WowUp pack no longer includes it. Your own Premade Groups Filter settings stay as they are.
- **Retail** - **New layout for resource and buff bars**: Resource bars (health, power, class resource, cast bar, totems) and tracked buff bars have a new position, height and bar selection, for every specialization and in the healer layout too. Where the bar setup changed, the width changes with it; otherwise it stays as before. Plus small updates to bags, nameplate debuff colors, Cooldown Manager and buff reminders. Click Apply Magguu profiles.
- **Retail** - **Cooldown Manager: 8 icons in the top row**: Cooldown Manager: the top row now holds 8 icons instead of 7. Click Apply Magguu profiles.
- **WoW Forever** - **Class-colored keybind modifiers**: Shift/Ctrl/Alt prefixes use your class color on Forever action bars, same as Retail.
- **WoW Forever** - **New layout for resource and buff bars**: Resource bars and tracked buff bars have a new position, width, height and bar selection, for every specialization and in the healer layout too. New: buff bars for many specializations, Cooldown Manager spells for specializations without their own list, a Restoration layout for Druids, plus small updates to unit frames, raid frames and nameplates. Some specializations no longer switch individual resource bars on or off on their own. The Paladin and Hunter class layouts are replaced with new ones. Click Apply Magguu profiles.
- **WoW Forever** - **Further Forever profiles in one click**: Setup now has a button under Optional to import a further Forever profile. It appears when that addon is loaded (version 1.4.1 or newer) and adds the Magguu profile (1440p) with the MagguuUI font and bar texture.
- **WoW Forever** - **Newer Forever profile**: The Optional import now brings a newer profile with more quality-of-life options, buff reminders, a Druid mana bar, map pins and profession helpers. It also switches some features off completely: the PvP windows, threat meter, swing timer, gear sets, journeys, raid debuffs, the tracking reminder, and auto-accepting, turning in and sharing quests. If you use them, turn them back on in that addon. It keeps the MagguuUI font and bar texture. Click the import under Optional again to get it.

### Bug fixes

- **Retail** - The question to load Magguu profiles on an alt now appears only once per session.
- **WoW Forever** - The question to load Magguu profiles on an alt now appears only once per session.
- **Retail** - Two-tone names: the Skinning switches for two-tone unit frame and party/raid names work right away again, no game restart needed.
- Two-tone names: after updating while the game is running, you get a hint to fully restart the game instead of an error (/reload is not enough).
- **WoW Forever** - Unlocked Tools stay unlocked after your next login.
- **WoW Forever** - Forever no longer writes settings into your Retail settings.

