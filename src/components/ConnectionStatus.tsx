import type { ConnectionState } from '../lib/connection'

const LABELS: Record<ConnectionState['status'], string> = {
  disconnected: 'Not connected',
  connecting: 'Connecting...',
  connected: 'Connected',
  reconnecting: 'Reconnecting...',
}

const DOT_STYLES: Record<ConnectionState['status'], string> = {
  disconnected: 'bg-ink-500',
  connecting: 'bg-caution-300 motion-safe:animate-pulse',
  connected: 'bg-signal-400',
  reconnecting: 'bg-caution-300 motion-safe:animate-pulse',
}

interface ConnectionStatusProps {
  state: ConnectionState
}

export function ConnectionStatus({ state }: ConnectionStatusProps) {
  return (
    <p
      role="status"
      className="inline-flex items-center gap-2 rounded-full border border-ink-800 bg-ink-900 px-3 py-1.5 text-sm text-ink-300"
    >
      <span aria-hidden="true" className={`size-2 rounded-full ${DOT_STYLES[state.status]}`} />
      {LABELS[state.status]}
    </p>
  )
}
