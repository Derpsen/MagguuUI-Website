/**
 * Requirements shown on the site. Every value comes from Derpsen/MagguuUI main
 * (checked 2027-01-02 at MagguuUI `2ad857e`); the source file is named next to each constant.
 * Raise them only when that repo changes, never from memory.
 */

/** `MagguuUI.toc` `## X-EllesmereUI-Min-Version` (all four TOCs share one Interface list). */
export const EUI_MIN_VERSION = '9.0.6'

/** Retail: EllesmereUI release the key-drift gate is pinned to (`tools/fixtures/addon-key-lists.json`, `EUI_BUNDLE_SOURCE` in `tools/lib/ellesmere-account.mjs`, `EUI_VERSION` in `.github/workflows/ci.yml`; MagguuUI `2ad857e`). */
export const EUI_TESTED_RETAIL = '10.3'

/** WoW Forever: `tools/fixtures/addon-key-lists-forever.json`, `versions.EllesmereUI` (frozen at 10.2.9, MagguuUI `c765025`). */
export const EUI_TESTED_FOREVER = '10.2.9'

/** Newest Retail Interface in the TOC `## Interface:` list (`120107` = WoW 12.1.7, MagguuUI MEMORY.md). */
export const WOW_INTERFACE_RETAIL = '120107'
export const WOW_PATCH_RETAIL = '12.1.7'

/** WoW Forever client Interface in the TOC list (`16001`). */
export const WOW_INTERFACE_FOREVER = '16001'
