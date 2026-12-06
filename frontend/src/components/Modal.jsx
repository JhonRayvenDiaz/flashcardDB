import { useEffect } from 'react';
import { X } from 'lucide-react';

// The dialog closes only with the X button, the Cancel button, or the Escape key.
// A click on the dark background does NOT close it, so typed text is never lost by accident.
// While a save or delete is running (busy), every way of closing is blocked.
export default function Modal({ title, onClose, children, busy = false }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  // Keep the page behind the dialog from scrolling (important on phones)
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  return (
    <div className="modal-overlay modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="card modal-dialog w-full max-w-lg overflow-y-auto p-5 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="modal-title" className="min-w-0 break-words text-lg font-semibold ui-text-ink sm:text-xl">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="modal-close shrink-0 ui-text-subtle hover:text-slate-700"
          >
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
