import Deck from '../models/Deck.js';
import Flashcard from '../models/Flashcard.js';
import StudyProgress from '../models/StudyProgress.js';

const DAYS = 14;
const HISTORY_PAGE_SIZE = 20;

// Only accept a real time zone name (for example "Asia/Manila"), otherwise use UTC
const validTimeZone = (tz) => {
  if (typeof tz !== 'string' || !tz) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
};

// Turns a date into "YYYY-MM-DD" in the given time zone
const dayKey = (date, timeZone) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

// GET /api/stats?tz=Asia/Manila
export const getStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const timeZone = validTimeZone(req.query.tz);

    const decks = await Deck.find({ userId }).select('title category').sort({ createdAt: -1 });
    const deckIds = decks.map((d) => d._id);

    // Number of flashcards in each deck
    const cardCounts = await Flashcard.aggregate([
      { $match: { deckId: { $in: deckIds } } },
      { $group: { _id: '$deckId', count: { $sum: 1 } } },
    ]);
    const cardMap = new Map(cardCounts.map((c) => [String(c._id), c.count]));
    const totalCards = cardCounts.reduce((sum, c) => sum + c.count, 0);

    // The latest result for each card the user has studied
    const latest = await StudyProgress.aggregate([
      { $match: { userId, deckId: { $in: deckIds } } },
      { $sort: { studiedAt: -1 } },
      {
        $group: {
          _id: '$flashcardId',
          deckId: { $first: '$deckId' },
          result: { $first: '$result' },
        },
      },
    ]);

    const studied = latest.length;
    const known = latest.filter((l) => l.result === 'known').length;
    const needsReview = studied - known;

    // Per-deck numbers
    const deckStats = new Map();
    for (const item of latest) {
      const key = String(item.deckId);
      const entry = deckStats.get(key) || { studied: 0, known: 0, needsReview: 0 };
      entry.studied += 1;
      if (item.result === 'known') entry.known += 1;
      else entry.needsReview += 1;
      deckStats.set(key, entry);
    }

    const perDeck = decks.map((deck) => {
      const s = deckStats.get(String(deck._id)) || { studied: 0, known: 0, needsReview: 0 };
      return {
        _id: deck._id,
        title: deck.title,
        category: deck.category,
        cardCount: cardMap.get(String(deck._id)) || 0,
        ...s,
      };
    });

    // Every click on Know It / Need to Review is one study action
    const totalReviews = await StudyProgress.countDocuments({
      userId,
      deckId: { $in: deckIds },
    });

    // Study activity for the last 14 days, grouped by day in the user's time zone
    const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000);
    const dailyRaw = await StudyProgress.aggregate([
      { $match: { userId, deckId: { $in: deckIds }, studiedAt: { $gte: since } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$studiedAt', timezone: timeZone } },
            result: '$result',
          },
          count: { $sum: 1 },
        },
      },
    ]);

    // Build a list with every day, so days with no studying show as 0
    const activity = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      activity.push({
        date: dayKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000), timeZone),
        known: 0,
        needsReview: 0,
      });
    }
    for (const row of dailyRaw) {
      const day = activity.find((a) => a.date === row._id.day);
      if (!day) continue;
      if (row._id.result === 'known') day.known = row.count;
      else day.needsReview = row.count;
    }

    res.json({
      totalDecks: decks.length,
      totalCards,
      studied,
      known,
      needsReview,
      notStudied: Math.max(totalCards - studied, 0),
      totalReviews,
      perDeck,
      activity,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/stats/history?page=1
export const getHistory = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const filter = { userId: req.user._id };

    const total = await StudyProgress.countDocuments(filter);
    const records = await StudyProgress.find(filter)
      .sort({ studiedAt: -1, _id: -1 })
      .skip((page - 1) * HISTORY_PAGE_SIZE)
      .limit(HISTORY_PAGE_SIZE)
      .populate('deckId', 'title')
      .populate('flashcardId', 'question');

    res.json({
      total,
      page,
      hasMore: page * HISTORY_PAGE_SIZE < total,
      items: records.map((r) => ({
        _id: r._id,
        result: r.result,
        studiedAt: r.studiedAt,
        deckTitle: r.deckId?.title || 'Deleted deck',
        question: r.flashcardId?.question || 'Deleted card',
      })),
    });
  } catch (error) {
    next(error);
  }
};