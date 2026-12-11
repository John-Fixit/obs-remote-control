import { useEffect, useState } from 'react'

/** Whole seconds left until `target` (a Date.now() timestamp), updated while counting. Null when there is no target. */
export function useSecondsUntil(target: number | null): number | null {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (target === null) return
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [target])

  return target === null ? null : Math.max(0, Math.ceil((target - now) / 1000))
}
