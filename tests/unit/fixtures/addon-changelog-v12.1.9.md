## v12.1.9 (2026-11-08)

MagguuUI lives inside EllesmereUI. Type `/mui` to open it. One changelog for both clients: entries marked **Retail** or **WoW Forever** apply only there, unmarked entries apply to both.

### Major features

- **Retail** - **DoT Coverage** for Assassination and Subtlety Rogue: an icon that lights up while your Rupture (Assassination: or Garrote) is on your target. Its number counts the enemy nameplates with your bleed where WoW allows it. Settings under **QoL**, moves in Unlock Mode.
- **Retail** - **Wild Guardian bar** for Guardian Druid: a bar for your guardian spirit and a full bar in the charge color while a spirit is ready. Settings under **QoL**, moves in Unlock Mode.
- **Retail** - **Boiling Point bar** shows a held proc with its own bar and color, and an optional glow marks a proc banked behind a running echo.
- **Retail** - **Combined enemy text for the M+ timer**: new toggle for the EllesmereUI M+ timer, on by default. Enemy forces read `78.42% | 188/240 | 52 left` on the forces line and in the bar.
- **WoW Forever** - **One MagguuUI package on WoW Forever**: the same MagguuUI download as on Retail, with Magguu profiles for the Forever client. Your Forever profiles and settings stay fully separate from Retail.
- **WoW Forever** - **Setup page like Retail**: copy the WowUp collection, **Apply Magguu profiles**, **Load on this character** and single imports. New characters are asked whether to load your Magguu profiles, and the Magguu start page opens on your first login.

### Additional features

- **Exports name Retail or WoW Forever at the top**: every Magguu export starts with one line with the client, version and date. Old exports without that line still import, and an export from the other client is refused.
- **Complete EllesmereUI import**: **Apply Magguu profiles** now brings over every EllesmereUI setting from the Magguu profile, including window positions, chat bubbles and the Window & Tooltip Skins.
- **Retail** - **Updated Magguu profiles** for EllesmereUI, BigWigs, Northern Sky, Whisper Messenger, Waypoint UI, HandyNotes, EXBoss and the HUD layout, plus new Cooldown Manager layouts for Druid, Paladin, Priest and Warrior. Click **Apply Magguu profiles**.
- **Retail** - **Updated Smart Reminders**: new callouts for Unstable Felheart Crystal and Soulcoiler Ritual Vessel, reminders stay a little longer, and the usual Magguu presets.
- **Retail** - **Helper positions as Magguu has them**: Stealth, Stance, Co-Tank, Wild Guardian and DoT Coverage helpers land exactly where Magguu has them.
- **Retail** - **Co-Tank debuffs**: new **Non-player auras** filter.
- **Retail** - **New `/magguu check` command** with one report of your EllesmereUI version, MagguuUI and companion addons, profile status and client. `/magguu check support` gives a short text for support requests without character, realm, guild or account names.
- **Retail** - **Media check**: on WoW 12.0.7 and newer, MagguuUI checks once after login that its font and textures are found and warns once when they are not.
- **WoW Forever** - **Updated Magguu profiles** for EllesmereUI, BigWigs, Northern Sky, Whisper Messenger, Waypoint UI, HandyNotes, Talent Tree Tweaks, GTFO and BugSack, plus Magguu Cooldown Manager layouts for all nine Forever classes.
- **WoW Forever** - **Options like Retail**: two-tone names on their own Skinning tab, **Include Magguu Settings** and **Apply Magguu Settings**, and **Load on this character** now also adds the MagguuUI HUD Edit Mode layout.
- **WoW Forever** - **WowUp packs**: Starter (EllesmereUI, MagguuUI, BigWigs, LittleWigs, Northern Sky Raid Tools) and Optional (Auctionator, HandyNotes, Whisper Messenger, Waypoint UI, Talent Tree Tweaks, GTFO, BugSack, BugGrabber).
- **WoW Forever** - **Exports page and Magguu Tools like Retail**: two-column Include list, Select All/None and Class Layouts.

### Bug fixes

- **Retail** - The Boiling Point bar no longer counts down an echo when a proc expires unspent.
- **Retail** - Co-Tank boss debuffs no longer show twice.
- **Retail** - Tooltip **Show Player Buffs** and its buff settings are now applied correctly.
- **Retail** - Season currencies in the bag footer and the Mail option **Show Alt List** now stay set on all characters after **Apply Magguu profiles** or **Load profiles**.
- **Retail** - The Magguu setup page no longer opens by itself in dungeons, raids, Mythic+ or combat.
- **Retail** - BigWigs options and the key viewer now follow the Magguu setup after **Apply Magguu profiles**, and are set once at login for profiles you already imported.
- **Retail** - Two-tone names and the item level on party and raid frames work again with EllesmereUI 9.7 and the new Name Format.
- **Retail** - **Apply Magguu profiles** keeps your own settings that the Magguu profile does not set (EllesmereUI windows, tooltips, vendor grid, mailbox bags, GTFO, Premade Groups Filter, BugSack, Talent Tree Tweaks, Waypoint UI, Whisper Messenger), and new options are no longer switched back to default.
- **WoW Forever** - Patch Notes open again, and the new-version reminder dot works again.
- **WoW Forever** - No more second install prompt after you installed, and **Apply Magguu profiles** no longer stops after its first chat message.

### Install notes

- Leave MagguuUI, MagguuUI [Data], MagguuUI [EUI], and MagguuUI [Media] enabled. Fonts and sounds live in [Media].
- EllesmereUI 9.0.6 or newer must be installed and enabled.
- Works on WoW 12.1.5 and still loads on Midnight 12.0. On WoW Forever, Smart Reminders, EXBoss, Premade Groups Filter, MapNotes and LittleWigs profiles are not included yet.

