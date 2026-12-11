import { useState, type ReactNode } from 'react'
import type { OutputKind, useOutputStatus } from '../hooks/useOutputStatus'
import { formatDuration } from '../lib/format'
import { ConfirmDialog, type ConfirmRequest } from './ConfirmDialog'
import { ControlSection } from './ControlSection'
import { ErrorMessage } from './ErrorMessage'
import { OutputCard } from './OutputCard'

type OutputControls = ReturnType<typeof useOutputStatus>

interface OutputsPanelProps {
  controls: OutputControls
  /** True while reconnecting. */
  disabled: boolean
  open: boolean
  onToggle: () => void
}

const QUESTIONS: Record<OutputKind, Record<'start' | 'stop', ConfirmRequest>> = {
  stream: {
    start: { title: 'Start the live stream?', message: 'Everyone watching online will see the Live picture.', confirmLabel: 'Start stream' },
    stop: { title: 'Stop the live stream?', message: 'The broadcast ends for everyone watching online.', confirmLabel: 'Stop stream' },
  },
  record: {
    start: { title: 'Start recording?', message: 'OBS records the Live picture to a file on the laptop.', confirmLabel: 'Start recording' },
    stop: { title: 'Stop recording?', message: 'OBS finishes the file and saves it on the laptop.', confirmLabel: 'Stop recording' },
  },
}

export function OutputsPanel({ controls, disabled, open, onToggle }: OutputsPanelProps) {
  const { outputs, loadError, pending, errors, setRunning, dismissError, retry } = controls
  const [confirming, setConfirming] = useState<{ kind: OutputKind; run: boolean } | null>(null)

  // If OBS changes on its own (e.g. someone presses Start on the laptop), the question no longer applies.
  const phase = confirming && outputs ? outputs[confirming.kind].phase : null
  const stillApplies = confirming !== null && open && !disabled && (confirming.run ? phase === 'stopped' : phase !== 'stopped' && phase !== null)
  const request = stillApplies ? QUESTIONS[confirming.kind][confirming.run ? 'start' : 'stop'] : null

  function confirm() {
    if (!confirming) return
    void setRunning(confirming.kind, confirming.run)
    setConfirming(null)
  }

  let summary: ReactNode = loadError && !outputs ? <span className="font-semibold text-alert-400">Needs attention</span> : 'Loading…'
  if (outputs) {
    const describe = (kind: OutputKind, name: string) => {
      const status = outputs[kind]
      if (status.phase === 'stopped') return <span>{name} off</span>
      if (status.phase === 'live')
        return (
          <span className="font-semibold text-live-400">
            {kind === 'stream' ? 'LIVE' : 'REC'} <span className="font-mono tabular-nums">{formatDuration(status.durationMs)}</span>
          </span>
        )
      return <span className="font-semibold text-caution-300">{name} {status.phase}</span>
    }
    summary =
      errors.stream || errors.record ? (
        <span className="font-semibold text-alert-400">Needs attention</span>
      ) : (
        <>
          {describe('stream', 'Stream')} · {describe('record', 'Recording')}
        </>
      )
  }

  return (
    <>
      <ControlSection id="outputs" title="Stream & record" summary={summary} open={open} onToggle={onToggle}>
        {!outputs && loadError && (
          <div className="space-y-4">
            <ErrorMessage notice={loadError} />
            <button
              type="button"
              onClick={retry}
              className="h-16 w-full rounded-2xl border border-ink-700 text-lg font-medium text-ink-100 outline-none hover:bg-ink-900 focus-visible:ring-4 focus-visible:ring-signal-400/30"
            >
              Try again
            </button>
          </div>
        )}

        {!outputs && !loadError && (
          <div aria-label="Loading stream and recording status" aria-busy="true" className="grid gap-3 sm:grid-cols-2">
            <div className="h-52 rounded-2xl bg-ink-900 motion-safe:animate-pulse" />
            <div className="h-52 rounded-2xl bg-ink-900 motion-safe:animate-pulse" />
          </div>
        )}

        {outputs && (
          <div className="grid items-start gap-3 sm:grid-cols-2">
            {(['stream', 'record'] as const).map((kind) => (
              <OutputCard
                key={kind}
                kind={kind}
                status={outputs[kind]}
                isPending={pending[kind]}
                disabled={disabled}
                error={errors[kind]}
                onRequest={(target, run) => setConfirming({ kind: target, run })}
                onDismissError={dismissError}
              />
            ))}
          </div>
        )}
      </ControlSection>

      {/* Outside the section: a collapsed section is inert, and the dialog must never inherit that. */}
      <ConfirmDialog request={request} onConfirm={confirm} onCancel={() => setConfirming(null)} />
    </>
  )
}
