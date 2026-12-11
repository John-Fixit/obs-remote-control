import type { ReactNode } from 'react'

interface ControlSectionProps {
  id: string
  title: string
  /** One line shown in the header, open or closed, so the state is visible without opening it. */
  summary: ReactNode
  open: boolean
  onToggle: () => void
  children: ReactNode
}

/** An accordion section: a large header button that opens and closes its content. */
export function ControlSection({ id, title, summary, open, onToggle, children }: ControlSectionProps) {
  const contentId = `${id}-content`

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-4 rounded-2xl border border-ink-800 bg-ink-900/50">
      <h2 id={`${id}-title`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={contentId}
          className="flex min-h-20 w-full items-center gap-4 rounded-2xl px-5 py-3 text-left outline-none hover:bg-ink-900 focus-visible:ring-4 focus-visible:ring-signal-400/30"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-semibold tracking-tight text-ink-100">{title}</span>
            <span className="mt-0.5 block truncate text-sm text-ink-300">{summary}</span>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className={`size-6 shrink-0 text-ink-300 transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </h2>

      {/* Closed content stays mounted (so it keeps in sync with OBS) but is collapsed and unreachable. */}
      <div
        id={contentId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-5 pt-1 pb-5">{children}</div>
        </div>
      </div>
    </section>
  )
}
