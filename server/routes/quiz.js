const express = require('express');
const {
  getQuestions,
  createQuestion,
  submitQuiz,
} = require('../controllers/quizController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/questions', getQuestions);
router.post('/questions', authorize('admin'), createQuestion);
router.post('/submit', submitQuiz);

module.exports = router;
