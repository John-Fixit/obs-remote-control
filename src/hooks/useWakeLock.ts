import { useEffect, useState } from 'react'

export type WakeLockStatus = 'off' | 'on' | 'unsupported' | 'refused'

/**
 * Keeps the phone screen on while `wanted` is true. The browser drops the lock whenever the page is
 * hidden, so it is asked for again each time the page becomes visible.
 */
export function useWakeLock(wanted: boolean): WakeLockStatus {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator && window.isSecureContext
  const [status, setStatus] = useState<WakeLockStatus>('off')

  useEffect(() => {
    if (!wanted || !supported) return

    let active = true
    let sentinel: WakeLockSentinel | null = null

    function handleRelease() {
      if (active) setStatus('off')
    }

    async function acquire() {
      if (document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (!active) {
          void lock.release()
          return
        }
        sentinel = lock
        lock.addEventListener('release', handleRelease)
        setStatus('on')
      } catch {
        // Refused, e.g. battery saver is on.
        if (active) setStatus('refused')
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') void acquire()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    void acquire()

    return () => {
      active = false
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (sentinel) {
        sentinel.removeEventListener('release', handleRelease)
        void sentinel.release()
      }
    }
  }, [wanted, supported])

  if (!supported) return 'unsupported'
  return wanted ? status : 'off'
}
