import type { ReactNode } from 'react'
import { useAudio } from '../hooks/useAudio'
import { AudioToggle } from './AudioToggle'
import { ControlSection } from './ControlSection'
import { ErrorMessage } from './ErrorMessage'

interface AudioPanelProps {
  /** True while reconnecting: the last known state stays visible but cannot be changed. */
  disabled: boolean
  open: boolean
  onToggle: () => void
}

export function AudioPanel({ disabled, open, onToggle }: AudioPanelProps) {
  const { inputs, loadError, pendingInputs, actionError, setMuted, retry, dismissActionError } = useAudio()

  const muted = inputs?.filter((input) => input.muted) ?? []
  let summary: ReactNode = 'Loading…'
  if (actionError || (!inputs && loadError)) summary = <span className="font-semibold text-alert-400">Needs attention</span>
  else if (inputs && inputs.length === 0) summary = 'No audio sources'
  else if (inputs && muted.length === 0) summary = 'All on'
  else if (inputs)
    summary = (
      <span className="font-semibold text-live-400">
        {muted.length === 1 ? `${muted[0].name} muted` : `${muted.length} of ${inputs.length} muted`}
      </span>
    )

  return (
    <ControlSection id="audio" title="Audio" summary={summary} open={open} onToggle={onToggle}>
      {!inputs && loadError && (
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

      {!inputs && !loadError && (
        <ul aria-label="Loading audio sources" aria-busy="true" className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((index) => (
            <li key={index} className="h-16 rounded-2xl bg-ink-900 motion-safe:animate-pulse" />
          ))}
        </ul>
      )}

      {inputs && inputs.length === 0 && (
        <p className="rounded-2xl border border-dashed border-ink-700 p-6 text-center text-ink-300">
          OBS has no audio sources. Add a microphone or desktop audio on the laptop and it will appear here.
        </p>
      )}

      {actionError && (
        <div className="mb-4">
          <ErrorMessage notice={actionError} onDismiss={dismissActionError} />
        </div>
      )}

      {inputs && inputs.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {inputs.map((input) => (
            <li key={input.name}>
              <AudioToggle input={input} isPending={pendingInputs.has(input.name)} disabled={disabled} onSetMuted={setMuted} />
            </li>
          ))}
        </ul>
      )}
    </ControlSection>
  )
}
