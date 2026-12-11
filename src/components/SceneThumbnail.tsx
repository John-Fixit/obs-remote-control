import type { ThumbnailFrame } from '../hooks/useSceneThumbnails'
import type { Notice } from '../lib/obsErrors'
import type { ThumbnailKind } from '../lib/storage'
import { Spinner } from './Spinner'

interface SceneThumbnailProps {
  kind: ThumbnailKind
  sceneName: string | null
  shown: boolean
  onShownChange: (kind: ThumbnailKind, shown: boolean) => void
  frame: ThumbnailFrame | undefined
  error: Notice | null
  /** True while reconnecting: the last image stays, dimmed. */
  paused: boolean
}

const KIND_NAMES: Record<ThumbnailKind, string> = { preview: 'preview', program: 'live' }

export function SceneThumbnail({ kind, sceneName, shown, onShownChange, frame, error, paused }: SceneThumbnailProps) {
  const isStale = frame !== undefined && frame.sceneName !== sceneName

  return (
    <div
      className={`min-w-0 overflow-hidden rounded-2xl border ${shown ? 'border-ink-800 bg-ink-900' : 'border-dashed border-ink-700'}`}
    >
      <button
        type="button"
        onClick={() => onShownChange(kind, !shown)}
        aria-pressed={shown}
        aria-label={`${shown ? 'Hide' : 'Show'} the ${KIND_NAMES[kind]} picture`}
        className="flex h-16 w-full items-center justify-between gap-1 px-2.5 text-ink-300 outline-none hover:bg-ink-850 hover:text-ink-100 focus-visible:ring-4 focus-visible:ring-signal-400/30 focus-visible:ring-inset sm:px-4"
      >
        {kind === 'program' ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-live-400 px-2 py-0.5 text-xs font-bold tracking-wider text-white">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-white" />
            LIVE
          </span>
        ) : (
          <span className="shrink-0 rounded-md bg-preview-400 px-2 py-0.5 text-xs font-bold tracking-wider text-ink-950">PREVIEW</span>
        )}
        <span className="flex items-center gap-1 text-sm font-medium">
          {shown ? <EyeOffIcon /> : <EyeIcon />}
          <span aria-hidden="true">{shown ? 'Hide' : 'Show'}</span>
        </span>
      </button>

      {shown && (
        <div className="relative aspect-video bg-black">
          {frame && (
            <img
              src={frame.imageData}
              alt={`${KIND_NAMES[kind] === 'live' ? 'Live' : 'Preview'} picture of “${frame.sceneName}”`}
              className={`size-full object-contain transition-opacity motion-reduce:transition-none ${paused || isStale ? 'opacity-40' : ''}`}
            />
          )}

          {!frame && !paused && sceneName && (
            <span className="absolute inset-0 grid place-items-center text-ink-500">
              <Spinner />
              <span className="sr-only">Loading picture</span>
            </span>
          )}

          {!sceneName && <span className="absolute inset-0 grid place-items-center text-xs text-ink-500">No scene</span>}

          {isStale && !paused && (
            <span className="absolute top-2 right-2 rounded-full bg-ink-950/80 p-1.5 text-ink-100">
              <Spinner />
              <span className="sr-only">Loading the new scene</span>
            </span>
          )}

          {sceneName && !error && (
            <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-ink-950/90 to-transparent px-3 pt-5 pb-1.5 text-xs font-medium text-ink-100 sm:text-sm">
              {sceneName}
            </span>
          )}

          {paused && (
            <span className="absolute inset-0 grid place-items-center p-2">
              <span className="rounded-full bg-ink-950/90 px-3 py-1.5 text-xs font-medium text-caution-300 backdrop-blur-sm">Paused</span>
            </span>
          )}

          {/* Over the image, not below it, so an error never moves the scene buttons. */}
          {error && !paused && (
            <div role="alert" className="absolute inset-x-0 bottom-0 max-h-full overflow-hidden bg-alert-950/95 px-3 py-2 text-xs backdrop-blur-sm sm:text-sm">
              <p className="font-semibold text-ink-100">{error.title}</p>
              <p className="mt-0.5 line-clamp-2 text-ink-300">{error.message}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function EyeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.6 3.5M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </svg>
  )
}
