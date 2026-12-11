import type { OBSEventTypes, OBSResponseTypes } from 'obs-websocket-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { callObs, obs } from '../lib/obs'
import { describeRequestFailure, type Notice } from '../lib/obsErrors'

// Duration and dropped frames come from OBS, so ask for them while an output is running.
const POLL_INTERVAL_MS = 1_000

export type OutputKind = 'stream' | 'record'
export type OutputPhase = 'stopped' | 'starting' | 'live' | 'stopping' | 'reconnecting' | 'paused'

export interface OutputStatus {
  phase: OutputPhase
  durationMs: number
  /** Stream only: frames dropped because the network could not keep up. */
  droppedFrames: number | null
  totalFrames: number | null
}

type PerOutput<T> = Record<OutputKind, T>

// obs-websocket v5 ObsOutputState values sent in StreamStateChanged / RecordStateChanged.
const EVENT_PHASES: Record<string, OutputPhase> = {
  OBS_WEBSOCKET_OUTPUT_STARTING: 'starting',
  OBS_WEBSOCKET_OUTPUT_STARTED: 'live',
  OBS_WEBSOCKET_OUTPUT_STOPPING: 'stopping',
  OBS_WEBSOCKET_OUTPUT_STOPPED: 'stopped',
  OBS_WEBSOCKET_OUTPUT_RECONNECTING: 'reconnecting',
  OBS_WEBSOCKET_OUTPUT_RECONNECTED: 'live',
  OBS_WEBSOCKET_OUTPUT_PAUSED: 'paused',
  OBS_WEBSOCKET_OUTPUT_RESUMED: 'live',
}

const START_FAILURES: PerOutput<Notice> = {
  stream: {
    title: "OBS couldn't start the stream",
    message: 'OBS tried to go live but stopped straight away.',
    tips: ['Check the laptop: OBS shows the reason on its screen.', 'Check the stream key in OBS Settings → Stream and the internet connection.'],
  },
  record: {
    title: "OBS couldn't start recording",
    message: 'OBS tried to record but stopped straight away.',
    tips: ['Check the laptop: OBS shows the reason on its screen.', 'Check there is free disk space and the recording folder exists.'],
  },
}

const ACTION_NAMES: Record<OutputKind, { start: string; stop: string }> = {
  stream: { start: 'start the stream', stop: 'stop the stream' },
  record: { start: 'start recording', stop: 'stop recording' },
}

const NO_ERRORS: PerOutput<Notice | null> = { stream: null, record: null }

function fromStreamStatus(data: OBSResponseTypes['GetStreamStatus']): OutputStatus {
  return {
    phase: data.outputReconnecting ? 'reconnecting' : data.outputActive ? 'live' : 'stopped',
    durationMs: data.outputDuration,
    droppedFrames: data.outputSkippedFrames,
    totalFrames: data.outputTotalFrames,
  }
}

function fromRecordStatus(data: OBSResponseTypes['GetRecordStatus']): OutputStatus {
  return {
    phase: data.outputPaused ? 'paused' : data.outputActive ? 'live' : 'stopped',
    durationMs: data.outputDuration,
    droppedFrames: null,
    totalFrames: null,
  }
}

async function readStatus(kind: OutputKind): Promise<OutputStatus> {
  return kind === 'stream' ? fromStreamStatus(await callObs('GetStreamStatus')) : fromRecordStatus(await callObs('GetRecordStatus'))
}

export function useOutputStatus() {
  const [outputs, setOutputs] = useState<PerOutput<OutputStatus> | null>(null)
  const [loadError, setLoadError] = useState<Notice | null>(null)
  const [pending, setPending] = useState<PerOutput<boolean>>({ stream: false, record: false })
  const [errors, setErrors] = useState<PerOutput<Notice | null>>(NO_ERRORS)
  const busyRef = useRef<PerOutput<boolean>>({ stream: false, record: false })
  const reloadRef = useRef<() => void>(() => {})

  useEffect(() => {
    let active = true
    let current: PerOutput<OutputStatus> | null = null
    // Bumped by every event, so a status read that started before it cannot overwrite it.
    let version = 0
    let polling = false

    function publish(next: PerOutput<OutputStatus>) {
      current = next
      setOutputs(next)
    }

    async function loadAll() {
      if (!obs.identified) return
      const startVersion = version
      try {
        const [stream, record] = await Promise.all([readStatus('stream'), readStatus('record')])
        if (!active || startVersion !== version) return
        publish({ stream, record })
        setLoadError(null)
      } catch (error) {
        if (!active || startVersion !== version) return
        setLoadError(describeRequestFailure(error, 'read the stream and recording status'))
      }
    }

    // Refreshes duration and dropped frames. Starting/stopping is left to the events, which are exact.
    async function poll() {
      if (polling || !current || !obs.identified || document.visibilityState !== 'visible') return
      const running = (Object.keys(current) as OutputKind[]).filter((kind) => current?.[kind].phase !== 'stopped')
      if (running.length === 0) return
      polling = true
      const startVersion = version
      try {
        const statuses = await Promise.all(running.map(readStatus))
        if (!active || !current || startVersion !== version) return
        const next = { ...current }
        running.forEach((kind, index) => {
          const status = statuses[index]
          const keepPhase = next[kind].phase === 'starting' || next[kind].phase === 'stopping'
          next[kind] = keepPhase ? { ...status, phase: next[kind].phase } : status
        })
        publish(next)
      } catch {
        // A missed refresh is harmless; the next one follows in a second and lost connections have their own banner.
      } finally {
        polling = false
      }
    }

    function handleStateChanged(kind: OutputKind, outputState: string) {
      const phase = EVENT_PHASES[outputState]
      if (!phase || !current) {
        void loadAll()
        return
      }
      version++
      const previous = current[kind].phase
      if (previous === 'starting' && phase === 'stopped') setErrors((prev) => ({ ...prev, [kind]: START_FAILURES[kind] }))
      if (phase === 'live' && previous === 'starting') setErrors((prev) => ({ ...prev, [kind]: null }))
      const status: OutputStatus = { ...current[kind], phase }
      // A new run starts from zero; numbers from the last run must not show against it.
      if (phase === 'stopped' || phase === 'starting') {
        status.durationMs = 0
        if (kind === 'stream') {
          status.droppedFrames = 0
          status.totalFrames = 0
        }
      }
      publish({ ...current, [kind]: status })
      if (phase === 'live' || phase === 'paused') void poll()
    }

    const handleStream = ({ outputState }: OBSEventTypes['StreamStateChanged']) => handleStateChanged('stream', outputState)
    const handleRecord = ({ outputState }: OBSEventTypes['RecordStateChanged']) => handleStateChanged('record', outputState)

    function handleIdentified() {
      setErrors(NO_ERRORS)
      void loadAll()
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') void loadAll()
    }

    obs.on('StreamStateChanged', handleStream)
    obs.on('RecordStateChanged', handleRecord)
    obs.on('Identified', handleIdentified)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    const pollTimer = setInterval(() => void poll(), POLL_INTERVAL_MS)

    reloadRef.current = () => void loadAll()
    void loadAll()

    return () => {
      active = false
      clearInterval(pollTimer)
      reloadRef.current = () => {}
      obs.off('StreamStateChanged', handleStream)
      obs.off('RecordStateChanged', handleRecord)
      obs.off('Identified', handleIdentified)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  /** Sends StartStream/StopStream or StartRecord/StopRecord. The status changes when OBS reports it. */
  const setRunning = useCallback(async (kind: OutputKind, run: boolean) => {
    if (busyRef.current[kind] || !obs.identified) return
    busyRef.current[kind] = true
    setPending((prev) => ({ ...prev, [kind]: true }))
    setErrors((prev) => ({ ...prev, [kind]: null }))
    try {
      if (kind === 'stream') await callObs(run ? 'StartStream' : 'StopStream')
      else await callObs(run ? 'StartRecord' : 'StopRecord')
    } catch (error) {
      if (obs.identified) setErrors((prev) => ({ ...prev, [kind]: describeRequestFailure(error, ACTION_NAMES[kind][run ? 'start' : 'stop']) }))
      reloadRef.current()
    } finally {
      busyRef.current[kind] = false
      setPending((prev) => ({ ...prev, [kind]: false }))
    }
  }, [])

  const dismissError = useCallback((kind: OutputKind) => setErrors((prev) => ({ ...prev, [kind]: null })), [])
  const retry = useCallback(() => {
    setLoadError(null)
    reloadRef.current()
  }, [])

  return { outputs, loadError, pending, errors, setRunning, dismissError, retry }
}
