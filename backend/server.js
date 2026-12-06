import app from './app.js';
import connectDB from './config/db.js';

// Errors that nobody caught: write them in the terminal instead of failing silently
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  process.exit(1);
});

// --- Start the server only after the database connects ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Close the other backend terminal (or change PORT in backend/.env).`);
    } else {
      console.error('Server error:', error);
    }
    process.exit(1);
  });
});
