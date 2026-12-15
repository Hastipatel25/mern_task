const QuizQuestion = require('../models/QuizQuestion');
const QuizAttempt = require('../models/QuizAttempt');
const { createHttpError } = require('../utils/httpError');

// GET /api/quiz/questions
// Strictly excludes correctOptionIndex from API responses.
async function getQuestions(req, res, next) {
  try {
    const [questions, attempts] = await Promise.all([
      QuizQuestion.find().select('-correctOptionIndex -__v').sort({ createdAt: 1 }).lean(),
      QuizAttempt.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10),
    ]);

    res.json({ questions, attempts });
  } catch (err) {
    next(err);
  }
}

// POST /api/quiz/questions (Admin only)
async function createQuestion(req, res, next) {
  try {
    const { question, options, correctOptionIndex, category = 'MERN Stack' } = req.body || {};

    if (!Array.isArray(options) || options.length < 2) {
      throw createHttpError(400, 'Please provide at least 2 options');
    }

    const idx = Number(correctOptionIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= options.length) {
      throw createHttpError(400, 'Correct option index must match one of the options');
    }

    const created = await QuizQuestion.create({
      question,
      options: options.map((opt) => String(opt).trim()),
      correctOptionIndex: idx,
      category,
    });

    res.status(201).json({
      _id: created._id,
      question: created.question,
      options: created.options,
      category: created.category,
      createdAt: created.createdAt,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/quiz/submit
async function submitQuiz(req, res, next) {
  try {
    const { answers } = req.body || {};
    if (!Array.isArray(answers) || answers.length === 0) {
      throw createHttpError(400, 'Please answer at least one question before submitting');
    }

    const questions = await QuizQuestion.find().select('+correctOptionIndex');
    if (questions.length === 0) {
      throw createHttpError(400, 'No quiz questions are available to score');
    }

    const answerMap = new Map();
    for (const item of answers) {
      if (item && item.questionId !== undefined) {
        answerMap.set(String(item.questionId), Number(item.selectedOptionIndex));
      }
    }

    let score = 0;
    const results = questions.map((q) => {
      const selected = answerMap.has(q._id.toString())
        ? answerMap.get(q._id.toString())
        : null;
      const isCorrect = selected !== null && selected === q.correctOptionIndex;
      if (isCorrect) {
        score += 1;
      }
      return {
        questionId: q._id,
        selectedOptionIndex: selected,
        isCorrect,
      };
    });

    const totalQuestions = questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    const attempt = await QuizAttempt.create({
      user: req.user._id,
      score,
      totalQuestions,
      percentage,
    });

    res.json({
      score,
      totalQuestions,
      percentage,
      attempt,
      results,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getQuestions,
  createQuestion,
  submitQuiz,
};
