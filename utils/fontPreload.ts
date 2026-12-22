/**
 * Which webfont faces a route preloads (plugins/font-preload.ts). `font-display: optional` only uses a face that is in
 * before the first render, so the faces the first screen draws must be preloaded; but a face the page never draws is
 * wasted bytes (the first version preloaded all five everywhere: three of them unused on /admin/login).
 * Public pages draw Overpass (sans-*), the admin shell Plus Jakarta Sans (admin-*).
 * A route not listed gets DEFAULT_FACES.
 */

export type FontFaceId = 'sans-400' | 'sans-600' | 'sans-700' | 'sans-800' | 'admin-400' | 'admin-600' | 'mono-400'

export const ALL_FONT_FACES: readonly FontFaceId[] = ['sans-400', 'sans-600', 'sans-700', 'sans-800', 'admin-400', 'admin-600', 'mono-400']

/** Public pages, Overpass: body (400), nav and labels (600), headings and buttons (700), page titles (800). Mono is only used for code and stays unpreloaded. */
export const DEFAULT_FACES: readonly FontFaceId[] = ['sans-400', 'sans-600', 'sans-700', 'sans-800']

/** The admin shell never draws the bold or display weights on its first screen (the login page is the measured one). */
export const ADMIN_FACES: readonly FontFaceId[] = ['admin-400', 'admin-600', 'mono-400']

const ROUTE_FACES: ReadonlyArray<{ test: (path: string) => boolean, faces: readonly FontFaceId[] }> = [
  { test: path => path === '/admin' || path.startsWith('/admin/'), faces: ADMIN_FACES },
]

export function fontFacesForPath(path: string): readonly FontFaceId[] {
  // vue-router matches case-insensitively, so /Admin/login is the admin shell too
  const clean = (path.split(/[?#]/)[0] || '/').toLowerCase()
  return ROUTE_FACES.find(entry => entry.test(clean))?.faces ?? DEFAULT_FACES
}
