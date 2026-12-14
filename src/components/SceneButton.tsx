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
  onShowSources: (name: string) => void
}

const ROLE_STYLES: Record<'program' | 'preview' | 'idle', string> = {
  program: 'border-live-400 bg-live-950 shadow-[0_0_0_1px] shadow-live-400',
  preview: 'border-preview-400 bg-preview-950 shadow-[0_0_0_1px] shadow-preview-400',
  idle: 'border-ink-800 bg-ink-900 hover:border-ink-700 hover:bg-ink-850',
}

// Grid: a tall card with the badge above the name. Compact: a short card, badge row only when there is one.
// List: one short full-width row, name first so names line up.
// Each leaves room for the Sources button, which sits beside the scene button rather than inside it.
const LAYOUT_STYLES: Record<SceneLayout, { button: string; badges: string; name: string; sources: string }> = {
  grid: {
    button: 'min-h-28 flex-col justify-between px-4 pb-4',
    badges: 'flex h-16 items-center gap-2 pr-12',
    name: 'line-clamp-3',
    sources: 'top-0 h-16',
  },
  compact: {
    button: 'min-h-16 flex-col justify-center gap-1 py-2 pr-12 pl-3',
    badges: 'flex items-center gap-2 empty:hidden',
    name: 'line-clamp-3 max-sm:text-sm sm:line-clamp-2',
    sources: 'inset-y-0',
  },
  list: {
    button: 'min-h-8 items-center gap-3 py-2.5 pr-16 pl-4',
    badges: 'contents',
    name: 'line-clamp-2 flex-1 order-first',
    sources: 'inset-y-0',
  },
}

export function SceneButton({ name, role, layout, isPending, disabled, onSelect, onShowSources }: SceneButtonProps) {
  const styles = LAYOUT_STYLES[layout]
  return (
    <div className="relative h-full">
      <button
        type="button"
        onClick={() => onSelect(name)}
        disabled={disabled}
        aria-busy={isPending || undefined}
        className={`flex size-full rounded-2xl border text-left transition outline-none focus-visible:ring-4 focus-visible:ring-signal-400/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none ${styles.button} ${ROLE_STYLES[role ?? 'idle']}`}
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
            <span className="shrink-0 text-ink-300">
              <Spinner />
              <span className="sr-only">Switching</span>
            </span>
          )}
        </span>
        <span className={`text-base leading-snug sm:text-lg font-semibold wrap-break-word hyphens-auto text-ink-100 ${styles.name}`}>{name}</span>
      </button>
      <button
        type="button"
        onClick={() => onShowSources(name)}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-label={`Sources in ${name}`}
        className={`absolute right-0 grid w-16 place-items-center rounded-2xl text-ink-300 outline-none hover:text-ink-100 focus-visible:ring-4 focus-visible:ring-signal-400/40 active:bg-ink-100/10 disabled:cursor-not-allowed disabled:opacity-40 ${styles.sources}`}
      >
        <LayersIcon />
      </button>
    </div>
  )
}

function LayersIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3 9 5-9 5-9-5 9-5ZM3 12.5l9 5 9-5M3 17l9 5 9-5" />
    </svg>
  )
}
