// READ-ONLY database check. It never inserts, updates or deletes anything.
// Run from the backend folder:  npm run check:db
import 'dotenv/config';
import '../config/validateEnv.js';
import mongoose from 'mongoose';
import connectDB, { MAIN_DB, TEST_DB } from '../config/db.js';

await connectDB();
const db = mongoose.connection.db;

console.log(`\nConnected database: ${mongoose.connection.name}  ${mongoose.connection.name === MAIN_DB ? '(correct)' : '(WRONG!)'}`);

const collections = await db.listCollections().toArray();
console.log('\nCollections and document counts:');
for (const { name } of collections.sort((a, b) => a.name.localeCompare(b.name))) {
  console.log(`  ${name.padEnd(18)} ${await db.collection(name).countDocuments()}`);
}

// Unfinished quizzes (only counted here; see npm run cleanup:quizzes to remove old ones)
const attempts = db.collection('quizattempts');
const unfinished = await attempts.countDocuments({ status: 'in_progress' });
const unfinishedOld = await attempts.countDocuments({ status: 'in_progress', createdAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
console.log(`\nUnfinished quizzes: ${unfinished} (${unfinishedOld} older than 1 day)`);

// Records left behind by old automated tests (they are only COUNTED here, never deleted)
const users = db.collection('users');
const autotest = await users.countDocuments({ email: /^autotest-/ });
const modelTest = await users.countDocuments({ email: 'test-model@example.com' });
console.log(`\nLeftover test users in "${MAIN_DB}": autotest-* = ${autotest}, test-model@example.com = ${modelTest}`);
if (autotest + modelTest > 0) {
  console.log('  These came from old tests. Review them in Atlas and delete them yourself if you agree.');
}

// Check the other databases on the cluster (needs Atlas permission; skipped if not allowed)
try {
  const { databases } = await mongoose.connection.getClient().db().admin().listDatabases();
  const names = databases.map((d) => d.name).filter((n) => !['admin', 'local', 'config'].includes(n));
  console.log(`\nYour databases on this cluster: ${names.join(', ') || '(none)'}`);
  if (names.includes('test')) console.log('  Note: a "test" database exists. The app does not use it. Check whether it holds anything you need.');
  console.log(`  "${TEST_DB}" ${names.includes(TEST_DB) ? 'exists' : 'will be created the first time you run npm test'}.`);
} catch {
  console.log('\n(Could not list databases: this Atlas user has no permission. That is fine.)');
}

await mongoose.disconnect();
