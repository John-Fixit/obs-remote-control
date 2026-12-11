import { useSecondsUntil } from '../hooks/useSecondsUntil'
import type { ConnectionState } from '../lib/connection'
import { Spinner } from './Spinner'

interface ReconnectBannerProps {
  state: Extract<ConnectionState, { status: 'reconnecting' }>
  onRetryNow: () => void
  onStop: () => void
}

export function ReconnectBanner({ state, onRetryNow, onStop }: ReconnectBannerProps) {
  const secondsLeft = useSecondsUntil(state.nextRetryAt)
  const isTrying = state.nextRetryAt === null

  return (
    // Pinned to the bottom of the screen, where a thumb reaches Try now and Stop.
    <section
      aria-labelledby="reconnect-title"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-caution-400/40 bg-caution-950/95 px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1rem)] shadow-[0_-12px_32px_-8px_rgb(0_0_0/0.6)] backdrop-blur-lg motion-safe:animate-fade-in sm:inset-x-auto sm:right-1/2 sm:bottom-4 sm:w-[min(40rem,calc(100%-4rem))] sm:translate-x-1/2 sm:rounded-2xl sm:border sm:px-6 sm:pb-5"
    >
      <div role="alert">
        <h2 id="reconnect-title" className="flex items-center gap-3 text-lg font-semibold text-caution-300">
          <Spinner />
          Reconnecting to OBS
        </h2>
        <p className="mt-1 text-sm text-ink-100">{state.reason.message}</p>
      </div>
      <p className="mt-1 text-sm text-ink-300">
        {isTrying || secondsLeft === null ? 'Trying now…' : `Trying again in ${secondsLeft}s`}
        {state.attempt > 0 && ` · attempt ${isTrying ? state.attempt : state.attempt + 1}`}
        {' · '}controls are paused
      </p>

      {state.reason.tips.length > 0 && (
        <details className="group mt-1 text-sm text-ink-300">
          <summary className="inline-flex min-h-16 cursor-pointer list-none items-center gap-1 font-medium text-caution-300 outline-none focus-visible:underline [&::-webkit-details-marker]:hidden">
            What to check
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <ul className="mt-1 space-y-1.5">
            {state.reason.tips.map((tip) => (
              <li key={tip} className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-caution-400" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-2 flex gap-3">
        <button
          type="button"
          onClick={onRetryNow}
          disabled={isTrying}
          className="flex h-16 flex-1 items-center justify-center rounded-2xl bg-caution-300 text-lg font-semibold text-ink-950 transition outline-none hover:bg-caution-400 focus-visible:ring-4 focus-visible:ring-caution-300/40 active:scale-[0.99] disabled:opacity-60 motion-reduce:transition-none"
        >
          {isTrying ? 'Trying…' : 'Try now'}
        </button>
        <button
          type="button"
          onClick={onStop}
          className="h-16 rounded-2xl border border-ink-700 px-6 text-lg font-medium text-ink-100 outline-none hover:bg-ink-900 focus-visible:ring-4 focus-visible:ring-signal-400/30"
        >
          Stop
        </button>
      </div>
    </section>
  )
}
