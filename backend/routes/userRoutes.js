import express from 'express';
import { body } from 'express-validator';
import { getProfile, updateProfile, changePassword } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

// Every route in this file requires a logged-in user
router.use(protect);

router.get('/profile', getProfile);

router.put(
  '/profile',
  [
    body('fullName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage('Full name must be 2 to 60 characters'),
    body('email')
      .optional()
      .trim()
      .toLowerCase()
      .isEmail()
      .withMessage('Please enter a valid email address'),
  ],
  validate,
  updateProfile
);

router.put(
  '/password',
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isString()
      .isLength({ min: 8, max: 72 })
      .withMessage('New password must be 8 to 72 characters'),
  ],
  validate,
  changePassword
);

export default router;