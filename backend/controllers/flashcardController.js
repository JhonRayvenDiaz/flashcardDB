import Deck from '../models/Deck.js';
import Flashcard from '../models/Flashcard.js';
import StudyProgress from '../models/StudyProgress.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Finds a deck only if it belongs to the logged-in user
const findOwnedDeck = async (deckId, userId, res) => {
  const deck = await Deck.findOne({ _id: deckId, userId });
  if (!deck) {
    res.status(404);
    throw new Error('Deck not found');
  }
  return deck;
};

// Finds a flashcard only if its deck belongs to the logged-in user
const findOwnedCard = async (cardId, userId, res) => {
  const card = await Flashcard.findById(cardId);
  const deck = card && (await Deck.findOne({ _id: card.deckId, userId }));
  if (!card || !deck) {
    res.status(404);
    throw new Error('Flashcard not found');
  }
  return card;
};

// GET /api/decks/:deckId/cards?search=...
export const getCards = async (req, res, next) => {
  try {
    const deck = await findOwnedDeck(req.params.deckId, req.user._id, res);
    const { search } = req.query;

    const filter = { deckId: deck._id };
    if (typeof search === 'string' && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ question: pattern }, { answer: pattern }];
    }

    const cards = await Flashcard.find(filter).sort({ createdAt: 1, _id: 1 });
    res.json(cards.map((card) => ({ ...card.toObject(), difficulty: card.difficulty || 'medium' })));
  } catch (error) {
    next(error);
  }
};

// POST /api/decks/:deckId/cards
export const createCard = async (req, res, next) => {
  try {
    const deck = await findOwnedDeck(req.params.deckId, req.user._id, res);
    const { question, answer, difficulty = 'medium' } = req.body;

    const card = await Flashcard.create({ deckId: deck._id, question, answer, difficulty });
    res.status(201).json(card);
  } catch (error) {
    next(error);
  }
};

// PUT /api/cards/:id
export const updateCard = async (req, res, next) => {
  try {
    const card = await findOwnedCard(req.params.id, req.user._id, res);
    const { question, answer, difficulty } = req.body;

    if (question !== undefined) card.question = question;
    if (answer !== undefined) card.answer = answer;
    if (difficulty !== undefined) card.difficulty = difficulty;

    await card.save();
    res.json(card);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/cards/:id  (also deletes that card's study records)
export const deleteCard = async (req, res, next) => {
  try {
    const card = await findOwnedCard(req.params.id, req.user._id, res);

    await StudyProgress.deleteMany({ flashcardId: card._id });
    await card.deleteOne();

    res.json({ message: 'Flashcard deleted successfully' });
  } catch (error) {
    next(error);
  }
};