import Deck from '../models/Deck.js';
import Flashcard from '../models/Flashcard.js';
import StudyProgress from '../models/StudyProgress.js';
import QuizAttempt from '../models/QuizAttempt.js';

// Makes user text safe to use inside a search pattern
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Finds a deck only if it belongs to the logged-in user
const findOwnedDeck = async (id, userId, res) => {
  const deck = await Deck.findOne({ _id: id, userId });
  if (!deck) {
    res.status(404);
    throw new Error('Deck not found');
  }
  return deck;
};

// GET /api/decks?search=...&category=...
export const getDecks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { search, category } = req.query;

    const filter = { userId };
    if (typeof search === 'string' && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }];
    }
    if (typeof category === 'string' && category && category !== 'all') {
      // Case-insensitive, so "math" finds decks saved as "Math"
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
    }

    const decks = await Deck.find(filter).sort({ createdAt: -1 });
    const deckIds = decks.map((d) => d._id);

    // Number of flashcards in each deck
    const cardCounts = await Flashcard.aggregate([
      { $match: { deckId: { $in: deckIds } } },
      { $group: { _id: '$deckId', count: { $sum: 1 } } },
    ]);
    const cardMap = new Map(cardCounts.map((c) => [String(c._id), c.count]));

    // Number of different cards the user has studied in each deck
    const studiedCounts = await StudyProgress.aggregate([
      { $match: { userId, deckId: { $in: deckIds } } },
      { $group: { _id: '$flashcardId', deckId: { $first: '$deckId' } } },
      { $group: { _id: '$deckId', count: { $sum: 1 } } },
    ]);
    const studiedMap = new Map(studiedCounts.map((c) => [String(c._id), c.count]));

    res.json(
      decks.map((deck) => ({
        ...deck.toObject(),
        cardCount: cardMap.get(String(deck._id)) || 0,
        studiedCount: studiedMap.get(String(deck._id)) || 0,
      }))
    );
  } catch (error) {
    next(error);
  }
};

// GET /api/decks/categories  (the user's distinct categories)
export const getCategories = async (req, res, next) => {
  try {
    const raw = await Deck.distinct('category', { userId: req.user._id });
    // "Math" and "math" are one category; the first spelling found is shown
    const byKey = new Map();
    for (const name of raw) {
      const clean = String(name ?? '').trim();
      const key = clean.toLowerCase();
      if (clean && !byKey.has(key)) byKey.set(key, clean);
    }
    const categories = [...byKey.values()].sort((a, b) => a.localeCompare(b));
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

// GET /api/decks/:id
export const getDeck = async (req, res, next) => {
  try {
    const deck = await findOwnedDeck(req.params.id, req.user._id, res);
    // The real total, not the number of cards matching a search
    const cardCount = await Flashcard.countDocuments({ deckId: deck._id });
    res.json({ ...(typeof deck.toObject === 'function' ? deck.toObject() : deck), cardCount });
  } catch (error) {
    next(error);
  }
};

// POST /api/decks
export const createDeck = async (req, res, next) => {
  try {
    const { title, description, category } = req.body;
    const deck = await Deck.create({
      userId: req.user._id,
      title,
      description: description || '',
      category: category || 'General',
    });
    res.status(201).json({ ...deck.toObject(), cardCount: 0, studiedCount: 0 });
  } catch (error) {
    next(error);
  }
};

// PUT /api/decks/:id
export const updateDeck = async (req, res, next) => {
  try {
    const deck = await findOwnedDeck(req.params.id, req.user._id, res);
    const { title, description, category } = req.body;

    if (title !== undefined) deck.title = title;
    if (description !== undefined) deck.description = description;
    if (category !== undefined) deck.category = category || 'General';

    await deck.save();
    res.json(deck);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/decks/:id  (also deletes the deck's flashcards and study records)
export const deleteDeck = async (req, res, next) => {
  try {
    const deck = await findOwnedDeck(req.params.id, req.user._id, res);

    await StudyProgress.deleteMany({ deckId: deck._id });
    await QuizAttempt.deleteMany({ deckId: deck._id });
    await Flashcard.deleteMany({ deckId: deck._id });
    await deck.deleteOne();

    res.json({ message: 'Deck deleted successfully' });
  } catch (error) {
    next(error);
  }
};