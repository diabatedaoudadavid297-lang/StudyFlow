import { useEffect, useId, useRef } from 'react'
import { AlertTriangle } from 'lucide-react'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Supprimer',
  cancelLabel = 'Annuler',
  loading = false,
  errorMessage = '',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  function handleClose() {
    if (!loading && onCancel) {
      onCancel()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="modal"
      onClose={handleClose}
      onCancel={(event) => {
        if (loading) {
          event.preventDefault()
        }
      }}
    >
      <div className="modal-box max-w-md border border-base-300 bg-base-100 p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-error/15 text-error">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-2">
            <h1 id={titleId} className="text-base font-semibold tracking-tight text-base-content">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-base-content/75">{message}</p>
          </div>
        </div>

        {errorMessage && (
          <div role="alert" className="alert alert-error alert-soft mt-4 text-sm">
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="modal-action mt-6">
          <button
            type="button"
            autoFocus
            disabled={loading}
            onClick={onCancel}
            className="btn btn-ghost"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="btn btn-error"
          >
            {loading && <span className="loading loading-spinner loading-xs" aria-hidden="true" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
