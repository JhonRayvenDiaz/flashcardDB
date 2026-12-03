import express from 'express';
import { body } from 'express-validator';
import {
  getDecks,
  getCategories,
  getDeck,
  createDeck,
  updateDeck,
  deleteDeck,
} from '../controllers/deckController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

const deckRules = (required) => [
  required
    ? body('title').trim().notEmpty().withMessage('Deck title is required')
    : body('title').optional().trim().notEmpty().withMessage('Deck title cannot be empty'),
  body('title').optional().isLength({ max: 80 }).withMessage('Title cannot be longer than 80 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Description cannot be longer than 300 characters'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Category cannot be longer than 40 characters'),
];

router.route('/').get(getDecks).post(deckRules(true), validate, createDeck);

// Must come before '/:id', otherwise "categories" is read as an id
router.get('/categories', getCategories);

router
  .route('/:id')
  .get(getDeck)
  .put(deckRules(false), validate, updateDeck)
  .delete(deleteDeck);

export default router;