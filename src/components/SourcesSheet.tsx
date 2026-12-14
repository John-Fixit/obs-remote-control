import { useEffect, useId, useRef, useState } from 'react'
import { useSceneSources } from '../hooks/useSceneSources'
import type { SceneSource } from '../lib/sceneItems'
import { ConfirmDialog, type ConfirmRequest } from './ConfirmDialog'
import { ErrorMessage } from './ErrorMessage'
import type { SceneRole } from './SceneButton'
import { SourceToggle } from './SourceToggle'

interface SourcesSheetProps {
  sceneName: string
  role: SceneRole
  /** True while reconnecting: the last known sources stay visible but cannot be changed. */
  disabled: boolean
  onClose: () => void
}

/** The sources in one scene, each with a show/hide switch. Open while mounted. */
export function SourcesSheet({ sceneName, role, disabled, onClose }: SourcesSheetProps) {
  const { sources, onAir, loadError, pendingIds, actionError, setVisible, retry, dismissActionError } = useSceneSources(sceneName)
  const [confirming, setConfirming] = useState<{ id: number; visible: boolean } | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  async function requestVisible(source: SceneSource, visible: boolean) {
    if ((await setVisible(source, visible, false)) === 'needs-confirm') setConfirming({ id: source.id, visible })
  }

  // The question only applies while the source exists and nobody else has already made the change.
  const confirmingSource = confirming && !disabled && sources?.find(({ id, visible }) => id === confirming.id && visible !== confirming.visible)
  const question: ConfirmRequest | null =
    confirming && confirmingSource
      ? {
          title: `${confirming.visible ? 'Show' : 'Hide'} “${confirmingSource.name}” on Live?`,
          message: 'This scene is live. Everyone watching sees the change straight away.',
          confirmLabel: confirming.visible ? 'Show on Live' : 'Hide on Live',
        }
      : null
  // Drop a question that stopped applying, so it cannot pop up again later.
  if (confirming && !question) setConfirming(null)

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={onClose}
        onClick={(event) => {
          // A tap on the dimmed backdrop lands on the dialog element itself.
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
        className="mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl border border-ink-800 bg-ink-900 text-ink-100 backdrop:bg-ink-950/75 backdrop:backdrop-blur-sm open:flex open:motion-safe:animate-fade-in sm:mb-auto sm:max-w-lg sm:rounded-3xl"
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-ink-800 py-2 pr-2 pl-5 sm:pl-6">
          <div className="min-w-0 flex-1 py-2">
            <p className="text-sm text-ink-300">Sources in</p>
            <h2 id={titleId} className="line-clamp-2 text-xl font-semibold tracking-tight wrap-break-word">
              {sceneName}
            </h2>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label="Close sources"
            className="grid size-16 shrink-0 place-items-center rounded-2xl text-ink-300 outline-none hover:bg-ink-850 focus-visible:ring-4 focus-visible:ring-signal-400/30"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1.5rem)] sm:px-6">
          {/* The reconnect banner is behind this sheet, so say it here too. */}
          {disabled && (
            <p role="status" className="rounded-2xl border border-caution-400/40 bg-caution-950 p-4 text-sm text-ink-100">
              <span className="font-semibold text-caution-300">Reconnecting to OBS.</span> Sources can be changed again once it is back.
            </p>
          )}

          {sources && <LiveNote onAir={onAir} role={role} />}

          {actionError && <ErrorMessage notice={actionError} onDismiss={dismissActionError} />}

          {loadError && (
            <div className="space-y-4">
              <ErrorMessage notice={loadError} />
              <button
                type="button"
                onClick={retry}
                disabled={disabled}
                className="h-16 w-full rounded-2xl border border-ink-700 text-lg font-medium text-ink-100 outline-none hover:bg-ink-850 focus-visible:ring-4 focus-visible:ring-signal-400/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Try again
              </button>
            </div>
          )}

          {!sources && !loadError && (
            <ul aria-label="Loading sources" aria-busy="true" className="space-y-2">
              {[0, 1, 2].map((index) => (
                <li key={index} className="h-17 rounded-2xl bg-ink-850 motion-safe:animate-pulse" />
              ))}
            </ul>
          )}

          {sources && sources.length === 0 && (
            <p className="rounded-2xl border border-dashed border-ink-700 p-6 text-center text-ink-300">
              This scene has no sources yet. Add one on the laptop and it will appear here.
            </p>
          )}

          {sources && sources.length > 0 && (
            <ul className="space-y-2">
              {sources.map((source) => (
                <li key={source.id}>
                  <SourceToggle
                    source={source}
                    isPending={pendingIds.has(source.id)}
                    disabled={disabled}
                    onSetVisible={(item, visible) => void requestVisible(item, visible)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>

      <ConfirmDialog
        request={question}
        onConfirm={() => {
          if (confirming && confirmingSource) void setVisible(confirmingSource, confirming.visible, true)
          setConfirming(null)
        }}
        onCancel={() => setConfirming(null)}
      />
    </>
  )
}

function LiveNote({ onAir, role }: { onAir: boolean; role: SceneRole }) {
  if (onAir) {
    return (
      <p className="rounded-2xl border border-live-400/60 bg-live-950 p-4 text-sm text-ink-100">
        <span className="font-semibold text-live-400">{role === 'program' ? 'This scene is LIVE.' : 'This scene is showing on Live.'}</span>{' '}
        Changes show on the stream straight away, so each one asks first.
      </p>
    )
  }
  // Studio Mode airs a copy of the scene, made when it was transitioned to.
  if (role === 'program') {
    return (
      <p className="rounded-2xl border border-caution-400/40 bg-caution-950 p-4 text-sm text-ink-100">
        <span className="font-semibold text-caution-300">Live will not change yet.</span> In Studio Mode, changes to the live scene
        reach the stream the next time you transition to it.
      </p>
    )
  }
  return null
}
