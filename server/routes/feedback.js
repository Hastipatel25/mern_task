const express = require('express');
const {
  getFeedback,
  createFeedback,
  deleteFeedback,
} = require('../controllers/feedbackController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', getFeedback);
router.post('/', createFeedback);
router.delete('/:id', deleteFeedback);

module.exports = router;
