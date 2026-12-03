import { Pencil, Trash2 } from 'lucide-react';

export default function CardItem({ card, index, onEdit, onDelete }) {
  return (
    <article className="flashcard-item">
      <div className="flashcard-item-head"><span>FLASHCARD {String(index).padStart(2, '0')}</span><div><button className="icon-button" onClick={() => onEdit(card)} aria-label="Edit flashcard"><Pencil size={16} /></button><button className="icon-button danger-icon" onClick={() => onDelete(card)} aria-label="Delete flashcard"><Trash2 size={16} /></button></div></div>
      <div className="flashcard-item-content"><div><span className="field-overline">QUESTION</span><p>{card.question}</p></div><div><span className="field-overline">ANSWER</span><p>{card.answer}</p></div></div>
    </article>
  );
}
