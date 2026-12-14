import type { OBSEventTypes } from 'obs-websocket-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { callObs, obs } from '../lib/obs'
import { describeRequestFailure, type Notice } from '../lib/obsErrors'
import { toSceneSources, type SceneSource } from '../lib/sceneItems'

const RELOAD_DEBOUNCE_MS = 100

/**
 * Whether a change to this scene reaches the stream right now. The scene's name cannot answer that: a scene nested
 * in the live one is on air too, while Studio Mode normally airs a copy, so editing the original changes nothing yet.
 */
async function readOnAir(sceneName: string): Promise<boolean> {
  const { videoActive } = await callObs('GetSourceActive', { sourceName: sceneName })
  return videoActive
}

/** The sources in one scene. Mount it per scene (key by name): it does not reset when the name changes. */
export function useSceneSources(sceneName: string) {
  const [sources, setSources] = useState<SceneSource[] | null>(null)
  const [onAir, setOnAir] = useState(false)
  const [loadError, setLoadError] = useState<Notice | null>(null)
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(new Set())
  const [actionError, setActionError] = useState<Notice | null>(null)
  const busyRef = useRef(new Set<number>())
  const reloadRef = useRef<() => void>(() => {})

  useEffect(() => {
    let active = true
    let latestLoadId = 0
    let reloadTimer: ReturnType<typeof setTimeout> | undefined

    async function load() {
      if (!obs.identified) return
      const loadId = ++latestLoadId
      try {
        const [list, isOnAir] = await Promise.all([callObs('GetSceneItemList', { sceneName }), readOnAir(sceneName)])
        if (!active || loadId !== latestLoadId) return
        setSources(toSceneSources(list.sceneItems))
        setOnAir(isOnAir)
        setLoadError(null)
      } catch (error) {
        if (!active || loadId !== latestLoadId) return
        setLoadError(describeRequestFailure(error, 'load the sources'))
      }
    }

    function scheduleReload() {
      clearTimeout(reloadTimer)
      reloadTimer = setTimeout(() => void load(), RELOAD_DEBOUNCE_MS)
    }

    function handleEnableChanged(event: OBSEventTypes['SceneItemEnableStateChanged']) {
      if (event.sceneName === sceneName) {
        setSources(
          (prev) =>
            prev?.map((source) => (source.id === event.sceneItemId ? { ...source, visible: event.sceneItemEnabled } : source)) ?? prev,
        )
      }
      // Reload either way: a load already on its way may carry the old value, and a change in
      // another scene can put this one on air or take it off when it is nested there.
      latestLoadId++
      scheduleReload()
    }

    function handleItemsChanged(event: { sceneName: string }) {
      if (event.sceneName === sceneName) scheduleReload()
    }

    // Item ids belong to the old collection, so the old list must not stay tappable.
    function handleCollectionChanged() {
      latestLoadId++
      setSources(null)
      scheduleReload()
    }

    function handleIdentified() {
      setActionError(null)
      scheduleReload()
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') scheduleReload()
    }

    obs.on('SceneItemEnableStateChanged', handleEnableChanged)
    obs.on('SceneItemCreated', handleItemsChanged)
    obs.on('SceneItemRemoved', handleItemsChanged)
    obs.on('SceneItemListReindexed', handleItemsChanged)
    obs.on('InputNameChanged', scheduleReload)
    obs.on('CurrentSceneCollectionChanged', handleCollectionChanged)
    // These three can put the scene on air or take it off.
    obs.on('CurrentProgramSceneChanged', scheduleReload)
    obs.on('SceneTransitionEnded', scheduleReload)
    obs.on('StudioModeStateChanged', scheduleReload)
    obs.on('Identified', handleIdentified)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    reloadRef.current = scheduleReload
    void load()

    return () => {
      active = false
      clearTimeout(reloadTimer)
      reloadRef.current = () => {}
      obs.off('SceneItemEnableStateChanged', handleEnableChanged)
      obs.off('SceneItemCreated', handleItemsChanged)
      obs.off('SceneItemRemoved', handleItemsChanged)
      obs.off('SceneItemListReindexed', handleItemsChanged)
      obs.off('InputNameChanged', scheduleReload)
      obs.off('CurrentSceneCollectionChanged', handleCollectionChanged)
      obs.off('CurrentProgramSceneChanged', scheduleReload)
      obs.off('SceneTransitionEnded', scheduleReload)
      obs.off('StudioModeStateChanged', scheduleReload)
      obs.off('Identified', handleIdentified)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [sceneName])

  /**
   * Asks OBS to show or hide a source. The switch moves when OBS confirms with SceneItemEnableStateChanged.
   * Returns 'needs-confirm', having changed nothing, if it would alter the stream and `confirmed` is false.
   */
  const setVisible = useCallback(
    async (source: SceneSource, visible: boolean, confirmed: boolean): Promise<'done' | 'needs-confirm'> => {
      if (busyRef.current.has(source.id) || !obs.identified) return 'done'
      busyRef.current.add(source.id)
      setPendingIds(new Set(busyRef.current))
      setActionError(null)
      try {
        // Ask OBS at the moment of the tap: someone may have just put this scene live.
        if (!confirmed && (await readOnAir(sceneName))) {
          setOnAir(true)
          return 'needs-confirm'
        }
        await callObs('SetSceneItemEnabled', { sceneName, sceneItemId: source.id, sceneItemEnabled: visible })
      } catch (error) {
        if (obs.identified) setActionError(describeRequestFailure(error, `${visible ? 'show' : 'hide'} “${source.name}”`, 'source'))
        reloadRef.current()
      } finally {
        busyRef.current.delete(source.id)
        setPendingIds(new Set(busyRef.current))
      }
      return 'done'
    },
    [sceneName],
  )

  const retry = useCallback(() => {
    setLoadError(null)
    reloadRef.current()
  }, [])

  const dismissActionError = useCallback(() => setActionError(null), [])

  return { sources, onAir, loadError, pendingIds, actionError, setVisible, retry, dismissActionError }
}
