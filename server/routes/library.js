const express = require('express');
const {
  getLibraryData,
  createBook,
  updateBook,
  deleteBook,
  issueBook,
  returnBook,
} = require('../controllers/libraryController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/books', getLibraryData);
router.post('/books', createBook);
router.put('/books/:id', updateBook);
router.delete('/books/:id', deleteBook);
router.post('/books/:id/issue', issueBook);
router.post('/borrows/:borrowId/return', returnBook);

module.exports = router;
