/**
 * Tailwind, for the app's own UI on the site: the phone's Home screen and
 * the app's cards (components/app). Their class names are the customer
 * app's (Tailwind 3.4, same version), copied, so they render the same.
 *
 * Scoped: every utility is emitted under `.app-ui`, so nothing here can
 * restyle the site's own classes (.grid, .wrap, .btn …). No preflight —
 * the site's global.css stays the reset.
 */
export default {
  content: ['./src/components/app/**/*.{astro,ts}'],
  important: '.app-ui',
  corePlugins: { preflight: false },
  theme: { extend: {} },
}
