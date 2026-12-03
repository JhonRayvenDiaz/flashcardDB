import mongoose from 'mongoose';

const studyProgressSchema = new mongoose.Schema({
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
  flashcardId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Flashcard',
    required: true,
  },
  result: {
    type: String,
    enum: {
      values: ['known', 'needs_review'],
      message: 'Result must be either known or needs_review',
    },
    required: [true, 'Result is required'],
  },
  studiedAt: {
    type: Date,
    default: Date.now,
  },
});

// Speeds up "latest result for each card" lookups used by statistics
studyProgressSchema.index({ userId: 1, flashcardId: 1, studiedAt: -1 });

const StudyProgress = mongoose.model('StudyProgress', studyProgressSchema);

export default StudyProgress;