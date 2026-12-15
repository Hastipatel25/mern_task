const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const { createHttpError, assertValidObjectId } = require('../utils/httpError');

// GET /api/events
async function getEvents(req, res, next) {
  try {
    const [events, myRegistrations] = await Promise.all([
      Event.find().sort({ date: 1 }),
      EventRegistration.find({ user: req.user._id })
        .populate('event', 'title date location')
        .sort({ createdAt: -1 }),
    ]);

    res.json({ events, myRegistrations });
  } catch (err) {
    next(err);
  }
}

// POST /api/events
async function createEvent(req, res, next) {
  try {
    const { title, description = '', date, location = 'Main Auditorium', totalSeats } = req.body || {};

    if (typeof title !== 'string' || !title.trim()) {
      throw createHttpError(400, 'Event title is required');
    }

    const parsedDate = new Date(date);
    if (!date || Number.isNaN(parsedDate.getTime())) {
      throw createHttpError(400, 'Please provide a valid event date');
    }

    const seats = Number(totalSeats);
    if (!Number.isInteger(seats) || seats < 1) {
      throw createHttpError(400, 'Total seats must be a whole number of at least 1');
    }

    const event = await Event.create({
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      date: parsedDate,
      location: typeof location === 'string' && location.trim() ? location.trim() : 'Main Auditorium',
      totalSeats: seats,
      availableSeats: seats,
      createdBy: req.user._id,
    });

    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
}

// POST /api/events/:id/register
async function registerForEvent(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'event ID');

    const { name, email } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      throw createHttpError(400, 'Registrant name must be at least 2 characters');
    }
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      throw createHttpError(400, 'Please enter a valid email address');
    }

    const normalizedEmail = email.trim().toLowerCase();

    const event = await Event.findById(id);
    if (!event) {
      throw createHttpError(404, 'Event not found');
    }

    const existingRegistration = await EventRegistration.findOne({
      event: id,
      email: normalizedEmail,
    });
    if (existingRegistration) {
      throw createHttpError(409, 'This email is already registered for this event');
    }

    const updatedEvent = await Event.findOneAndUpdate(
      { _id: id, availableSeats: { $gt: 0 } },
      { $inc: { availableSeats: -1 } },
      { returnDocument: 'after' }
    );

    if (!updatedEvent) {
      throw createHttpError(400, 'All seats for this event are currently full');
    }

    let registration;
    try {
      registration = await EventRegistration.create({
        event: id,
        user: req.user._id,
        name: name.trim(),
        email: normalizedEmail,
      });
    } catch (createErr) {
      // Restore seat if registration creation fails (e.g. concurrent duplicate email)
      await Event.findByIdAndUpdate(id, { $inc: { availableSeats: 1 } });
      throw createErr;
    }

    const populatedRegistration = await EventRegistration.findById(registration._id)
      .populate('event', 'title date location');

    res.status(201).json({
      message: 'Successfully registered for event',
      event: updatedEvent,
      registration: populatedRegistration,
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/events/:id
async function deleteEvent(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'event ID');

    const event = await Event.findById(id);
    if (!event) {
      throw createHttpError(404, 'Event not found');
    }

    const isCreator = event.createdBy && event.createdBy.equals(req.user._id);
    if (!isCreator && req.user.role !== 'admin') {
      throw createHttpError(403, 'Only the event creator or an admin can delete this event');
    }

    await EventRegistration.deleteMany({ event: id });
    await event.deleteOne();

    res.json({ message: 'Event deleted', id: event._id });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getEvents,
  createEvent,
  registerForEvent,
  deleteEvent,
};
