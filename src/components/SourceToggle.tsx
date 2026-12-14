import type { SceneSource } from '../lib/sceneItems'
import { Spinner } from './Spinner'

const KIND_LABELS: Record<SceneSource['kind'], string> = { source: '', group: 'Group · ', scene: 'Scene · ' }

interface SourceToggleProps {
  source: SceneSource
  isPending: boolean
  disabled: boolean
  onSetVisible: (source: SceneSource, visible: boolean) => void
}

export function SourceToggle({ source, isPending, disabled, onSetVisible }: SourceToggleProps) {
  const { name, visible, kind } = source
  return (
    <button
      type="button"
      role="switch"
      onClick={() => onSetVisible(source, !visible)}
      disabled={disabled}
      aria-checked={visible}
      aria-busy={isPending || undefined}
      aria-label={`Show ${name}`}
      className="flex min-h-16 w-full items-center gap-4 rounded-2xl border border-ink-800 bg-ink-850 px-4 py-3 text-left transition outline-none hover:border-ink-700 focus-visible:ring-4 focus-visible:ring-signal-400/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none"
    >
      <span
        aria-hidden="true"
        className={`grid size-10 shrink-0 place-items-center rounded-full ${visible ? 'bg-signal-900 text-signal-300' : 'bg-ink-800 text-ink-300'}`}
      >
        {isPending ? <Spinner /> : visible ? <EyeIcon /> : <EyeOffIcon />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`line-clamp-2 font-semibold wrap-break-word ${visible ? 'text-ink-100' : 'text-ink-300'}`}>{name}</span>
        <span aria-hidden="true" className="block text-sm text-ink-300">
          {KIND_LABELS[kind]}
          {visible ? 'Showing' : 'Hidden'}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`flex h-8 w-14 shrink-0 items-center rounded-full border p-1 transition-colors motion-reduce:transition-none ${
          visible ? 'border-signal-400 bg-signal-400' : 'border-ink-500 bg-ink-900'
        }`}
      >
        <span
          className={`size-5.5 rounded-full transition-transform motion-reduce:transition-none ${visible ? 'translate-x-6 bg-ink-950' : 'bg-ink-300'}`}
        />
      </span>
    </button>
  )
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.9 5.2A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.8 3.7M6.3 6.3A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 5.7-1.7M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </svg>
  )
}
