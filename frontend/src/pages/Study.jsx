import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Check,
  RotateCcw,
  ThumbsUp,
  SkipForward,
  Flag,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import StatCard from '../components/StatCard';
import StudyCard from '../components/StudyCard';

// Fisher-Yates shuffle (returns a new array)
const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export default function Study() {
  const { deckId } = useParams();

  const [deck, setDeck] = useState(null);
  const [allCards, setAllCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [phase, setPhase] = useState('start'); // 'start' | 'studying' | 'done'
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState({}); // cardId -> 'known' | 'needs_review'
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const timerRef = useRef(null);

  // Load the deck's cards
  useEffect(() => {
    api
      .get(`/decks/${deckId}/study`)
      .then((res) => {
        setDeck(res.data.deck);
        setAllCards(res.data.cards);
      })
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoading(false));

    return () => clearTimeout(timerRef.current);
  }, [deckId]);

  const startSession = (list) => {
    clearTimeout(timerRef.current);
    setQueue(list);
    setIndex(0);
    setFlipped(false);
    setResults({});
    setSaveError('');
    setPhase('studying');
  };

  // Move to another card. If the card is flipped, flip it back first so the
  // next answer is not visible while the card turns.
  const goTo = (newIndex) => {
    clearTimeout(timerRef.current);
    setSaveError('');
    if (flipped) {
      setFlipped(false);
      timerRef.current = setTimeout(() => setIndex(newIndex), 250);
    } else {
      setIndex(newIndex);
    }
  };

  const next = () => index < queue.length - 1 && goTo(index + 1);
  const prev = () => index > 0 && goTo(index - 1);
  const flip = () => setFlipped((f) => !f);

  const handleShuffle = () => {
    clearTimeout(timerRef.current);
    setQueue((q) => shuffle(q));
    setIndex(0);
    setFlipped(false);
    setSaveError('');
  };

  const mark = async (result) => {
    const card = queue[index];
    setSaving(true);
    setSaveError('');
    try {
      await api.post('/progress', { flashcardId: card._id, result });
      setResults((prev) => ({ ...prev, [card._id]: result }));
      setAllCards((prev) =>
        prev.map((c) => (c._id === card._id ? { ...c, lastResult: result } : c))
      );
      if (index === queue.length - 1) {
        setPhase('done');
      } else {
        goTo(index + 1);
      }
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Keyboard: left/right arrows to move, space to flip
  useEffect(() => {
    if (phase !== 'studying') return;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if ((e.key === ' ' || e.code === 'Space') && !e.target.closest?.('button, input, textarea, select, [contenteditable="true"]')) {
        e.preventDefault();
        flip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (loading) return <Spinner />;

  if (loadError) {
    return (
      <div className="space-y-4">
        <ErrorMessage message={loadError} />
        <Link to="/decks" className="button button-secondary">
          <ArrowLeft size={16} /> Back to My Decks
        </Link>
      </div>
    );
  }

  const backLink = (
    <Link
      to={`/decks/${deckId}`}
      className="inline-flex items-center gap-1 text-sm font-medium ui-text-muted hover:text-indigo-600"
    >
      <ArrowLeft size={16} /> Back to deck
    </Link>
  );

  // ---------- No cards ----------
  if (allCards.length === 0) {
    return (
      <div className="space-y-6">
        {backLink}
        <div className="card">
          <EmptyState
            title="This deck has no flashcards"
            message="Add some flashcards before you start studying."
          >
            <Link to={`/decks/${deckId}`} className="button button-primary">Add flashcards</Link>
          </EmptyState>
        </div>
      </div>
    );
  }

  // ---------- Start screen ----------
  if (phase === 'start') {
    const options = [
      {
        label: 'Study all cards',
        desc: 'Go through every card in the deck.',
        list: allCards,
      },
      {
        label: 'Review what I missed',
        desc: 'Only cards you last marked "Need to Review".',
        list: allCards.filter((c) => c.lastResult === 'needs_review'),
      },
      {
        label: 'Not studied yet',
        desc: 'Cards you have never studied.',
        list: allCards.filter((c) => !c.lastResult),
      },
    ];

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        {backLink}
        <div>
          <p className="text-sm font-medium ui-text-brand">{deck.category}</p>
          <h1 className="text-2xl font-bold ui-text-ink sm:text-3xl">{deck.title}</h1>
          <p className="mt-1 ui-text-muted">What would you like to study?</p>
        </div>

        <div className="space-y-3">
          {options.map((opt) => (
            <button
              key={opt.label}
              onClick={() => startSession(opt.list)}
              disabled={opt.list.length === 0}
              className="card flex w-full items-center justify-between gap-4 p-5 text-left transition hover:border-indigo-300 hover:shadow disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-slate-200 disabled:hover:shadow-sm"
            >
              <div>
                <p className="font-semibold ui-text-ink">{opt.label}</p>
                <p className="text-sm ui-text-muted">{opt.desc}</p>
              </div>
              <span className="shrink-0 rounded-full ui-bg-brand-pale px-3 py-1 text-sm font-semibold ui-text-brand">
                {opt.list.length} {opt.list.length === 1 ? 'card' : 'cards'}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---------- Summary ----------
  if (phase === 'done') {
    const known = queue.filter((c) => results[c._id] === 'known').length;
    const review = queue.filter((c) => results[c._id] === 'needs_review').length;
    const skipped = queue.length - known - review;
    const percent = queue.length > 0 ? Math.round((known / queue.length) * 100) : 0;

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600">
            <Flag size={28} />
          </div>
          <h1 className="text-2xl font-bold ui-text-ink sm:text-3xl">Session complete!</h1>
          <p className="mt-1 ui-text-muted">
            You knew {percent}% of the {queue.length} {queue.length === 1 ? 'card' : 'cards'} in this session.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Known" value={known} icon={ThumbsUp} color="green" />
          <StatCard label="Need review" value={review} icon={RotateCcw} color="amber" />
          <StatCard label="Not marked" value={skipped} icon={SkipForward} color="sky" />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          {review > 0 && (
            <button
              className="button button-primary"
              onClick={() => startSession(queue.filter((c) => results[c._id] === 'needs_review'))}
            >
              <RotateCcw size={16} /> Review missed cards ({review})
            </button>
          )}
          <button className="button button-secondary" onClick={() => startSession(queue)}>
            Study these again
          </button>
          <button className="button button-secondary" onClick={() => setPhase('start')}>
            Choose another set
          </button>
          <Link to={`/decks/${deckId}`} className="button button-secondary">
            Back to deck
          </Link>
        </div>
      </div>
    );
  }

  // ---------- Studying ----------
  const card = queue[index];
  const answered = Object.keys(results).length;
  const progress = (answered / queue.length) * 100;
  const isLast = index === queue.length - 1;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        {backLink}
        <button className="button button-secondary" onClick={handleShuffle} disabled={queue.length < 2}>
          <Shuffle size={16} /> Shuffle
        </button>
      </div>

      <div>
        <h1 className="truncate text-lg font-bold ui-text-ink sm:text-xl">{deck.title}</h1>
        <div className="mt-3 flex items-center justify-between text-sm ui-text-muted">
          <span>
            Card {index + 1} of {queue.length}
          </span>
          <span>
            {answered} of {queue.length} marked
          </span>
        </div>
        <div
          className="mt-1 h-2.5 overflow-hidden rounded-full ui-bg-track"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full ui-bg-brand transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <StudyCard card={card} flipped={flipped} onFlip={flip} marked={results[card._id]} />

      <p className="text-center text-xs ui-text-subtle">
        Click the card or press Space to flip. Use the arrow keys to move.
      </p>

      <ErrorMessage message={saveError} />

      {/* Know It / Need to Review */}
      <div className="grid grid-cols-2 gap-3">
        <button
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-2 py-3 text-sm font-medium text-white sm:gap-2 sm:px-4 sm:text-base transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => mark('needs_review')}
          disabled={!flipped || saving}
        >
          <RotateCcw size={18} /> Need to Review
        </button>
        <button
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-green-600 px-2 py-3 text-sm font-medium text-white sm:gap-2 sm:px-4 sm:text-base transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => mark('known')}
          disabled={!flipped || saving}
        >
          <Check size={18} /> Know It
        </button>
      </div>
      {!flipped && (
        <p className="-mt-2 text-center text-xs ui-text-subtle">
          Flip the card to see the answer, then mark how you did.
        </p>
      )}

      {/* Previous / Next */}
      <div className="flex items-center justify-between">
        <button className="button button-secondary" onClick={prev} disabled={index === 0}>
          <ChevronLeft size={18} /> Previous
        </button>
        {isLast ? (
          <button className="button button-secondary" onClick={() => setPhase('done')}>
            Finish <Flag size={16} />
          </button>
        ) : (
          <button className="button button-secondary" onClick={next}>
            Next <ChevronRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}