import { useState } from 'react'
import { useObsConnection } from '../hooks/useObsConnection'
import { useOutputStatus } from '../hooks/useOutputStatus'
import { useWakeLock } from '../hooks/useWakeLock'
import { AppHeader } from './AppHeader'
import { AudioPanel } from './AudioPanel'
import { ConfirmDialog, type ConfirmRequest } from './ConfirmDialog'
import { OnAirBar } from './OnAirBar'
import { OutputsPanel } from './OutputsPanel'
import { ReconnectBanner } from './ReconnectBanner'
import { ScenesPanel } from './ScenesPanel'
import { ScreenAwakeNote } from './ScreenAwakeNote'

const DISCONNECT_QUESTION: ConfirmRequest = {
  title: 'Disconnect from OBS?',
  message: 'This phone stops controlling OBS and will not reconnect by itself. OBS keeps running on the laptop, and the stream and recording carry on.',
  confirmLabel: 'Disconnect',
}

// Matches the duration-300 expand transition in ControlSection.
const SECTION_EXPAND_MS = 320

export function ConnectedScreen() {
  const { state, disconnect, retryNow } = useObsConnection()
  const outputControls = useOutputStatus()
  // Accordion: at most one of the minor control sections is open.
  // A stray tap must not end the connection mid-service, so Disconnect and Stop ask first.
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false)
  const [openSection, setOpenSection] = useState<'audio' | 'outputs' | null>(null)
  // Reconnecting counts as connected: the screen must not lock while the app is trying to get back.
  const wakeLock = useWakeLock(state.status === 'connected' || state.status === 'reconnecting')
  if (state.status !== 'connected' && state.status !== 'reconnecting') return null

  const isReconnecting = state.status === 'reconnecting'
  const toggle = (section: 'audio' | 'outputs') => setOpenSection((current) => (current === section ? null : section))

  function showOutputs() {
    setOpenSection('outputs')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Scroll once the section has expanded (300ms), or the page may not yet be tall enough to reach it.
    setTimeout(
      () => document.getElementById('outputs')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }),
      reduceMotion ? 0 : SECTION_EXPAND_MS,
    )
  }

  return (
    <div className="mx-auto w-full max-w-5xl motion-safe:animate-fade-in">
      <AppHeader state={state} />


      <OnAirBar outputs={outputControls.outputs} onShowControls={showOutputs} />

      <ScenesPanel disabled={isReconnecting} />

      <div className="mt-12 space-y-3">
        <AudioPanel disabled={isReconnecting} open={openSection === 'audio'} onToggle={() => toggle('audio')} />
        <OutputsPanel controls={outputControls} disabled={isReconnecting} open={openSection === 'outputs'} onToggle={() => toggle('outputs')} />
      </div>

      <footer className="mt-12 flex flex-col gap-4 border-t border-ink-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-ink-500">
            OBS at <span className="font-mono text-ink-300">{state.address}</span> · WebSocket v{state.obsWebSocketVersion}
          </p>
          <ScreenAwakeNote status={wakeLock} />
        </div>
        <button
          type="button"
          onClick={() => setConfirmingDisconnect(true)}
          className="h-16 rounded-2xl border border-ink-700 px-6 text-lg font-medium text-ink-100 outline-none hover:bg-ink-900 focus-visible:ring-4 focus-visible:ring-signal-400/30"
        >
          Disconnect
        </button>
      </footer>

      <ConfirmDialog
        request={confirmingDisconnect ? DISCONNECT_QUESTION : null}
        onConfirm={() => {
          setConfirmingDisconnect(false)
          disconnect()
        }}
        onCancel={() => setConfirmingDisconnect(false)}
      />

      {isReconnecting && (
        <>
          {/* Room at the end of the page so the pinned banner never covers the last controls. */}
          <div aria-hidden="true" className="h-64" />
          <ReconnectBanner state={state} onRetryNow={retryNow} onStop={() => setConfirmingDisconnect(true)} />
        </>
      )}
    </div>
  )
}
