import { Link } from 'react-router-dom';
import { Pencil, Trash2, ArrowUpRight, BookOpen, Play } from 'lucide-react';

const accents = ['deck-accent-purple', 'deck-accent-blue', 'deck-accent-green', 'deck-accent-amber'];

export default function DeckCard({ deck, onEdit, onDelete, accentIndex = 0 }) {
  const percent = deck.cardCount > 0 ? Math.round((deck.studiedCount / deck.cardCount) * 100) : 0;
  return (
    <article className="deck-card">
      <div className={`deck-card-art ${accents[accentIndex % accents.length]}`}>
        <div className="deck-art-orbit orbit-one" /><div className="deck-art-orbit orbit-two" />
        <div className="deck-art-icon"><BookOpen size={25} /></div>
        <span className="deck-category-tag">{deck.category || 'General'}</span>
        <div className="deck-card-actions"><button onClick={() => onEdit(deck)} aria-label={`Edit ${deck.title}`}><Pencil size={15} /></button><button onClick={() => onDelete(deck)} aria-label={`Delete ${deck.title}`}><Trash2 size={15} /></button></div>
      </div>
      <div className="deck-card-body">
        <div className="deck-card-title-row"><h3>{deck.title}</h3><ArrowUpRight size={16} className="muted-icon" /></div>
        <p className="deck-description">{deck.description || 'A collection of questions and answers for your next study session.'}</p>
        <div className="deck-card-meta"><span><BookOpen size={14} /> {deck.cardCount} {deck.cardCount === 1 ? 'card' : 'cards'}</span><strong>{percent}% studied</strong></div>
        <div className="deck-progress-track"><i style={{ width: `${percent}%` }} /></div>
        <div className="deck-card-footer"><Link to={`/decks/${deck._id}`} className="button button-secondary"><span>Open deck</span><ArrowUpRight size={15} /></Link><Link to={`/decks/${deck._id}/study`} className="button button-primary deck-study-button"><Play size={14} /> Study</Link></div>
      </div>
    </article>
  );
}
