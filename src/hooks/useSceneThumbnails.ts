import { useCallback, useEffect, useRef, useState } from 'react'
import { callObs, obs } from '../lib/obs'
import { describeRequestFailure, type Notice } from '../lib/obsErrors'
import { loadThumbnailSettings, saveThumbnailSettings, type ThumbnailKind, type ThumbnailSettings } from '../lib/storage'

const CAPTURE_INTERVAL_MS = 1_000
const IMAGE_WIDTH = 480
const JPEG_QUALITY = 70
// One failed frame is often just a scene being deleted or renamed; say something only if it keeps failing.
const FAILURES_BEFORE_ERROR = 2

const ACTIONS: Record<ThumbnailKind, string> = { preview: 'update the preview', program: 'update the live picture' }

export interface ThumbnailFrame {
  sceneName: string
  /** data:image/jpeg;base64,... as returned by OBS. */
  imageData: string
}

type PerKind<T> = Partial<Record<ThumbnailKind, T>>

/**
 * Takes a JPEG of each switched-on scene (Preview and/or Live) about once a second while the page is
 * visible and `paused` is false. Requests go one at a time, never two at once; a scene that is both
 * Preview and Live is captured once.
 */
export function useSceneThumbnails(scenes: Record<ThumbnailKind, string | null>, paused: boolean) {
  const [settings, setSettings] = useState<ThumbnailSettings>(loadThumbnailSettings)
  const [frames, setFrames] = useState<PerKind<ThumbnailFrame>>({})
  const [failures, setFailures] = useState<PerKind<{ sceneName: string; notice: Notice }>>({})
  // Shared across effect runs: a request for a previous scene may still be on its way.
  const inFlightRef = useRef<Promise<unknown> | null>(null)

  const previewScene = settings.preview ? scenes.preview : null
  const programScene = settings.program ? scenes.program : null

  useEffect(() => {
    const targets: Record<ThumbnailKind, string | null> = { preview: previewScene, program: programScene }
    const sceneNames = [...new Set([previewScene, programScene])].filter((name): name is string => name !== null)
    if (paused || sceneNames.length === 0) return

    let active = true
    // idle: stopped until the page is visible again · waiting: next round is scheduled · capturing: requests going out
    let phase: 'idle' | 'waiting' | 'capturing' = 'idle'
    let timer: ReturnType<typeof setTimeout> | undefined
    const failureCounts = new Map<string, number>()

    const kindsShowing = (sceneName: string) => (Object.keys(targets) as ThumbnailKind[]).filter((kind) => targets[kind] === sceneName)

    async function captureOne(sceneName: string) {
      // Wait out an earlier request instead of sending a second one alongside it.
      if (inFlightRef.current) await inFlightRef.current.catch(() => {})
      if (!active) return

      const request = callObs('GetSourceScreenshot', {
        sourceName: sceneName,
        imageFormat: 'jpeg',
        imageWidth: IMAGE_WIDTH,
        imageCompressionQuality: JPEG_QUALITY,
      })
      inFlightRef.current = request
      try {
        const { imageData } = await request
        if (!active) return
        failureCounts.set(sceneName, 0)
        const kinds = kindsShowing(sceneName)
        setFrames((prev) => Object.fromEntries([...Object.entries(prev), ...kinds.map((kind) => [kind, { sceneName, imageData }])]))
        setFailures((prev) => Object.fromEntries(Object.entries(prev).filter(([kind]) => !kinds.includes(kind as ThumbnailKind))))
      } catch (caught) {
        if (!active) return
        const count = (failureCounts.get(sceneName) ?? 0) + 1
        failureCounts.set(sceneName, count)
        // If the connection dropped, the reconnect banner already says so.
        if (count >= FAILURES_BEFORE_ERROR && obs.identified) {
          const kinds = kindsShowing(sceneName)
          setFailures((prev) => ({
            ...prev,
            ...Object.fromEntries(kinds.map((kind) => [kind, { sceneName, notice: describeRequestFailure(caught, ACTIONS[kind]) }])),
          }))
        }
      } finally {
        if (inFlightRef.current === request) inFlightRef.current = null
      }
    }

    async function captureRound() {
      if (!active || document.visibilityState !== 'visible' || !obs.identified) {
        phase = 'idle'
        return
      }
      phase = 'capturing'
      const startedAt = performance.now()
      for (const sceneName of sceneNames) {
        await captureOne(sceneName)
        if (!active) return
      }
      phase = 'waiting'
      timer = setTimeout(() => void captureRound(), Math.max(0, CAPTURE_INTERVAL_MS - (performance.now() - startedAt)))
    }

    function handleVisibilityChange() {
      if (document.visibilityState !== 'visible') {
        // Requests already out finish, then the next round sees the hidden page and stops.
        if (phase === 'waiting') {
          clearTimeout(timer)
          phase = 'idle'
        }
      } else if (phase === 'idle') {
        void captureRound()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    void captureRound()

    return () => {
      active = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [previewScene, programScene, paused])

  const setShown = useCallback(
    (kind: ThumbnailKind, shown: boolean) => {
      const next = { ...settings, [kind]: shown }
      saveThumbnailSettings(next)
      setSettings(next)
      if (!shown) {
        setFrames(({ [kind]: _removed, ...rest }) => rest)
        setFailures(({ [kind]: _removed, ...rest }) => rest)
      }
    },
    [settings],
  )

  // An error belongs to the scene it happened on; a newly selected scene starts clean.
  const errorFor = (kind: ThumbnailKind): Notice | null => {
    const failure = failures[kind]
    return failure && failure.sceneName === scenes[kind] ? failure.notice : null
  }

  return { settings, setShown, frames, errorFor }
}
