const express = require('express');
const Note = require('../models/Note');
const { protect } = require('../middleware/auth');
const {
  createHttpError,
  assertValidObjectId,
  escapeRegex,
} = require('../utils/httpError');

const router = express.Router();

router.use(protect);

// GET /api/notes - Fetch current user's notes (pinned first, newest updated first), optional title search
router.get('/', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const filter = { user: req.user._id };

    if (search) {
      filter.title = { $regex: escapeRegex(search), $options: 'i' };
    }

    const notes = await Note.find(filter).sort({ pinned: -1, updatedAt: -1 });
    res.json(notes);
  } catch (err) {
    next(err);
  }
});

// POST /api/notes - Create a new note for current user
router.post('/', async (req, res, next) => {
  try {
    const { title, content, pinned = false } = req.body || {};

    if (typeof title !== 'string' || !title.trim()) {
      throw createHttpError(400, 'Title is required');
    }
    if (typeof content !== 'string' || !content.trim()) {
      throw createHttpError(400, 'Content is required');
    }

    const note = await Note.create({
      user: req.user._id,
      title: title.trim(),
      content: content.trim(),
      pinned: Boolean(pinned),
    });

    res.status(201).json(note);
  } catch (err) {
    next(err);
  }
});

// PUT /api/notes/:id - Update an existing note owned by current user
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'note ID');

    const { title, content, pinned } = req.body || {};

    if (typeof title !== 'string' || !title.trim()) {
      throw createHttpError(400, 'Title is required');
    }
    if (typeof content !== 'string' || !content.trim()) {
      throw createHttpError(400, 'Content is required');
    }

    const updates = {
      title: title.trim(),
      content: content.trim(),
    };

    if (typeof pinned === 'boolean') {
      updates.pinned = pinned;
    }

    const updatedNote = await Note.findOneAndUpdate(
      { _id: id, user: req.user._id },
      updates,
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!updatedNote) {
      throw createHttpError(404, 'Note not found');
    }

    res.json(updatedNote);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notes/:id/pin - Toggle or explicitly set pinned status for current user's note
router.patch('/:id/pin', async (req, res, next) => {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'note ID');

    const note = await Note.findOne({ _id: id, user: req.user._id });
    if (!note) {
      throw createHttpError(404, 'Note not found');
    }

    if (req.body && typeof req.body.pinned === 'boolean') {
      note.pinned = req.body.pinned;
    } else {
      note.pinned = !note.pinned;
    }

    await note.save();
    res.json(note);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/notes/:id - Delete current user's note
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'note ID');

    const deletedNote = await Note.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!deletedNote) {
      throw createHttpError(404, 'Note not found');
    }

    res.json({ message: 'Note deleted', id: deletedNote._id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
