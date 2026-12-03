import 'dotenv/config';
import './config/validateEnv.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { sanitizeInput } from './middleware/sanitizeInput.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import deckRoutes from './routes/deckRoutes.js';
import flashcardRoutes from './routes/flashcardRoutes.js';
import studyRoutes from './routes/studyRoutes.js';
import quizRoutes from './routes/quizRoutes.js';

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Behind a hosting provider's proxy, this lets rate limiting see the real visitor IP
if (isProduction) app.set('trust proxy', 1);

// --- Security and global middleware ---
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '10kb' })); // refuse huge request bodies
app.use(sanitizeInput);

// --- Rate limiting ---
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_MAX) || 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many requests. Please wait a few minutes and try again.' },
});

// Stricter limit for login and register. Only failed attempts are counted.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many failed attempts. Please wait 15 minutes and try again.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// --- Routes ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Flashcard API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/decks', deckRoutes);
app.use('/api', flashcardRoutes);
app.use('/api', studyRoutes);
app.use('/api/quizzes', quizRoutes);

// --- Error handling (must come AFTER all routes) ---
app.use(notFound);
app.use(errorHandler);

// --- Start the server only after the database connects ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});