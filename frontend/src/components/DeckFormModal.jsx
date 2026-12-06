import { useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import Modal from './Modal';
import ErrorMessage from './ErrorMessage';

export default function DeckFormModal({ deck, categories, onClose, onSaved }) {
  const isEdit = Boolean(deck);
  const [title, setTitle] = useState(deck?.title || '');
  const [description, setDescription] = useState(deck?.description || '');
  const [category, setCategory] = useState(deck?.category || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { title, description, category };
      if (isEdit) {
        await api.put(`/decks/${deck._id}`, payload);
      } else {
        await api.post('/decks', payload);
      }
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <Modal title={isEdit ? 'Edit deck' : 'Create new deck'} onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorMessage message={error} />
        <div>
          <label className="label" htmlFor="deckTitle">Title</label>
          <input
            id="deckTitle"
            className="input"
            placeholder="e.g. Biology Chapter 3"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
            required
            autoFocus
          />
        </div>
        <div>
          <label className="label" htmlFor="deckCategory">Subject / category</label>
          <input
            id="deckCategory"
            className="input"
            placeholder="e.g. Science (leave empty for General)"
            list="category-options"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={40}
          />
          <datalist id="category-options">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="label" htmlFor="deckDescription">Description (optional)</label>
          <textarea
            id="deckDescription"
            className="input"
            rows={3}
            placeholder="What is this deck about?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={300}
          />
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create deck'}
          </button>
        </div>
      </form>
    </Modal>
  );
}