import { Spinner } from './Spinner'

interface TransitionBarProps {
  previewScene: string | null
  programScene: string | null
  isTransitioning: boolean
  disabled: boolean
  onTransition: () => void
}

export function TransitionBar({ previewScene, programScene, isTransitioning, disabled, onTransition }: TransitionBarProps) {
  return (
    <div>
      <p className="mb-3 flex items-center gap-2 text-sm text-ink-300">
        <span className="min-w-0 truncate">
          <span className="font-semibold text-preview-400">Preview</span> {previewScene ?? '—'}
        </span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14m-5-5 5 5-5 5" />
        </svg>
        <span className="min-w-0 truncate">
          <span className="font-semibold text-live-400">Live</span> {programScene ?? '—'}
        </span>
      </p>
      <button
        type="button"
        onClick={onTransition}
        disabled={disabled || isTransitioning}
        className="flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-signal-400 text-lg font-semibold text-ink-950 transition outline-none hover:bg-signal-300 focus-visible:ring-4 focus-visible:ring-signal-400/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
      >
        {isTransitioning && <Spinner />}
        Transition to live
      </button>
    </div>
  )
}
