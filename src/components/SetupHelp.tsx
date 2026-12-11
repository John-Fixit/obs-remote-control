const STEPS = [
  'On the OBS laptop, open OBS.',
  'Go to Tools → WebSocket Server Settings.',
  'Tick “Enable WebSocket server”.',
  'Click “Show Connect Info”. Use the Server IP, Port and Password shown there.',
]

export function SetupHelp() {
  return (
    <details className="group rounded-3xl border border-ink-800 bg-ink-900/70">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-3xl px-6 py-4 text-lg font-semibold outline-none focus-visible:ring-4 focus-visible:ring-signal-400/30 [&::-webkit-details-marker]:hidden">
        Where do I find the IP and password?
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 shrink-0 text-ink-300 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <ol className="space-y-3 px-6 pb-6 text-ink-300">
        {STEPS.map((step, index) => (
          <li key={step} className="flex gap-3">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-full bg-ink-800 text-sm font-semibold text-ink-100"
            >
              {index + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
    </details>
  )
}
