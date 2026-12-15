const Message = require('../models/Message');
const { createHttpError } = require('../utils/httpError');

/**
 * Persist a chat message while guarding against duplicate clientMessageId submissions.
 */
async function saveUniqueMessage({ userId, username, text, clientMessageId }) {
  const trimmedText = typeof text === 'string' ? text.trim() : '';
  const trimmedUsername = typeof username === 'string' ? username.trim() : '';

  if (!trimmedUsername) {
    throw createHttpError(400, 'Username is required');
  }
  if (!trimmedText) {
    throw createHttpError(400, 'Message text cannot be empty');
  }

  const normalizedClientId =
    typeof clientMessageId === 'string' && clientMessageId.trim()
      ? clientMessageId.trim()
      : undefined;

  if (normalizedClientId) {
    const existing = await Message.findOne({
      user: userId,
      clientMessageId: normalizedClientId,
    });
    if (existing) {
      return { message: existing, duplicate: true };
    }
  }

  try {
    const created = await Message.create({
      user: userId,
      username: trimmedUsername,
      text: trimmedText,
      ...(normalizedClientId ? { clientMessageId: normalizedClientId } : {}),
    });
    return { message: created, duplicate: false };
  } catch (err) {
    if (err.code === 11000 && normalizedClientId) {
      const existing = await Message.findOne({
        user: userId,
        clientMessageId: normalizedClientId,
      });
      if (existing) {
        return { message: existing, duplicate: true };
      }
    }
    throw err;
  }
}

// GET /api/chat/messages
async function getMessages(_req, res, next) {
  try {
    const messages = await Message.find()
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(messages.reverse());
  } catch (err) {
    next(err);
  }
}

module.exports = {
  saveUniqueMessage,
  getMessages,
};
