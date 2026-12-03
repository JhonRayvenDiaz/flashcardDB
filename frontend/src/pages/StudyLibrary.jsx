import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpenCheck, Search, Play, Layers3, ArrowRight } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';

export default function StudyLibrary() {
  const [decks, setDecks] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/decks')
      .then((response) => setDecks(response.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const filtered = decks.filter((deck) => `${deck.title} ${deck.category} ${deck.description}`.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <Spinner />;

  return (
    <div className="page-stack">
      <section className="page-heading-row"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h1>Study Flashcards</h1><p>Choose a deck and start reviewing what you have learned.</p></div><div className="heading-art-icon"><BookOpenCheck size={24} /></div></section>
      <ErrorMessage message={error} />
      <div className="library-toolbar"><div className="library-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a deck to study..." aria-label="Search study decks" /></div><span className="toolbar-count">{filtered.length} decks</span></div>
      {filtered.length === 0 ? <section className="panel empty-library-panel"><div className="empty-icon"><Layers3 size={22} /></div><h2>{decks.length ? 'No matching decks' : 'Nothing to study yet'}</h2><p>{decks.length ? 'Try another search term.' : 'Create a deck and add flashcards before starting your first study session.'}</p>{!decks.length && <Link to="/decks" className="button button-primary">Create a deck <ArrowRight size={15} /></Link>}</section> : (
        <div className="study-library-grid">{filtered.map((deck, index) => {
          const percent = deck.cardCount ? Math.round((deck.studiedCount / deck.cardCount) * 100) : 0;
          return <article className="study-deck-card" key={deck._id}>
            <div className={`study-deck-icon study-tone-${index % 4}`}><BookOpenCheck size={22} /></div>
            <span className="eyebrow">{deck.category || 'GENERAL'}</span>
            <h2>{deck.title}</h2>
            <p>{deck.description || 'Review the questions and answers in this deck.'}</p>
            <div className="study-deck-meta"><span>{deck.cardCount} flashcards</span><strong>{percent}% studied</strong></div>
            <div className="deck-progress-track"><i style={{ width: `${percent}%` }} /></div>
            <Link to={`/decks/${deck._id}/study`} className="button button-primary study-deck-start" aria-disabled={deck.cardCount === 0} onClick={(event) => { if (deck.cardCount === 0) event.preventDefault(); }}>{deck.cardCount ? 'Start studying' : 'No flashcards yet'} <Play size={14} /></Link>
          </article>;
        })}</div>
      )}
    </div>
  );
}
