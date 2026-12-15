const express = require('express');
const { getMessages } = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/messages', getMessages);

module.exports = router;
