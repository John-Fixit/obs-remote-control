import { PERMISSION_FIX_TIP } from '../lib/obsErrors'

export function LocalNetworkNotice() {
  return (
    <section aria-labelledby="lna-title" className="rounded-3xl border border-ink-800 bg-ink-900/70 p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-signal-900 text-signal-300">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M2.5 8.5a14 14 0 0 1 19 0" />
            <path d="M5.5 12a9.5 9.5 0 0 1 13 0" />
            <path d="M8.75 15.5a4.75 4.75 0 0 1 6.5 0" />
            <circle cx="12" cy="19" r="1" fill="currentColor" />
          </svg>
        </span>
        <h2 id="lna-title" className="text-lg font-semibold">
          Why Chrome asks about your local network
        </h2>
      </div>

      <div className="mt-4 space-y-3 text-ink-300">
        <p>
          This page loads from the internet, but OBS runs on a laptop in this building. The first time you connect,
          Chrome asks whether this page may talk to devices on your Wi-Fi. <strong className="text-ink-100">Tap Allow.</strong>
        </p>
        <p>Your phone talks straight to the laptop over the Wi-Fi. Nothing is sent to the internet.</p>
        <p className="text-sm">
          <span className="font-medium text-ink-100">Tapped Block by mistake?</span> {PERMISSION_FIX_TIP}
        </p>
      </div>
    </section>
  )
}
