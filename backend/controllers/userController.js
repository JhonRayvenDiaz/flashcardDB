import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const userResponse = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  createdAt: user.createdAt,
});

// GET /api/users/profile
export const getProfile = (req, res) => {
  res.json(userResponse(req.user));
};

// PUT /api/users/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { fullName, email } = req.body;
    const user = req.user;

    if (email && email !== user.email) {
      const taken = await User.findOne({ email, _id: { $ne: user._id } });
      if (taken) {
        res.status(400);
        throw new Error('That email is already in use');
      }
      user.email = email;
    }
    if (fullName) user.fullName = fullName;

    await user.save();
    res.json(userResponse(user));
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/password
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+passwordHash');
    const matches = await bcrypt.compare(currentPassword, user.passwordHash);

    if (!matches) {
      res.status(400);
      throw new Error('Current password is incorrect');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};