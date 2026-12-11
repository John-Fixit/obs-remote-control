import type { AudioInput } from '../hooks/useAudio'
import { Spinner } from './Spinner'

interface AudioToggleProps {
  input: AudioInput
  isPending: boolean
  disabled: boolean
  onSetMuted: (inputName: string, muted: boolean) => void
}

export function AudioToggle({ input, isPending, disabled, onSetMuted }: AudioToggleProps) {
  const { name, muted } = input
  return (
    <button
      type="button"
      onClick={() => onSetMuted(name, !muted)}
      disabled={disabled}
      aria-pressed={muted}
      aria-busy={isPending || undefined}
      aria-label={`Mute ${name}`}
      className={`flex min-h-16 w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition outline-none focus-visible:ring-4 focus-visible:ring-signal-400/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none ${
        muted ? 'border-live-400/60 bg-live-950' : 'border-ink-800 bg-ink-900 hover:border-ink-700 hover:bg-ink-850'
      }`}
    >
      <span
        aria-hidden="true"
        className={`grid size-10 shrink-0 place-items-center rounded-full ${muted ? 'bg-live-400 text-white' : 'bg-preview-950 text-preview-400'}`}
      >
        {isPending ? <Spinner /> : muted ? <MicOffIcon /> : <MicIcon />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-ink-100">{name}</span>
        <span aria-hidden="true" className={`block text-sm ${muted ? 'font-semibold text-live-400' : 'text-ink-300'}`}>
          {muted ? 'Muted · tap to unmute' : 'On · tap to mute'}
        </span>
      </span>
    </button>
  )
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  )
}

function MicOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 9.3V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.9 2.3M5 11a7 7 0 0 0 11.3 5.5M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18" />
    </svg>
  )
}
