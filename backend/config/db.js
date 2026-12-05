import mongoose from 'mongoose';

export const MAIN_DB = 'flashlearn';
export const TEST_DB = 'flashlearn_test';

// Decides which database this process may use.
// - Normal run (dev/production): only "flashlearn" is allowed.
// - Automated tests (NODE_ENV=test): only "flashlearn_test" is allowed.
// Anything else stops the program BEFORE it connects, so real data is never touched by mistake.
export const resolveDbName = (env = process.env) => {
  const isTest = env.NODE_ENV === 'test';
  const dbName = (env.DB_NAME || (isTest ? TEST_DB : MAIN_DB)).trim();

  if (isTest && dbName !== TEST_DB) {
    throw new Error(`Tests may only use the "${TEST_DB}" database (got "${dbName}"). Nothing was touched.`);
  }
  if (!isTest && dbName !== MAIN_DB) {
    throw new Error(`The app must use the "${MAIN_DB}" database (got "${dbName}"). Check DB_NAME in backend/.env.`);
  }
  return dbName;
};

const connectDB = async () => {
  try {
    const dbName = resolveDbName();
    // dbName here wins over any database name written inside MONGO_URI
    const conn = await mongoose.connect(process.env.MONGO_URI, { dbName });

    if (conn.connection.name !== dbName) {
      throw new Error(`Connected to "${conn.connection.name}" but expected "${dbName}".`);
    }

    console.log(`MongoDB connected: ${conn.connection.host}`);
    console.log(`MongoDB database: ${conn.connection.name}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
