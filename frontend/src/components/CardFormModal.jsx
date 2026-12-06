import { useRef, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import Modal from './Modal';
import ErrorMessage from './ErrorMessage';
import SuccessMessage from './SuccessMessage';

export default function CardFormModal({ deckId, card, onClose, onSaved }) {
  const isEdit = Boolean(card);
  const [question, setQuestion] = useState(card?.question || '');
  const [answer, setAnswer] = useState(card?.answer || '');
  const [difficulty, setDifficulty] = useState(card?.difficulty || 'medium');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const questionRef = useRef(null);

  const save = async (addAnother) => {
    setError('');
    setSuccess('');

    if (!question.trim() || !answer.trim()) {
      setError('Both the question and the answer are required');
      return;
    }

    setSaving(true);
    try {
      const payload = { question, answer, difficulty };
      if (isEdit) {
        await api.put(`/cards/${card._id}`, payload);
      } else {
        await api.post(`/decks/${deckId}/cards`, payload);
      }

      if (addAnother) {
        // Keep the window open for the next card
        setQuestion('');
        setAnswer('');
        setDifficulty('medium');
        setSuccess('Flashcard added. Add another one!');
        onSaved(false);
        questionRef.current?.focus();
      } else {
        onSaved(true);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    save(false);
  };

  return (
    <Modal title={isEdit ? 'Edit flashcard' : 'Add flashcard'} onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorMessage message={error} />
        <SuccessMessage message={success} />
        <div>
          <label className="label" htmlFor="cardQuestion">Question</label>
          <textarea
            id="cardQuestion"
            ref={questionRef}
            className="input"
            rows={3}
            placeholder="e.g. What is the powerhouse of the cell?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={500}
            autoFocus
          />
          <p className="mt-1 text-right text-xs ui-text-subtle">{question.length}/500</p>
        </div>
        <div>
          <label className="label" htmlFor="cardAnswer">Answer</label>
          <textarea
            id="cardAnswer"
            className="input"
            rows={4}
            placeholder="e.g. The mitochondria"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={1000}
          />
          <p className="mt-1 text-right text-xs ui-text-subtle">{answer.length}/1000</p>
        </div>
        <div>
          <label className="label" htmlFor="cardDifficulty">Difficulty</label>
          <select id="cardDifficulty" className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <p className="field-hint">This level helps organize your quiz practice.</p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>
            {isEdit ? 'Cancel' : 'Close'}
          </button>
          {!isEdit && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => save(true)}
              disabled={saving}
            >
              Save &amp; add another
            </button>
          )}
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}