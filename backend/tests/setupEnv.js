// MUST be the first import of every automated test file.
// It switches the app into test mode before .env is read, so tests can only
// ever connect to the "flashlearn_test" database, never to "flashlearn".
process.env.NODE_ENV = 'test';
process.env.DB_NAME = 'flashlearn_test';
