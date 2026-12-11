import type { OBSEventTypes } from 'obs-websocket-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { callObs, obs } from '../lib/obs'
import { describeRequestFailure, type Notice } from '../lib/obsErrors'
import { toSceneNames } from '../lib/scenes'

// SceneListChanged does not fire when scenes are reordered, so re-read the list now and then.
const RESYNC_INTERVAL_MS = 10_000
// Several events can arrive together (e.g. a scene collection switch); read the list once.
const RELOAD_DEBOUNCE_MS = 100

export interface ScenesSnapshot {
  scenes: string[]
  programScene: string | null
  /** Only set while Studio Mode is on. */
  previewScene: string | null
  studioMode: boolean
}

export function useScenes() {
  const [snapshot, setSnapshot] = useState<ScenesSnapshot | null>(null)
  const [loadError, setLoadError] = useState<Notice | null>(null)
  const [pendingScene, setPendingScene] = useState<string | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [actionError, setActionError] = useState<Notice | null>(null)
  // Blocks a second tap synchronously while a request is in flight.
  const busyRef = useRef(false)
  const reloadRef = useRef<() => void>(() => {})

  useEffect(() => {
    let active = true
    let latestLoadId = 0
    let loadInFlight = false
    let reloadTimer: ReturnType<typeof setTimeout> | undefined

    async function load() {
      // While reconnecting there is nothing to ask; a reload follows the reconnect.
      if (!obs.identified) return
      const loadId = ++latestLoadId
      loadInFlight = true
      try {
        const [list, studio] = await Promise.all([callObs('GetSceneList'), callObs('GetStudioModeEnabled')])
        if (!active || loadId !== latestLoadId) return
        setSnapshot({
          scenes: toSceneNames(list.scenes),
          programScene: list.currentProgramSceneName || null,
          previewScene: studio.studioModeEnabled ? list.currentPreviewSceneName || null : null,
          studioMode: studio.studioModeEnabled,
        })
        setLoadError(null)
      } catch (error) {
        if (!active || loadId !== latestLoadId) return
        setLoadError(describeRequestFailure(error, 'load the scenes'))
      } finally {
        if (loadId === latestLoadId) loadInFlight = false
      }
    }

    function scheduleReload() {
      clearTimeout(reloadTimer)
      reloadTimer = setTimeout(() => void load(), RELOAD_DEBOUNCE_MS)
    }

    // A load already on its way may describe OBS from before this event: discard it and read again.
    function supersedeInFlightLoad() {
      if (!loadInFlight) return
      latestLoadId++
      loadInFlight = false
      scheduleReload()
    }

    function handleProgramChanged({ sceneName }: OBSEventTypes['CurrentProgramSceneChanged']) {
      supersedeInFlightLoad()
      setSnapshot((prev) => (prev ? { ...prev, programScene: sceneName } : prev))
    }

    function handlePreviewChanged({ sceneName }: OBSEventTypes['CurrentPreviewSceneChanged']) {
      supersedeInFlightLoad()
      setSnapshot((prev) => (prev ? { ...prev, previewScene: sceneName } : prev))
    }

    function handleStudioModeChanged({ studioModeEnabled }: OBSEventTypes['StudioModeStateChanged']) {
      setSnapshot((prev) =>
        prev ? { ...prev, studioMode: studioModeEnabled, previewScene: studioModeEnabled ? prev.previewScene : null } : prev,
      )
      // The preview scene is not part of this event, so read it.
      scheduleReload()
    }

    // Fired after every successful (re)connect. Anything may have changed on the laptop while away.
    function handleIdentified() {
      setActionError(null)
      scheduleReload()
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') scheduleReload()
    }

    obs.on('CurrentProgramSceneChanged', handleProgramChanged)
    obs.on('CurrentPreviewSceneChanged', handlePreviewChanged)
    obs.on('StudioModeStateChanged', handleStudioModeChanged)
    obs.on('SceneListChanged', scheduleReload)
    obs.on('SceneCreated', scheduleReload)
    obs.on('SceneRemoved', scheduleReload)
    obs.on('SceneNameChanged', scheduleReload)
    obs.on('CurrentSceneCollectionChanged', scheduleReload)
    obs.on('Identified', handleIdentified)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    const resyncTimer = setInterval(() => {
      if (document.visibilityState === 'visible') scheduleReload()
    }, RESYNC_INTERVAL_MS)

    reloadRef.current = scheduleReload
    void load()

    return () => {
      active = false
      clearTimeout(reloadTimer)
      clearInterval(resyncTimer)
      reloadRef.current = () => {}
      obs.off('CurrentProgramSceneChanged', handleProgramChanged)
      obs.off('CurrentPreviewSceneChanged', handlePreviewChanged)
      obs.off('StudioModeStateChanged', handleStudioModeChanged)
      obs.off('SceneListChanged', scheduleReload)
      obs.off('SceneCreated', scheduleReload)
      obs.off('SceneRemoved', scheduleReload)
      obs.off('SceneNameChanged', scheduleReload)
      obs.off('CurrentSceneCollectionChanged', scheduleReload)
      obs.off('Identified', handleIdentified)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  const studioMode = snapshot?.studioMode ?? false

  /** Sends the scene to Program, or to Preview when Studio Mode is on. The highlight moves when OBS confirms. */
  const selectScene = useCallback(
    async (sceneName: string) => {
      if (busyRef.current || !obs.identified) return
      busyRef.current = true
      setPendingScene(sceneName)
      setActionError(null)
      try {
        await callObs(studioMode ? 'SetCurrentPreviewScene' : 'SetCurrentProgramScene', { sceneName })
      } catch (error) {
        // If the connection dropped, the reconnect banner already says so.
        if (obs.identified) setActionError(describeRequestFailure(error, `switch to “${sceneName}”`))
        reloadRef.current()
      } finally {
        busyRef.current = false
        setPendingScene(null)
      }
    },
    [studioMode],
  )

  /** Studio Mode only: runs the transition currently selected in OBS. */
  const transition = useCallback(async () => {
    if (busyRef.current || !obs.identified) return
    busyRef.current = true
    setIsTransitioning(true)
    setActionError(null)
    try {
      await callObs('TriggerStudioModeTransition')
    } catch (error) {
      if (obs.identified) setActionError(describeRequestFailure(error, 'transition to Program'))
      reloadRef.current()
    } finally {
      busyRef.current = false
      setIsTransitioning(false)
    }
  }, [])

  const retry = useCallback(() => {
    setLoadError(null)
    reloadRef.current()
  }, [])

  const dismissActionError = useCallback(() => setActionError(null), [])

  return {
    snapshot,
    loadError,
    pendingScene,
    isTransitioning,
    actionError,
    selectScene,
    transition,
    retry,
    dismissActionError,
  }
}
