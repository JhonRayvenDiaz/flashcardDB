import mongoose from 'mongoose';

const quizQuestionSchema = new mongoose.Schema(
  {
    flashcardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Flashcard',
      required: true,
    },
    question: { type: String, required: true, trim: true },
    expectedAnswer: { type: String, required: true, trim: true },
    options: { type: [String], default: [] },
    userAnswer: { type: String, default: null },
    isCorrect: { type: Boolean, default: null },
    answeredAt: { type: Date, default: null },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    deckId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deck',
      required: true,
      index: true,
    },
    quizType: {
      type: String,
      enum: ['multiple_choice', 'short_answer'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
      required: true,
    },
    questions: { type: [quizQuestionSchema], validate: [(v) => v.length > 0, 'A quiz must contain at least one question'] },
    score: { type: Number, default: null, min: 0 },
    scorePercentage: { type: Number, default: null, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
      index: true,
    },
    completedAt: { type: Date, default: null },
    // Only set while the quiz is unfinished. MongoDB removes the unfinished attempt after this time.
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ userId: 1, createdAt: -1 });
// Automatic cleanup of abandoned quizzes. Completed quizzes and old records without expiresAt are never touched.
quizAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, partialFilterExpression: { status: 'in_progress' } });

const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);
export default QuizAttempt;
