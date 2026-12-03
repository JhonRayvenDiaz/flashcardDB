import Deck from '../models/Deck.js';
import Flashcard from '../models/Flashcard.js';
import StudyProgress from '../models/StudyProgress.js';

// GET /api/decks/:deckId/study
// Returns the deck's cards, each with the user's latest result (or null)
export const getStudyCards = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const deck = await Deck.findOne({ _id: req.params.deckId, userId });
    if (!deck) {
      res.status(404);
      throw new Error('Deck not found');
    }

    const cards = await Flashcard.find({ deckId: deck._id }).sort({ createdAt: 1, _id: 1 });

    const latest = await StudyProgress.aggregate([
      { $match: { userId, deckId: deck._id } },
      { $sort: { studiedAt: -1 } },
      { $group: { _id: '$flashcardId', result: { $first: '$result' } } },
    ]);
    const resultMap = new Map(latest.map((r) => [String(r._id), r.result]));

    res.json({
      deck: { _id: deck._id, title: deck.title, category: deck.category },
      cards: cards.map((c) => ({
        _id: c._id,
        question: c.question,
        answer: c.answer,
        lastResult: resultMap.get(String(c._id)) || null,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/progress   body: { flashcardId, result }
export const recordProgress = async (req, res, next) => {
  try {
    const { flashcardId, result } = req.body;

    // The card must exist and its deck must belong to this user
    const card = await Flashcard.findById(flashcardId);
    const deck = card && (await Deck.findOne({ _id: card.deckId, userId: req.user._id }));
    if (!card || !deck) {
      res.status(404);
      throw new Error('Flashcard not found');
    }

    const record = await StudyProgress.create({
      userId: req.user._id,
      deckId: deck._id,
      flashcardId: card._id,
      result,
    });

    res.status(201).json(record);
  } catch (error) {
    next(error);
  }
};