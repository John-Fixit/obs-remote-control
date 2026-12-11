import type { TBarAction } from '../hooks/useStuckTransition'
import type { Notice } from '../lib/obsErrors'
import { ErrorMessage } from './ErrorMessage'
import { Spinner } from './Spinner'

interface StuckTransitionWarningProps {
  pendingAction: TBarAction | null
  error: Notice | null
  /** True while reconnecting. */
  disabled: boolean
  onRequest: (action: TBarAction) => void
  onDismissError: () => void
}

export function StuckTransitionWarning({ pendingAction, error, disabled, onRequest, onDismissError }: StuckTransitionWarningProps) {
  const busy = pendingAction !== null

  return (
    <div role="alert" className="rounded-2xl border border-caution-400/40 bg-caution-950 p-4 motion-safe:animate-fade-in">
      <p className="flex items-center gap-2 font-semibold text-caution-300">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        </svg>
        Transition stopped halfway
      </p>
      <p className="mt-1 text-sm text-ink-100">
        The transition slider on the laptop was left in the middle, so Live is showing a mix of two scenes. New transitions are
        blocked until it is finished or undone.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onRequest('undo')}
          disabled={disabled || busy}
          className="flex h-16 items-center justify-center gap-2 rounded-2xl border border-ink-700 text-base font-semibold text-ink-100 outline-none hover:bg-ink-900 focus-visible:ring-4 focus-visible:ring-signal-400/30 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pendingAction === 'undo' && <Spinner />}
          Undo
        </button>
        <button
          type="button"
          onClick={() => onRequest('finish')}
          disabled={disabled || busy}
          className="flex h-16 items-center justify-center gap-2 rounded-2xl bg-caution-300 text-base font-semibold text-ink-950 outline-none hover:bg-caution-400 focus-visible:ring-4 focus-visible:ring-caution-300/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pendingAction === 'finish' && <Spinner />}
          Finish
        </button>
      </div>

      {error && (
        <div className="mt-3">
          <ErrorMessage notice={error} onDismiss={onDismissError} />
        </div>
      )}
    </div>
  )
}
