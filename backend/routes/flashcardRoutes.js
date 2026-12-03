import express from 'express';
import { body } from 'express-validator';
import {
  getCards,
  createCard,
  updateCard,
  deleteCard,
} from '../controllers/flashcardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const cardRules = (required) => [
  required
    ? body('question').trim().notEmpty().withMessage('Question is required')
    : body('question').optional().trim().notEmpty().withMessage('Question cannot be empty'),
  body('question').optional().isLength({ max: 500 }).withMessage('Question cannot be longer than 500 characters'),
  required
    ? body('answer').trim().notEmpty().withMessage('Answer is required')
    : body('answer').optional().trim().notEmpty().withMessage('Answer cannot be empty'),
  body('answer').optional().isLength({ max: 1000 }).withMessage('Answer cannot be longer than 1000 characters'),
  body('difficulty').optional().isIn(['easy', 'medium', 'hard']).withMessage('Difficulty must be easy, medium, or hard'),
];

// Cards inside a deck
router
  .route('/decks/:deckId/cards')
  .get(protect, getCards)
  .post(protect, cardRules(true), validate, createCard);

// A single card
router
  .route('/cards/:id')
  .put(protect, cardRules(false), validate, updateCard)
  .delete(protect, deleteCard);

export default router;