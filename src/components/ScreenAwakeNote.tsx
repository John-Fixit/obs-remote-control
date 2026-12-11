import type { WakeLockStatus } from '../hooks/useWakeLock'

interface ScreenAwakeNoteProps {
  status: WakeLockStatus
}

export function ScreenAwakeNote({ status }: ScreenAwakeNoteProps) {
  if (status === 'on') {
    return (
      <p className="flex items-center gap-2 text-sm text-ink-500">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-signal-400" />
        Screen stays on while connected
      </p>
    )
  }
  if (status === 'off') return null
  return (
    <p role="status" className="rounded-xl border border-caution-400/30 bg-caution-950 px-4 py-3 text-sm text-caution-300">
      {status === 'refused'
        ? 'The phone would not keep the screen on (battery saver may be on). Turn battery saver off, or set the screen timeout to 10 minutes or more.'
        : 'This browser cannot keep the screen on. Set the phone’s screen timeout to 10 minutes or more so it does not lock during the service.'}
    </p>
  )
}
