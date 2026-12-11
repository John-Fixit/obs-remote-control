import type { SceneLayout } from '../lib/storage'
import { Spinner } from './Spinner'

export type SceneRole = 'program' | 'preview' | null

interface SceneButtonProps {
  name: string
  role: SceneRole
  layout: SceneLayout
  isPending: boolean
  disabled: boolean
  onSelect: (name: string) => void
}

const ROLE_STYLES: Record<'program' | 'preview' | 'idle', string> = {
  program: 'border-live-400 bg-live-950 shadow-[0_0_0_1px] shadow-live-400',
  preview: 'border-preview-400 bg-preview-950 shadow-[0_0_0_1px] shadow-preview-400',
  idle: 'border-ink-800 bg-ink-900 hover:border-ink-700 hover:bg-ink-850',
}

// Grid: a tall card with the badge above the name. Compact: a short card, badge row only when there is one.
// List: one short full-width row, name first so names line up.
const LAYOUT_STYLES: Record<SceneLayout, { button: string; badges: string; name: string }> = {
  grid: {
    button: 'min-h-28 flex-col justify-between gap-3 p-4',
    badges: 'flex h-6 items-center justify-between gap-2',
    name: 'line-clamp-3',
  },
  compact: {
    button: 'min-h-16 flex-col justify-center gap-1 px-3 py-2',
    badges: 'flex items-center gap-2 empty:hidden',
    name: 'line-clamp-2',
  },
  list: {
    button: 'min-h-8 items-center gap-3 px-4 py-1',
    badges: 'contents',
    name: 'line-clamp-2 flex-1 order-first',
  },
}

export function SceneButton({ name, role, layout, isPending, disabled, onSelect }: SceneButtonProps) {
  const styles = LAYOUT_STYLES[layout]
  return (
    <button
      type="button"
      onClick={() => onSelect(name)}
      disabled={disabled}
      aria-busy={isPending || undefined}
      className={`relative flex w-full rounded-2xl border text-left transition outline-none focus-visible:ring-4 focus-visible:ring-signal-400/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none ${styles.button} ${ROLE_STYLES[role ?? 'idle']}`}
    >
      <span className={styles.badges}>
        {role === 'program' && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-live-400 px-2 py-0.5 text-xs font-bold tracking-wider text-white">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-white" />
            LIVE
          </span>
        )}
        {role === 'preview' && (
          <span className="shrink-0 rounded-md bg-preview-400 px-2 py-0.5 text-xs font-bold tracking-wider text-ink-950">PREVIEW</span>
        )}
        {isPending && (
          <span className="ml-auto shrink-0 text-ink-300">
            <Spinner />
            <span className="sr-only">Switching</span>
          </span>
        )}
      </span>
      <span className={`text-base leading-snug sm:text-lg font-semibold wrap-break-word hyphens-auto text-ink-100 ${styles.name}`}>{name}</span>
    </button>
  )
}
