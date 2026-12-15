const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Note = require('../models/Note');
const Contact = require('../models/Contact');
const Student = require('../models/Student');
const Message = require('../models/Message');
const Book = require('../models/Book');
const Feedback = require('../models/Feedback');
const Event = require('../models/Event');
const QuizQuestion = require('../models/QuizQuestion');
const JobApplication = require('../models/JobApplication');
const { createHttpError } = require('../utils/httpError');

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw createHttpError(500, 'JWT_SECRET is not configured on the server');
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password, role = 'user' } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      throw createHttpError(400, 'Name must be at least 2 characters');
    }
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      throw createHttpError(400, 'Please enter a valid email address');
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw createHttpError(400, 'Password must be at least 6 characters');
    }
    if (!['user', 'admin'].includes(role)) {
      throw createHttpError(400, 'Role must be either user or admin');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw createHttpError(409, 'An account with this email already exists');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !email.trim()) {
      throw createHttpError(400, 'Email is required');
    }
    if (typeof password !== 'string' || !password) {
      throw createHttpError(400, 'Password is required');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      throw createHttpError(401, 'Invalid email or password');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw createHttpError(401, 'Invalid email or password');
    }

    const token = signToken(user);
    res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me
async function getMe(req, res) {
  res.json({ user: req.user.toSafeJSON() });
}

// GET /api/auth/overview
async function getDashboardOverview(req, res, next) {
  try {
    const userId = req.user._id;
    const [
      notesCount,
      contactsCount,
      studentsCount,
      messagesCount,
      booksCount,
      feedbackStats,
      eventsCount,
      quizCount,
      jobsCount,
    ] = await Promise.all([
      Note.countDocuments({ user: userId }),
      Contact.countDocuments({ user: userId }),
      Student.countDocuments(),
      Message.countDocuments(),
      Book.countDocuments(),
      Feedback.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            average: { $avg: '$rating' },
          },
        },
      ]),
      Event.countDocuments(),
      QuizQuestion.countDocuments(),
      JobApplication.countDocuments({ user: userId }),
    ]);

    const ratingSummary = feedbackStats[0] || { total: 0, average: 0 };

    res.json({
      notes: notesCount,
      contacts: contactsCount,
      students: studentsCount,
      messages: messagesCount,
      books: booksCount,
      feedbacks: ratingSummary.total,
      averageRating: Number((ratingSummary.average || 0).toFixed(2)),
      events: eventsCount,
      quizQuestions: quizCount,
      jobs: jobsCount,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  getDashboardOverview,
};
