import mongoose from 'mongoose';

const deckSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Deck title is required'],
      trim: true,
      maxlength: [80, 'Title cannot be longer than 80 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot be longer than 300 characters'],
      default: '',
    },
    category: {
      type: String,
      trim: true,
      maxlength: [40, 'Category cannot be longer than 40 characters'],
      default: 'General',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const Deck = mongoose.model('Deck', deckSchema);

export default Deck;