/**
 * Send a visitor to the right app on the right store — shared by the
 * "Get the app" chooser and the /app and /partner-app smart links (which
 * every QR code points at, so one code works on any phone).
 *
 *   Android → the direct APK when one is configured, else Google Play.
 *   iPhone  → the App Store listing, once one is configured.
 *   Anything else (a laptop, an iPhone before the iOS app) → stay on the
 *   page, which shows both badges and a QR code.
 */
export type Who = 'customer' | 'partner'
export type Stores = Record<Who, { play: string; ios: string; apk?: string }>

export function platform(): 'android' | 'ios' | 'desktop' {
  const ua = navigator.userAgent || ''
  if (/android/i.test(ua)) return 'android'
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1)) return 'ios'
  return 'desktop'
}

/** The store URL to open for this visitor, or null to stay and show the choices. */
export function storeFor(who: Who, stores: Stores): string | null {
  const p = platform()
  if (p === 'android') return stores[who].apk || stores[who].play
  if (p === 'ios') return stores[who].ios || null
  return null
}
