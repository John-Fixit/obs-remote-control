import { Spinner } from './Spinner'

export type SceneRole = 'program' | 'preview' | null

interface SceneButtonProps {
  name: string
  role: SceneRole
  isPending: boolean
  disabled: boolean
  onSelect: (name: string) => void
}

const ROLE_STYLES: Record<'program' | 'preview' | 'idle', string> = {
  program: 'border-live-400 bg-live-950 shadow-[0_0_0_1px] shadow-live-400',
  preview: 'border-preview-400 bg-preview-950 shadow-[0_0_0_1px] shadow-preview-400',
  idle: 'border-ink-800 bg-ink-900 hover:border-ink-700 hover:bg-ink-850',
}

export function SceneButton({ name, role, isPending, disabled, onSelect }: SceneButtonProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(name)}
      disabled={disabled}
      aria-busy={isPending || undefined}
      className={`relative flex min-h-28 w-full flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition outline-none focus-visible:ring-4 focus-visible:ring-signal-400/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none ${ROLE_STYLES[role ?? 'idle']}`}
    >
      <span className="flex h-6 items-center justify-between gap-2">
        {role === 'program' && (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-live-400 px-2 py-0.5 text-xs font-bold tracking-wider text-white">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-white" />
            LIVE
          </span>
        )}
        {role === 'preview' && (
          <span className="rounded-md bg-preview-400 px-2 py-0.5 text-xs font-bold tracking-wider text-ink-950">PREVIEW</span>
        )}
        {isPending && (
          <span className="ml-auto text-ink-300">
            <Spinner />
            <span className="sr-only">Switching</span>
          </span>
        )}
      </span>
      <span className="line-clamp-3 text-base leading-snug sm:text-lg font-semibold wrap-break-word hyphens-auto text-ink-100">{name}</span>
    </button>
  )
}
