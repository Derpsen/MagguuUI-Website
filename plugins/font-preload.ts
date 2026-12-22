import overpass400 from '@fontsource/overpass/files/overpass-latin-400-normal.woff2?url'
import overpass600 from '@fontsource/overpass/files/overpass-latin-600-normal.woff2?url'
import overpass700 from '@fontsource/overpass/files/overpass-latin-700-normal.woff2?url'
import overpass800 from '@fontsource/overpass/files/overpass-latin-800-normal.woff2?url'
import jakarta400 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2?url'
import jakarta600 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2?url'
import mono400 from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2?url'
import { fontFacesForPath, type FontFaceId } from '~/utils/fontPreload'

const FACE_URLS: Record<FontFaceId, string> = {
  'sans-400': overpass400,
  'sans-600': overpass600,
  'sans-700': overpass700,
  'sans-800': overpass800,
  'admin-400': jakarta400,
  'admin-600': jakarta600,
  'mono-400': mono400,
}

/**
 * Preloads the faces the first screen of this route draws (utils/fontPreload.ts, assets/css/fonts.css uses
 * `font-display: optional`): the font has to be in before the first render or the page keeps the metric-matched
 * fallback for this view. Same hashed files as the CSS. Evaluated once per request (server) and once at boot (client,
 * same path as the server HTML): a reactive getter would add a watcher to the hydration task, and later client-side
 * navigations gain nothing from a preload (the faces are cached by then).
 */
export default defineNuxtPlugin(() => {
  const route = useRoute()
  useHead({
    link: fontFacesForPath(route.path).map(id => ({
      rel: 'preload',
      as: 'font',
      type: 'font/woff2',
      href: FACE_URLS[id],
      crossorigin: 'anonymous',
    })),
  })
})
