import { useCallback, useEffect, useRef, useState } from 'react'
import { callObs, obs } from '../lib/obs'
import { describeRequestFailure, type Notice } from '../lib/obsErrors'

// OBS sends no event when the T-bar moves, so ask where the transition is.
const POLL_INTERVAL_MS = 1_000
// A normal transition keeps moving; a cursor parked this long means the T-bar was let go halfway.
const STUCK_AFTER_MS = 2_000
const SAME_POSITION_EPSILON = 0.001
// After Finish/Undo, wait this long for OBS to report the slider has moved before giving up the spinner.
const SETTLE_TIMEOUT_MS = 3_000

export type TBarAction = 'finish' | 'undo'

/**
 * Studio Mode only: notices when the transition slider (T-bar) on the laptop was left halfway, so
 * Live shows a mix of two scenes and OBS blocks new transitions. Finish or undo it from the phone.
 */
export function useStuckTransition(studioMode: boolean, paused: boolean) {
  const [stuck, setStuck] = useState(false)
  const [pendingAction, setPendingAction] = useState<TBarAction | null>(null)
  const [error, setError] = useState<Notice | null>(null)
  const checkNowRef = useRef<() => void>(() => {})
  const busyRef = useRef(false)

  useEffect(() => {
    if (!studioMode || paused) return

    let active = true
    let polling = false
    let lastPosition: number | null = null
    let parkedSince = 0

    async function check() {
      if (polling || !obs.identified || document.visibilityState !== 'visible') return
      polling = true
      try {
        const { transitionCursor } = await callObs('GetCurrentSceneTransitionCursor')
        if (!active) return
        const now = Date.now()
        // OBS reports 1.0 when no transition is running.
        const midway = transitionCursor > 0 && transitionCursor < 1
        if (!midway) {
          lastPosition = null
          setStuck(false)
          return
        }
        if (lastPosition === null || Math.abs(transitionCursor - lastPosition) > SAME_POSITION_EPSILON) {
          // Moving (a normal transition, or someone dragging the slider): not stuck, but start timing.
          lastPosition = transitionCursor
          parkedSince = now
          setStuck(false)
          return
        }
        setStuck(now - parkedSince >= STUCK_AFTER_MS)
      } catch {
        // A missed check is harmless; the next one follows in a second.
      } finally {
        polling = false
      }
    }

    const timer = setInterval(() => void check(), POLL_INTERVAL_MS)
    checkNowRef.current = () => void check()
    void check()

    return () => {
      active = false
      clearInterval(timer)
      checkNowRef.current = () => {}
    }
  }, [studioMode, paused])

  /** Moves the T-bar to the end (finish: the Preview scene goes fully live) or the start (undo). */
  const resolve = useCallback(async (action: TBarAction) => {
    if (busyRef.current || !obs.identified) return
    busyRef.current = true
    setPendingAction(action)
    setError(null)
    try {
      // Released at an end, OBS completes or cancels the manual transition, like letting go of the slider there.
      await callObs('SetTBarPosition', { position: action === 'finish' ? 1 : 0 })
      // Leave the spinner until OBS reports the slider has moved, or give up after a few seconds.
      const settleBy = Date.now() + SETTLE_TIMEOUT_MS
      while (Date.now() < settleBy) {
        const { transitionCursor } = await callObs('GetCurrentSceneTransitionCursor')
        if (transitionCursor <= 0 || transitionCursor >= 1) break
        await new Promise((resolveWait) => setTimeout(resolveWait, 250))
      }
    } catch (failure) {
      if (obs.identified) {
        const notice = describeRequestFailure(failure, action === 'finish' ? 'finish the transition' : 'undo the transition')
        setError({ ...notice, tips: [...notice.tips, 'On the laptop, drag the transition slider all the way to one end.'] })
      }
    } finally {
      busyRef.current = false
      setPendingAction(null)
      checkNowRef.current()
    }
  }, [])

  const dismissError = useCallback(() => setError(null), [])

  return {
    // Outside Studio Mode, or while reconnecting, nothing is known, so nothing is reported.
    isStuck: studioMode && !paused && stuck,
    pendingAction,
    error,
    resolve,
    dismissError,
  }
}
