import express from 'express';
import { body } from 'express-validator';
import { getStudyCards, recordProgress } from '../controllers/studyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.get('/decks/:deckId/study', protect, getStudyCards);

router.post(
  '/progress',
  protect,
  [
    body('flashcardId').isMongoId().withMessage('Invalid flashcard ID'),
    body('result')
      .isIn(['known', 'needs_review'])
      .withMessage('Result must be either known or needs_review'),
  ],
  validate,
  recordProgress
);

export default router;