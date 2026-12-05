import './tests/setupEnv.js'; // forces the flashlearn_test database
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Deck from './models/Deck.js';
import Flashcard from './models/Flashcard.js';
import StudyProgress from './models/StudyProgress.js';

await connectDB();

// Create the collections and indexes in MongoDB
await Promise.all([
  User.init(),
  Deck.init(),
  Flashcard.init(),
  StudyProgress.init(),
]);

// Insert one linked set of test records
const user = await User.create({
  fullName: 'Test Student',
  email: 'test-model@example.com',
  passwordHash: 'not-a-real-hash',
});
const deck = await Deck.create({
  userId: user._id,
  title: 'Test Deck',
  category: 'Testing',
});
const card = await Flashcard.create({
  deckId: deck._id,
  question: 'What is 2 + 2?',
  answer: '4',
});
await StudyProgress.create({
  userId: user._id,
  deckId: deck._id,
  flashcardId: card._id,
  result: 'known',
});

console.log('All four models saved data successfully.');

// Clean up the test records (the empty collections stay)
await StudyProgress.deleteMany({ userId: user._id });
await Flashcard.deleteMany({ deckId: deck._id });
await Deck.deleteMany({ userId: user._id });
await User.deleteMany({ _id: user._id });

console.log('Test records deleted. Models work!');
await mongoose.disconnect();