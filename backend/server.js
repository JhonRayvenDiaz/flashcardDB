import app from './app.js';
import connectDB from './config/db.js';

// --- Start the server only after the database connects ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
