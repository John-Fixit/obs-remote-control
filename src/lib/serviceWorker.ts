/**
 * Saves the app on the phone so it opens without internet. Production builds only, and only over HTTPS.
 * A new version is downloaded in the background and used the next time the app opens.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  window.addEventListener('load', async () => {
    let registration: ServiceWorkerRegistration
    try {
      registration = await navigator.serviceWorker.register('/sw.js')
    } catch {
      // Not available (e.g. a plain-HTTP address). The app still works; it just needs the network to open.
      return
    }

    // Browsers check for a new version only now and then, so ask each time the app opens or comes back
    // to the screen. Offline, the check fails quietly and the saved version keeps working.
    const checkForUpdate = () => registration.update().catch(() => {})
    checkForUpdate()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void checkForUpdate()
    })
  })
}
