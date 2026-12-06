import express from 'express';
import { body } from 'express-validator';
import {
  startQuiz,
  submitQuizAnswer,
  completeQuiz,
  getQuizHistory,
  getQuizReview,
  getActiveQuiz,
  discardQuiz,
} from '../controllers/quizController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();
router.use(protect);

router.get('/history', getQuizHistory);
router.get('/active', getActiveQuiz);
router.post(
  '/start',
  [
    body('deckId').isMongoId().withMessage('Select a valid deck.'),
    body('quizType').isIn(['multiple_choice', 'short_answer']).withMessage('Choose a valid quiz type.'),
    body('difficulty').optional().isIn(['easy', 'medium', 'hard']).withMessage('Choose an easy, medium, or hard difficulty.'),
    body('questionCount').isInt({ min: 1, max: 30 }).withMessage('Question count must be between 1 and 30.'),
  ],
  validate,
  startQuiz
);
router.post(
  '/:attemptId/answer',
  [
    body('questionIndex').isInt({ min: 0 }).withMessage('Invalid question number.'),
    body('answer').isString().trim().notEmpty().isLength({ max: 1000 }).withMessage('An answer is required.'),
  ],
  validate,
  submitQuizAnswer
);
router.post('/:attemptId/complete', completeQuiz);
router.get('/:attemptId/review', getQuizReview);
router.delete('/:attemptId', discardQuiz);

export default router;
