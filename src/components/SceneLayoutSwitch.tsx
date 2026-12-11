import type { ReactNode } from 'react'
import type { SceneLayout } from '../lib/storage'

interface SceneLayoutSwitchProps {
  layout: SceneLayout
  onChange: (layout: SceneLayout) => void
}

const OPTIONS: { value: SceneLayout; label: string; icon: ReactNode }[] = [
  { value: 'grid', label: 'Grid', icon: <GridIcon /> },
  { value: 'compact', label: 'Compact', icon: <CompactIcon /> },
  { value: 'list', label: 'List', icon: <ListIcon /> },
]

export function SceneLayoutSwitch({ layout, onChange }: SceneLayoutSwitchProps) {
  return (
    <div role="group" aria-label="Scene layout" className="flex shrink-0 rounded-2xl border border-ink-800 bg-ink-900 p-1">
      {OPTIONS.map(({ value, label, icon }) => {
        const selected = layout === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-pressed={selected}
            className={`flex h-16 min-w-16 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-medium transition outline-none focus-visible:ring-4 focus-visible:ring-signal-400/30 motion-reduce:transition-none ${
              selected ? 'bg-ink-700 text-ink-100' : 'text-ink-300 hover:bg-ink-850 hover:text-ink-100'
            }`}
          >
            {icon}
            {/* Phones show icons only so the switch fits beside the heading. */}
            <span className="sr-only sm:not-sr-only">{label}</span>
          </button>
        )
      })}
    </div>
  )
}

function GridIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
  )
}

function CompactIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="4" y="4" width="7" height="4" rx="1" />
      <rect x="13" y="4" width="7" height="4" rx="1" />
      <rect x="4" y="10" width="7" height="4" rx="1" />
      <rect x="13" y="10" width="7" height="4" rx="1" />
      <rect x="4" y="16" width="7" height="4" rx="1" />
      <rect x="13" y="16" width="7" height="4" rx="1" />
    </svg>
  )
}

function ListIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}
