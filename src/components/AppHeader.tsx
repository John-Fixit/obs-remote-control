import type { ConnectionState } from '../lib/connection'
import { ConnectionStatus } from './ConnectionStatus'

interface AppHeaderProps {
  state: ConnectionState
}

export function AppHeader({ state }: AppHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <svg aria-hidden="true" viewBox="0 0 32 32" className="size-9">
          <rect width="32" height="32" rx="9" className="fill-ink-850" />
          <circle cx="16" cy="16" r="8.5" fill="none" strokeWidth="2.5" className="stroke-signal-400" />
          <circle cx="16" cy="16" r="3.25" className="fill-signal-400" />
        </svg>
        <span className="text-lg font-semibold tracking-tight">OBS Remote</span>
      </div>
      <ConnectionStatus state={state} />
    </header>
  )
}
