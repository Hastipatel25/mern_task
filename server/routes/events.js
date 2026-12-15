const express = require('express');
const {
  getEvents,
  createEvent,
  registerForEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', getEvents);
router.post('/', createEvent);
router.post('/:id/register', registerForEvent);
router.delete('/:id', deleteEvent);

module.exports = router;
