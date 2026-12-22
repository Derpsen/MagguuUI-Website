/** WoW class icons + colors for Import Strings / Cooldown Layouts. */
export const WOW_CLASS_META: Record<string, { slug: string, color: string, icon: string }> = {
  'Death Knight': { slug: 'deathknight', color: '#C41E3A', icon: '/class-icons/deathknight.jpg' },
  'Demon Hunter': { slug: 'demonhunter', color: '#A330C9', icon: '/class-icons/demonhunter.jpg' },
  Druid: { slug: 'druid', color: '#FF7C0A', icon: '/class-icons/druid.jpg' },
  Evoker: { slug: 'evoker', color: '#33937F', icon: '/class-icons/evoker.jpg' },
  Hunter: { slug: 'hunter', color: '#AAD372', icon: '/class-icons/hunter.jpg' },
  Mage: { slug: 'mage', color: '#3FC7EB', icon: '/class-icons/mage.jpg' },
  Monk: { slug: 'monk', color: '#00FF98', icon: '/class-icons/monk.jpg' },
  Paladin: { slug: 'paladin', color: '#F48CBA', icon: '/class-icons/paladin.jpg' },
  Priest: { slug: 'priest', color: '#FFFFFF', icon: '/class-icons/priest.jpg' },
  Rogue: { slug: 'rogue', color: '#FFF468', icon: '/class-icons/rogue.jpg' },
  Shaman: { slug: 'shaman', color: '#0070DD', icon: '/class-icons/shaman.jpg' },
  Warlock: { slug: 'warlock', color: '#8788EE', icon: '/class-icons/warlock.jpg' },
  Warrior: { slug: 'warrior', color: '#C69B6D', icon: '/class-icons/warrior.jpg' },
}

export function wowClassMeta(className: string) {
  return WOW_CLASS_META[className] ?? null
}

export function wowClassIcon(className: string): string | null {
  return wowClassMeta(className)?.icon ?? null
}

export function wowClassColor(className: string): string {
  return wowClassMeta(className)?.color ?? '#8090A4'
}

/** Class colours as text: the game colours where they are readable on the public page background, tuned where they are not. */
const CLASS_TEXT_DARK: Record<string, string> = { 'Death Knight': '#ee5a6f', 'Demon Hunter': '#c668e6', Evoker: '#45b39c', Shaman: '#4a9cf5' }
const CLASS_TEXT_LIGHT: Record<string, string> = {
  'Death Knight': '#a5142c', 'Demon Hunter': '#86209f', Druid: '#9a4300', Evoker: '#1b6354', Hunter: '#456619', Mage: '#0a6782',
  Monk: '#006b43', Paladin: '#a5316a', Priest: '#475458', Rogue: '#6b5d00', Shaman: '#0058ad', Warlock: '#5250c4', Warrior: '#73522b',
}

/** Inline style for an element with class `mg-class` (assets/css/ui.css picks the variable for the theme, so no isDark binding). */
export function wowClassTextStyle(className: string): Record<string, string> {
  return {
    '--class-dark': CLASS_TEXT_DARK[className] ?? wowClassMeta(className)?.color ?? 'var(--mg-fg)',
    '--class-light': CLASS_TEXT_LIGHT[className] ?? 'var(--mg-fg)',
  }
}
