import Deck from '../models/Deck.js';
import Flashcard from '../models/Flashcard.js';
import StudyProgress from '../models/StudyProgress.js';

// GET /api/dashboard
export const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // All decks that belong to this user
    const decks = await Deck.find({ userId }).select('title category');
    const deckIds = decks.map((d) => d._id);

    // Number of flashcards in each deck
    const cardCounts = await Flashcard.aggregate([
      { $match: { deckId: { $in: deckIds } } },
      { $group: { _id: '$deckId', count: { $sum: 1 } } },
    ]);
    const cardCountMap = new Map(cardCounts.map((c) => [String(c._id), c.count]));
    const totalCards = cardCounts.reduce((sum, c) => sum + c.count, 0);

    // The latest result for each flashcard this user has studied
    const latest = await StudyProgress.aggregate([
      { $match: { userId, deckId: { $in: deckIds } } },
      { $sort: { studiedAt: -1 } },
      {
        $group: {
          _id: '$flashcardId',
          deckId: { $first: '$deckId' },
          result: { $first: '$result' },
          studiedAt: { $first: '$studiedAt' },
        },
      },
    ]);

    const cardsStudied = latest.length;
    const known = latest.filter((item) => item.result === 'known').length;
    const needsReview = cardsStudied - known;

    // Per-deck numbers (used for "recently studied decks")
    const perDeck = new Map();
    for (const item of latest) {
      const key = String(item.deckId);
      const entry = perDeck.get(key) || { studied: 0, known: 0, lastStudied: null };
      entry.studied += 1;
      if (item.result === 'known') entry.known += 1;
      if (!entry.lastStudied || item.studiedAt > entry.lastStudied) {
        entry.lastStudied = item.studiedAt;
      }
      perDeck.set(key, entry);
    }

    const recentDecks = decks
      .filter((d) => perDeck.has(String(d._id)))
      .map((d) => {
        const stats = perDeck.get(String(d._id));
        return {
          _id: d._id,
          title: d.title,
          category: d.category,
          cardCount: cardCountMap.get(String(d._id)) || 0,
          studiedCount: stats.studied,
          knownCount: stats.known,
          lastStudied: stats.lastStudied,
        };
      })
      .sort((a, b) => new Date(b.lastStudied) - new Date(a.lastStudied))
      .slice(0, 4);

    res.json({
      totalDecks: decks.length,
      totalCards,
      cardsStudied,
      known,
      needsReview,
      recentDecks,
    });
  } catch (error) {
    next(error);
  }
};