import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Search, Play, BookOpen, Layers3 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import CardItem from '../components/CardItem';
import CardFormModal from '../components/CardFormModal';
import ConfirmModal from '../components/ConfirmModal';

export default function DeckDetail() {
  const { deckId } = useParams();
  const [deck, setDeck] = useState(null);
  const [deckError, setDeckError] = useState('');
  const [deckLoading, setDeckLoading] = useState(true);
  const [cards, setCards] = useState([]);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [cardsError, setCardsError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [formModal, setFormModal] = useState(null);
  const [cardToDelete, setCardToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let active = true;
    setDeckLoading(true);
    setDeckError('');
    api.get(`/decks/${deckId}`)
      .then((response) => active && setDeck(response.data))
      .catch((err) => active && setDeckError(getErrorMessage(err)))
      .finally(() => active && setDeckLoading(false));
    return () => { active = false; };
  }, [deckId]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!deck) return undefined;
    let active = true;
    setCardsLoading(true);
    setCardsError('');
    api.get(`/decks/${deckId}/cards`, { params: { search: debouncedSearch } })
      .then((response) => active && setCards(response.data))
      .catch((err) => active && setCardsError(getErrorMessage(err)))
      .finally(() => active && setCardsLoading(false));
    return () => { active = false; };
  }, [deck, deckId, debouncedSearch, reloadKey]);

  const reload = () => {
    setReloadKey((value) => value + 1);
    // Refresh the deck too, so the card total stays correct after an add or delete
    api.get(`/decks/${deckId}`).then((response) => setDeck(response.data)).catch(() => {});
  };
  const handleSaved = (closeModal) => { if (closeModal) setFormModal(null); reload(); };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/cards/${cardToDelete._id}`);
      setCardToDelete(null);
      reload();
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally { setDeleting(false); }
  };

  if (deckLoading) return <Spinner />;
  if (deckError) return <div className="page-stack"><ErrorMessage message={deckError} /><Link to="/decks" className="button button-secondary"><ArrowLeft size={16} /> Back to My Decks</Link></div>;

  const isSearching = debouncedSearch.trim() !== '';
  // The real number of cards in the deck (the list below may be filtered by search)
  const totalCards = deck?.cardCount ?? cards.length;

  return (
    <div className="page-stack">
      <Link to="/decks" className="back-link"><ArrowLeft size={16} /> Back to My Decks</Link>
      <section className="deck-detail-hero">
        <div className="deck-detail-icon"><Layers3 size={25} /></div>
        <div className="deck-detail-copy"><span className="eyebrow">{deck.category || 'GENERAL'}</span><h1>{deck.title}</h1><p>{deck.description || 'Your flashcards in one focused study collection.'}</p><div className="deck-detail-meta"><span><BookOpen size={15} /> {totalCards} {totalCards === 1 ? 'flashcard' : 'flashcards'}</span></div></div>
        <div className="deck-detail-actions"><Link to={`/decks/${deckId}/study`} className="button button-secondary"><Play size={16} /> Study deck</Link><button className="button button-primary" onClick={() => setFormModal({})}><Plus size={17} /> Add flashcard</button></div>
      </section>

      <section className="library-toolbar"><div className="library-search"><Search size={18} /><input placeholder="Search questions and answers..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search flashcards" /></div><span className="toolbar-count">{cards.length} {cards.length === 1 ? 'card' : 'cards'}</span></section>
      <ErrorMessage message={cardsError} />
      {cardsLoading && cards.length === 0 ? <Spinner /> : cards.length === 0 ? (
        <section className="panel empty-library-panel"><div className="empty-icon"><BookOpen size={22} /></div><h2>{isSearching ? 'No flashcards found' : 'This deck is ready for its first flashcard'}</h2><p>{isSearching ? 'Try a different word or clear your search.' : 'Add a question and an answer to begin studying this deck.'}</p>{isSearching ? <button className="button button-secondary" onClick={() => setSearch('')}>Clear search</button> : <button className="button button-primary" onClick={() => setFormModal({})}><Plus size={16} /> Add first flashcard</button>}</section>
      ) : <div className={`flashcard-list${cardsLoading ? ' is-refreshing' : ''}`}>{cards.map((card, index) => <CardItem key={card._id} card={card} index={index + 1} onEdit={(item) => setFormModal({ card: item })} onDelete={setCardToDelete} />)}</div>}

      {formModal && <CardFormModal deckId={deckId} card={formModal.card} onClose={() => setFormModal(null)} onSaved={handleSaved} />}
      {cardToDelete && <ConfirmModal title="Delete this flashcard?" message="This flashcard and its study history will be permanently deleted. This cannot be undone." loading={deleting} error={deleteError} onConfirm={confirmDelete} onCancel={() => setCardToDelete(null)} />}
    </div>
  );
}
