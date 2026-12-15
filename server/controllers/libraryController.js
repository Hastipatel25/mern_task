const Book = require('../models/Book');
const BorrowRecord = require('../models/BorrowRecord');
const { createHttpError, assertValidObjectId } = require('../utils/httpError');

// GET /api/library/books
async function getLibraryData(req, res, next) {
  try {
    const borrowFilter =
      req.user.role === 'admin' ? {} : { status: 'borrowed' };

    const [books, borrows] = await Promise.all([
      Book.find().sort({ createdAt: -1 }),
      BorrowRecord.find(borrowFilter)
        .populate('book', 'title author')
        .populate('user', 'name role')
        .sort({ issuedAt: -1 }),
    ]);

    res.json({ books, borrows });
  } catch (err) {
    next(err);
  }
}

// POST /api/library/books
async function createBook(req, res, next) {
  try {
    const { title, author, availableCopies } = req.body || {};
    const copies = Number(availableCopies);

    if (!Number.isInteger(copies) || copies < 0) {
      throw createHttpError(400, 'Available copies must be a non-negative whole number');
    }

    const book = await Book.create({
      title,
      author,
      availableCopies: copies,
      addedBy: req.user._id,
    });

    res.status(201).json(book);
  } catch (err) {
    next(err);
  }
}

// PUT /api/library/books/:id
async function updateBook(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'book ID');

    const { title, author, availableCopies } = req.body || {};
    const copies = Number(availableCopies);

    if (!Number.isInteger(copies) || copies < 0) {
      throw createHttpError(400, 'Available copies must be a non-negative whole number');
    }

    const updated = await Book.findByIdAndUpdate(
      id,
      { title, author, availableCopies: copies },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      throw createHttpError(404, 'Book not found');
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/library/books/:id
async function deleteBook(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'book ID');

    const activeBorrows = await BorrowRecord.countDocuments({
      book: id,
      status: 'borrowed',
    });
    if (activeBorrows > 0) {
      throw createHttpError(400, 'Cannot delete a book that currently has borrowed copies');
    }

    const deleted = await Book.findByIdAndDelete(id);
    if (!deleted) {
      throw createHttpError(404, 'Book not found');
    }

    await BorrowRecord.deleteMany({ book: id });
    res.json({ message: 'Book deleted', id: deleted._id });
  } catch (err) {
    next(err);
  }
}

// POST /api/library/books/:id/issue
async function issueBook(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'book ID');

    const existingBook = await Book.findById(id);
    if (!existingBook) {
      throw createHttpError(404, 'Book not found');
    }

    const alreadyBorrowed = await BorrowRecord.findOne({
      book: id,
      user: req.user._id,
      status: 'borrowed',
    });
    if (alreadyBorrowed) {
      throw createHttpError(409, 'You already have a borrowed copy of this book');
    }

    const updatedBook = await Book.findOneAndUpdate(
      { _id: id, availableCopies: { $gt: 0 } },
      { $inc: { availableCopies: -1 } },
      { returnDocument: 'after' }
    );

    if (!updatedBook) {
      throw createHttpError(400, 'No copies available to issue');
    }

    const borrow = await BorrowRecord.create({
      book: id,
      user: req.user._id,
      status: 'borrowed',
      issuedAt: new Date(),
    });

    const populatedBorrow = await BorrowRecord.findById(borrow._id)
      .populate('book', 'title author')
      .populate('user', 'name role');

    res.status(201).json({
      book: updatedBook,
      borrow: populatedBorrow,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/library/borrows/:borrowId/return
async function returnBook(req, res, next) {
  try {
    const { borrowId } = req.params;
    assertValidObjectId(borrowId, 'borrow record ID');

    const borrow = await BorrowRecord.findById(borrowId);
    if (!borrow) {
      throw createHttpError(404, 'Borrow record not found');
    }

    const isOwner = borrow.user.equals(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      throw createHttpError(403, 'You can only return books you borrowed');
    }

    if (borrow.status === 'returned') {
      throw createHttpError(400, 'This book has already been returned');
    }

    borrow.status = 'returned';
    borrow.returnedAt = new Date();
    await borrow.save();

    const updatedBook = await Book.findByIdAndUpdate(
      borrow.book,
      { $inc: { availableCopies: 1 } },
      { returnDocument: 'after' }
    );

    const populatedBorrow = await BorrowRecord.findById(borrow._id)
      .populate('book', 'title author')
      .populate('user', 'name role');

    res.json({
      book: updatedBook,
      borrow: populatedBorrow,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getLibraryData,
  createBook,
  updateBook,
  deleteBook,
  issueBook,
  returnBook,
};
