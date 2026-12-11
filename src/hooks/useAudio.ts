import { OBSWebSocketError, type OBSEventTypes } from 'obs-websocket-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { callObs, obs } from '../lib/obs'
import { describeRequestFailure, type Notice } from '../lib/obsErrors'

// obs-websocket v5 RequestStatus InvalidResourceState: GetInputMute on an input without audio.
const STATUS_INVALID_RESOURCE_STATE = 604
const RELOAD_DEBOUNCE_MS = 100
// Global audio devices from OBS Settings → Audio, shown first, microphones before desktop audio.
const SPECIAL_ORDER = ['mic1', 'mic2', 'mic3', 'mic4', 'desktop1', 'desktop2'] as const

export interface AudioInput {
  name: string
  muted: boolean
}

function inputNames(inputs: unknown[]): string[] {
  return inputs.flatMap((input) => {
    const name = (input as { inputName?: unknown } | null)?.inputName
    return typeof name === 'string' ? [name] : []
  })
}

/** Inputs with audio, in OBS's order but with the global mic/desktop devices first. */
async function readAudioInputs(): Promise<AudioInput[]> {
  const [list, special] = await Promise.all([callObs('GetInputList'), callObs('GetSpecialInputs')])
  const names = inputNames(list.inputs)
  const specialNames = SPECIAL_ORDER.map((key) => special[key]).filter((name): name is string => typeof name === 'string' && names.includes(name))
  const ordered = [...specialNames, ...names.filter((name) => !specialNames.includes(name))]

  const results = await Promise.allSettled(ordered.map((inputName) => callObs('GetInputMute', { inputName })))
  const audio: AudioInput[] = []
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') audio.push({ name: ordered[index], muted: result.value.inputMuted })
    // An input without audio is expected; anything else means the list is incomplete, so fail the load.
    else if (!(result.reason instanceof OBSWebSocketError && result.reason.code === STATUS_INVALID_RESOURCE_STATE)) throw result.reason
  })
  return audio
}

export function useAudio() {
  const [inputs, setInputs] = useState<AudioInput[] | null>(null)
  const [loadError, setLoadError] = useState<Notice | null>(null)
  const [pendingInputs, setPendingInputs] = useState<ReadonlySet<string>>(new Set())
  const [actionError, setActionError] = useState<Notice | null>(null)
  const busyRef = useRef(new Set<string>())
  const reloadRef = useRef<() => void>(() => {})

  useEffect(() => {
    let active = true
    let latestLoadId = 0
    let loadInFlight = false
    let reloadTimer: ReturnType<typeof setTimeout> | undefined

    async function load() {
      if (!obs.identified) return
      const loadId = ++latestLoadId
      loadInFlight = true
      try {
        const audio = await readAudioInputs()
        if (!active || loadId !== latestLoadId) return
        setInputs(audio)
        setLoadError(null)
      } catch (error) {
        if (!active || loadId !== latestLoadId) return
        setLoadError(describeRequestFailure(error, 'load the audio sources', 'audio source'))
      } finally {
        if (loadId === latestLoadId) loadInFlight = false
      }
    }

    function scheduleReload() {
      clearTimeout(reloadTimer)
      reloadTimer = setTimeout(() => void load(), RELOAD_DEBOUNCE_MS)
    }

    function handleMuteChanged({ inputName, inputMuted }: OBSEventTypes['InputMuteStateChanged']) {
      // A load already on its way may carry the old value: discard it and read again.
      if (loadInFlight) {
        latestLoadId++
        loadInFlight = false
        scheduleReload()
      }
      setInputs((prev) => prev?.map((input) => (input.name === inputName ? { ...input, muted: inputMuted } : input)) ?? prev)
    }

    function handleIdentified() {
      setActionError(null)
      scheduleReload()
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') scheduleReload()
    }

    obs.on('InputMuteStateChanged', handleMuteChanged)
    obs.on('InputCreated', scheduleReload)
    obs.on('InputRemoved', scheduleReload)
    obs.on('InputNameChanged', scheduleReload)
    obs.on('CurrentSceneCollectionChanged', scheduleReload)
    obs.on('Identified', handleIdentified)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    reloadRef.current = scheduleReload
    void load()

    return () => {
      active = false
      clearTimeout(reloadTimer)
      reloadRef.current = () => {}
      obs.off('InputMuteStateChanged', handleMuteChanged)
      obs.off('InputCreated', scheduleReload)
      obs.off('InputRemoved', scheduleReload)
      obs.off('InputNameChanged', scheduleReload)
      obs.off('CurrentSceneCollectionChanged', scheduleReload)
      obs.off('Identified', handleIdentified)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  /** Asks OBS to mute or unmute. The toggle changes when OBS confirms with InputMuteStateChanged. */
  const setMuted = useCallback(async (inputName: string, muted: boolean) => {
    if (busyRef.current.has(inputName) || !obs.identified) return
    busyRef.current.add(inputName)
    setPendingInputs(new Set(busyRef.current))
    setActionError(null)
    try {
      await callObs('SetInputMute', { inputName, inputMuted: muted })
    } catch (error) {
      if (obs.identified) setActionError(describeRequestFailure(error, `${muted ? 'mute' : 'unmute'} “${inputName}”`, 'audio source'))
      reloadRef.current()
    } finally {
      busyRef.current.delete(inputName)
      setPendingInputs(new Set(busyRef.current))
    }
  }, [])

  const retry = useCallback(() => {
    setLoadError(null)
    reloadRef.current()
  }, [])

  const dismissActionError = useCallback(() => setActionError(null), [])

  return { inputs, loadError, pendingInputs, actionError, setMuted, retry, dismissActionError }
}
