// Removes OLD UNFINISHED quiz attempts only. Completed quizzes are never touched.
// It does nothing unless you add --apply (without it, it only shows what it would delete).
//   npm run cleanup:quizzes                 -> preview, attempts older than 7 days
//   npm run cleanup:quizzes -- --days 30    -> preview, older than 30 days
//   npm run cleanup:quizzes -- --apply      -> really delete them
import 'dotenv/config';
import '../config/validateEnv.js';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import QuizAttempt from '../models/QuizAttempt.js';

const apply = process.argv.includes('--apply');
const daysIndex = process.argv.indexOf('--days');
const days = daysIndex !== -1 ? Number(process.argv[daysIndex + 1]) : 7;
if (!Number.isFinite(days) || days < 1) {
  console.error('--days must be a number of 1 or more.');
  process.exit(1);
}

await connectDB();

const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const filter = { status: 'in_progress', createdAt: { $lt: cutoff } };
const count = await QuizAttempt.countDocuments(filter);
const total = await QuizAttempt.countDocuments({});
const completed = await QuizAttempt.countDocuments({ status: 'completed' });

console.log(`\nDatabase: ${mongoose.connection.name}`);
console.log(`Quiz attempts: ${total} total, ${completed} completed (these are never touched)`);
console.log(`Unfinished attempts older than ${days} days: ${count}`);

if (count === 0) {
  console.log('Nothing to clean up.');
} else if (!apply) {
  console.log('\nPreview only. Nothing was deleted. Run again with --apply to delete these unfinished attempts.');
} else {
  const result = await QuizAttempt.deleteMany(filter);
  console.log(`\nDeleted ${result.deletedCount} unfinished attempts.`);
}

await mongoose.disconnect();
