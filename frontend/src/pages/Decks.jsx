import { useEffect, useState } from 'react';
import { Plus, Search, Layers3, BookOpen } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import DeckCard from '../components/DeckCard';
import DeckFormModal from '../components/DeckFormModal';
import ConfirmModal from '../components/ConfirmModal';

export default function Decks() {
  const [decks, setDecks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [reloadKey, setReloadKey] = useState(0);
  const [formModal, setFormModal] = useState(null);
  const [deckToDelete, setDeckToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    setRefreshing(true);
    setError('');
    Promise.all([
      api.get('/decks', { params: { search: debouncedSearch, category } }),
      api.get('/decks/categories'),
    ])
      .then(([deckResponse, categoryResponse]) => {
        if (!active) return;
        setDecks(deckResponse.data);
        setCategories(categoryResponse.data);
        if (category !== 'all' && !categoryResponse.data.includes(category)) setCategory('all');
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => {
        if (active) { setLoading(false); setRefreshing(false); }
      });
    return () => { active = false; };
  }, [debouncedSearch, category, reloadKey]);

  const reload = () => setReloadKey((value) => value + 1);
  const handleSaved = () => { setFormModal(null); reload(); };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/decks/${deckToDelete._id}`);
      setDeckToDelete(null);
      reload();
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const isFiltering = debouncedSearch.trim() !== '' || category !== 'all';
  const totalCards = decks.reduce((sum, deck) => sum + deck.cardCount, 0);

  return (
    <div className="page-stack">
      <section className="page-heading-row">
        <div><span className="eyebrow">YOUR PERSONAL LIBRARY</span><h1>My Decks</h1><p>Create, organize, and revisit your flashcard collections.</p></div>
        <button className="button button-primary" onClick={() => setFormModal({})}><Plus size={17} /> Create new deck</button>
      </section>

      <div className="library-summary-row">
        <div className="library-summary-card"><span className="library-summary-icon"><Layers3 size={17} /></span><div><strong>{decks.length}</strong><span>{decks.length === 1 ? 'Deck' : 'Decks'}</span></div></div>
        <div className="library-summary-card"><span className="library-summary-icon library-summary-blue"><BookOpen size={17} /></span><div><strong>{totalCards}</strong><span>Flashcards in these decks</span></div></div>
        <span className="library-summary-note">Your content is private to your account.</span>
      </div>

      <section className="library-toolbar">
        <div className="library-search"><Search size={18} /><input placeholder="Search your decks..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search decks" /></div>
        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category" className="filter-select"><option value="all">All subjects</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select>
      </section>

      <ErrorMessage message={error} />
      {loading ? <Spinner /> : decks.length === 0 ? (
        <section className="panel empty-library-panel">
          <div className="empty-icon"><Layers3 size={23} /></div>
          <h2>{isFiltering ? 'No decks found' : 'Your library is ready for its first deck'}</h2>
          <p>{isFiltering ? 'Try a different search term or subject filter.' : 'Create a deck, add a few questions and answers, then start practicing.'}</p>
          {isFiltering ? <button className="button button-secondary" onClick={() => { setSearch(''); setCategory('all'); }}>Clear filters</button> : <button className="button button-primary" onClick={() => setFormModal({})}><Plus size={16} /> Create your first deck</button>}
        </section>
      ) : (
        <div className={`decks-grid${refreshing ? ' is-refreshing' : ''}`}>{decks.map((deck, index) => <DeckCard key={deck._id} deck={deck} accentIndex={index % 4} onEdit={(item) => setFormModal({ deck: item })} onDelete={(item) => { setDeleteError(''); setDeckToDelete(item); }} />)}</div>
      )}

      {formModal && <DeckFormModal deck={formModal.deck} categories={categories} onClose={() => setFormModal(null)} onSaved={handleSaved} />}
      {deckToDelete && <ConfirmModal title="Delete this deck?" message={`“${deckToDelete.title}” and its flashcards, study history, and quiz attempts will be permanently deleted. This cannot be undone.`} loading={deleting} error={deleteError} onConfirm={confirmDelete} onCancel={() => setDeckToDelete(null)} />}
    </div>
  );
}
