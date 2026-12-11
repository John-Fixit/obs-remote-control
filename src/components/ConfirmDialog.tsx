import { useEffect, useId, useRef } from 'react'

export interface ConfirmRequest {
  title: string
  message: string
  confirmLabel: string
}

interface ConfirmDialogProps {
  /** The question to ask, or null when closed. */
  request: ConfirmRequest | null
  onConfirm: () => void
  onCancel: () => void
}

/** A modal yes/no question. Cancel has focus first, so a stray tap or Enter never confirms. */
export function ConfirmDialog({ request, onConfirm, onCancel }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // Unique per dialog: the page has more than one.
  const titleId = useId()
  const messageId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (request && !dialog.open) dialog.showModal()
    if (!request && dialog.open) dialog.close()
  }, [request])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      onClick={(event) => {
        // A tap on the dimmed backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) onCancel()
      }}
      className="mx-auto mt-auto mb-0 w-full max-w-none rounded-t-3xl border border-ink-800 bg-ink-900 text-ink-100 backdrop:bg-ink-950/75 backdrop:backdrop-blur-sm open:motion-safe:animate-fade-in sm:mb-auto sm:max-w-md sm:rounded-3xl"
    >
      {request && (
        <div className="px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          <h2 id={titleId} className="text-2xl font-semibold tracking-tight">
            {request.title}
          </h2>
          <p id={messageId} className="mt-2 text-ink-300">
            {request.message}
          </p>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              autoFocus
              onClick={onCancel}
              className="h-16 shrink-0 rounded-2xl sm:flex-1 border border-ink-700 text-lg font-medium text-ink-100 outline-none hover:bg-ink-850 focus-visible:ring-4 focus-visible:ring-signal-400/30"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="h-16 shrink-0 rounded-2xl sm:flex-1 bg-live-400 text-lg font-semibold text-white outline-none hover:brightness-110 focus-visible:ring-4 focus-visible:ring-live-400/40"
            >
              {request.confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
