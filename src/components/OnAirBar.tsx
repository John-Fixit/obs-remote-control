import type { OutputKind, OutputStatus } from '../hooks/useOutputStatus'
import { formatDuration } from '../lib/format'

interface OnAirBarProps {
  outputs: Record<OutputKind, OutputStatus> | null
  /** Opens the Stream & record section and scrolls to it. */
  onShowControls: () => void
}

const LABELS: Record<OutputKind, string> = { stream: 'LIVE', record: 'REC' }
const PHASE_NOTES: Partial<Record<OutputStatus['phase'], string>> = {
  starting: 'starting…',
  stopping: 'stopping…',
  reconnecting: 'reconnecting',
  paused: 'paused',
}

/** Always-visible summary near the top while streaming or recording; the controls are further down. */
export function OnAirBar({ outputs, onShowControls }: OnAirBarProps) {
  if (!outputs) return null
  const running = (['stream', 'record'] as const).filter((kind) => outputs[kind].phase !== 'stopped')
  if (running.length === 0) return null

  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {running.map((kind) => {
        const { phase, durationMs } = outputs[kind]
        const note = PHASE_NOTES[phase]
        return (
          <button
            type="button"
            key={kind}
            onClick={onShowControls}
            aria-label={`${kind === 'stream' ? 'Stream' : 'Recording'}: ${note ?? formatDuration(durationMs)}. Show stream and record controls`}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-signal-400/30 ${
              phase === 'live' ? 'bg-live-400 text-white' : 'bg-caution-950 text-caution-300'
            }`}
          >
            <span aria-hidden="true" className={`size-2 rounded-full bg-current ${phase === 'live' ? 'motion-safe:animate-pulse' : ''}`} />
            <span className="tracking-wider">{LABELS[kind]}</span>
            <span className="font-mono tabular-nums">{note ?? formatDuration(durationMs)}</span>
          </button>
        )
      })}
    </div>
  )
}
