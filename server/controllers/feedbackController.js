const Feedback = require('../models/Feedback');
const { createHttpError, assertValidObjectId } = require('../utils/httpError');

async function getRatingStats() {
  const stats = await Feedback.aggregate([
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const summary = stats[0] || { averageRating: 0, totalReviews: 0 };
  return {
    averageRating: Number((summary.averageRating || 0).toFixed(2)),
    totalReviews: summary.totalReviews,
  };
}

// GET /api/feedback
async function getFeedback(req, res, next) {
  try {
    const filter = {};
    if (req.query.rating !== undefined && req.query.rating !== '') {
      const parsedRating = Number(req.query.rating);
      if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
        throw createHttpError(400, 'Rating filter must be a whole number between 1 and 5');
      }
      filter.rating = parsedRating;
    }

    const [feedbacks, stats] = await Promise.all([
      Feedback.find(filter)
        .populate('user', 'name avatar')
        .sort({ createdAt: -1 }),
      getRatingStats(),
    ]);

    res.json({
      feedbacks,
      ...stats,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/feedback
async function createFeedback(req, res, next) {
  try {
    const { rating, comment } = req.body || {};
    const parsedRating = Number(rating);

    if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      throw createHttpError(400, 'Rating must be a whole number between 1 and 5');
    }
    if (typeof comment !== 'string' || !comment.trim()) {
      throw createHttpError(400, 'Feedback comment is required');
    }

    const created = await Feedback.create({
      user: req.user._id,
      rating: parsedRating,
      comment: comment.trim(),
    });

    const [populated, stats] = await Promise.all([
      Feedback.findById(created._id).populate('user', 'name avatar'),
      getRatingStats(),
    ]);

    res.status(201).json({
      feedback: populated,
      ...stats,
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/feedback/:id
async function deleteFeedback(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'feedback ID');

    const feedback = await Feedback.findById(id);
    if (!feedback) {
      throw createHttpError(404, 'Feedback not found');
    }

    if (!feedback.user.equals(req.user._id) && req.user.role !== 'admin') {
      throw createHttpError(403, 'You can only delete your own feedback');
    }

    await feedback.deleteOne();
    const stats = await getRatingStats();

    res.json({
      message: 'Feedback deleted',
      id: feedback._id,
      ...stats,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getFeedback,
  createFeedback,
  deleteFeedback,
};
