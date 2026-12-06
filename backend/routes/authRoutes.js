import express from 'express';
import { body } from 'express-validator';
import { register, login, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('fullName')
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage('Full name must be 2 to 60 characters'),
    body('email')
      .trim()
      .toLowerCase()
      .isEmail()
      .withMessage('Please enter a valid email address'),
    body('password')
      .isString()
      .isLength({ min: 8, max: 72 })
      .withMessage('Password must be 8 to 72 characters'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').trim().toLowerCase().isEmail().withMessage('Please enter a valid email address'),
    body('password').isString().notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.get('/me', protect, getMe);

export default router;