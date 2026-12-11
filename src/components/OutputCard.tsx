import type { OutputKind, OutputPhase, OutputStatus } from '../hooks/useOutputStatus'
import { formatDroppedFrames, formatDuration } from '../lib/format'
import type { Notice } from '../lib/obsErrors'
import { ErrorMessage } from './ErrorMessage'
import { Spinner } from './Spinner'

interface OutputCardProps {
  kind: OutputKind
  status: OutputStatus
  isPending: boolean
  disabled: boolean
  error: Notice | null
  onRequest: (kind: OutputKind, run: boolean) => void
  onDismissError: (kind: OutputKind) => void
}

const TITLES: Record<OutputKind, string> = { stream: 'Stream', record: 'Recording' }
const BUTTON_LABELS: Record<OutputKind, { start: string; stop: string }> = {
  stream: { start: 'Start stream', stop: 'Stop stream' },
  record: { start: 'Start recording', stop: 'Stop recording' },
}

function badge(kind: OutputKind, phase: OutputPhase): { label: string; style: string; dot?: boolean } {
  switch (phase) {
    case 'live':
      return { label: kind === 'stream' ? 'LIVE' : 'REC', style: 'bg-live-400 text-white', dot: true }
    case 'starting':
      return { label: 'Starting…', style: 'bg-caution-950 text-caution-300' }
    case 'stopping':
      return { label: 'Stopping…', style: 'bg-caution-950 text-caution-300' }
    case 'reconnecting':
      return { label: 'Reconnecting', style: 'bg-caution-950 text-caution-300' }
    case 'paused':
      return { label: 'Paused', style: 'bg-caution-950 text-caution-300' }
    case 'stopped':
      return { label: 'Off', style: 'bg-ink-800 text-ink-300' }
  }
}

export function OutputCard({ kind, status, isPending, disabled, error, onRequest, onDismissError }: OutputCardProps) {
  const { phase } = status
  const isRunning = phase !== 'stopped'
  const isChanging = phase === 'starting' || phase === 'stopping'
  const { label, style, dot } = badge(kind, phase)
  const droppedShare = status.totalFrames ? (status.droppedFrames ?? 0) / status.totalFrames : 0

  return (
    <article
      aria-labelledby={`${kind}-title`}
      className={`rounded-2xl border p-5 transition-colors motion-reduce:transition-none ${
        phase === 'live' ? 'border-live-400/60 bg-live-950' : 'border-ink-800 bg-ink-900'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id={`${kind}-title`} className="text-lg font-semibold">
          {TITLES[kind]}
        </h3>
        <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-bold tracking-wider ${style}`}>
          {dot && <span aria-hidden="true" className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" />}
          {label}
        </span>
      </div>

      <p className={`mt-3 font-mono text-4xl font-medium tabular-nums ${isRunning ? 'text-ink-100' : 'text-ink-500'}`}>
        {isRunning && <span className="sr-only">Running for </span>}
        {formatDuration(status.durationMs)}
      </p>

      <p className="mt-1 h-5 text-sm text-ink-300">
        {kind === 'stream' &&
          (isRunning && status.droppedFrames !== null && status.totalFrames !== null ? (
            <>
              Dropped frames{' '}
              <span className={`font-medium tabular-nums ${droppedShare > 0.01 ? 'text-caution-300' : 'text-ink-100'}`}>
                {formatDroppedFrames(status.droppedFrames, status.totalFrames)}
              </span>
            </>
          ) : (
            'Not live'
          ))}
        {kind === 'record' && (isRunning ? 'Saving on the laptop' : 'Saves on the laptop')}
      </p>

      <button
        type="button"
        onClick={() => onRequest(kind, !isRunning)}
        disabled={disabled || isPending || isChanging}
        className={`mt-5 flex h-16 w-full items-center justify-center gap-3 rounded-2xl text-lg font-semibold transition outline-none focus-visible:ring-4 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none ${
          isRunning
            ? 'border border-live-400/70 text-live-400 hover:bg-live-400/10 focus-visible:ring-live-400/30'
            : 'bg-ink-100 text-ink-950 hover:bg-white focus-visible:ring-signal-400/40'
        }`}
      >
        {(isPending || isChanging) && <Spinner />}
        {BUTTON_LABELS[kind][isRunning ? 'stop' : 'start']}
      </button>

      {error && (
        <div className="mt-4">
          <ErrorMessage notice={error} onDismiss={() => onDismissError(kind)} />
        </div>
      )}
    </article>
  )
}
