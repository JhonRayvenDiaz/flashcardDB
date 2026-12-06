import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

// A real bcrypt hash of a random password. It is only used to keep login timing equal.
const DUMMY_HASH = '$2b$10$xuBaTe.LNzv9xkKY/c1Puer9UDwGBdAyhrzhimNMx6TYHDfNlyRWi';

// Shape of the user data we send back (never includes the password hash)
const userResponse = (user, token) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  createdAt: user.createdAt,
  ...(token && { token }),
});

// POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const { fullName, email, password } = req.body;

    const exists = await User.findOne({ email });
    if (exists) {
      res.status(400);
      throw new Error('That email is already registered');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ fullName, email, passwordHash });

    res.status(201).json(userResponse(user, generateToken(user._id)));
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // passwordHash is hidden by default, so we ask for it explicitly
    const user = await User.findOne({ email }).select('+passwordHash');
    // Always run bcrypt, even for unknown emails, so the response time does not reveal which emails exist
    const passwordMatches =
      (await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH)) && Boolean(user);

    if (!passwordMatches) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    res.json(userResponse(user, generateToken(user._id)));
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me  (returns the currently logged-in user)
export const getMe = (req, res) => {
  res.json(userResponse(req.user));
};