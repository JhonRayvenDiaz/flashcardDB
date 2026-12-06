import Modal from './Modal';
import ErrorMessage from './ErrorMessage';

export default function ConfirmModal({ title, message, confirmLabel = 'Delete', loading, error, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel} busy={loading}>
      <div className="space-y-4">
        <ErrorMessage message={error} />
        <p className="ui-text-soft">{message}</p>
        <div className="flex justify-end gap-3">
          <button className="button button-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button
            className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}