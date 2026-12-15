const Contact = require('../models/Contact');
const {
  createHttpError,
  assertValidObjectId,
  escapeRegex,
} = require('../utils/httpError');

// GET /api/contacts
async function getContacts(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const filter = { user: req.user._id };

    if (search) {
      const regex = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const contacts = await Contact.find(filter).sort({ name: 1, createdAt: -1 });
    res.json(contacts);
  } catch (err) {
    next(err);
  }
}

// POST /api/contacts
async function createContact(req, res, next) {
  try {
    const { name, email, phone } = req.body || {};
    const contact = await Contact.create({
      user: req.user._id,
      name,
      email,
      phone,
    });
    res.status(201).json(contact);
  } catch (err) {
    next(err);
  }
}

// PUT /api/contacts/:id
async function updateContact(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'contact ID');

    const { name, email, phone } = req.body || {};
    const updated = await Contact.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { name, email, phone },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      throw createHttpError(404, 'Contact not found');
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/contacts/:id
async function deleteContact(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'contact ID');

    const deleted = await Contact.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!deleted) {
      throw createHttpError(404, 'Contact not found');
    }

    res.json({ message: 'Contact deleted', id: deleted._id });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getContacts,
  createContact,
  updateContact,
  deleteContact,
};
