import type { Notice } from '../lib/obsErrors'

interface ErrorMessageProps {
  notice: Notice
  onDismiss?: () => void
}

export function ErrorMessage({ notice, onDismiss }: ErrorMessageProps) {
  return (
    <div role="alert" className="rounded-2xl border border-alert-400/40 bg-alert-950 p-5 motion-safe:animate-fade-in">
      <div className="flex items-start gap-3">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0 text-alert-400">
          <path
            fill="currentColor"
            d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 5a1.25 1.25 0 0 1 1.25 1.25v4.5a1.25 1.25 0 1 1-2.5 0v-4.5A1.25 1.25 0 0 1 12 7Zm0 10.5A1.5 1.5 0 1 1 12 14.5a1.5 1.5 0 0 1 0 3Z"
          />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold text-ink-100">{notice.title}</p>
          <p className="mt-1 text-ink-300">{notice.message}</p>
          {notice.tips.length > 0 && (
            <ul className="mt-3 space-y-2 text-sm text-ink-300">
              {notice.tips.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-alert-400" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            className="-mt-3 -mr-3 grid size-16 shrink-0 place-items-center rounded-xl text-ink-300 outline-none hover:bg-ink-900/50 focus-visible:ring-4 focus-visible:ring-signal-400/30"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
