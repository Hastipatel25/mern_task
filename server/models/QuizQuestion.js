const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: [400, 'Question cannot exceed 400 characters'],
    },
    options: {
      type: [String],
      required: [true, 'Options are required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 2 && arr.every((o) => typeof o === 'string' && o.trim().length > 0),
        message: 'At least 2 non-empty options are required',
      },
    },
    correctOptionIndex: {
      type: Number,
      required: [true, 'Correct option index is required'],
      min: [0, 'Correct option index cannot be negative'],
      select: false,
    },
    category: {
      type: String,
      trim: true,
      default: 'MERN Stack',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('QuizQuestion', quizQuestionSchema);
