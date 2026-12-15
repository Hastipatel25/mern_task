const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { saveUniqueMessage } = require('../controllers/chatController');

function registerChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required for chat'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired chat token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('send_message', async (payload, callback) => {
      try {
        const { username, text, clientMessageId } = payload || {};
        const effectiveUsername =
          typeof username === 'string' && username.trim()
            ? username.trim()
            : socket.user.name;

        const { message, duplicate } = await saveUniqueMessage({
          userId: socket.user._id,
          username: effectiveUsername,
          text,
          clientMessageId,
        });

        if (!duplicate) {
          io.emit('receive_message', message);
        }

        if (typeof callback === 'function') {
          callback({ ok: true, message, duplicate });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ ok: false, message: err.message || 'Failed to send message' });
        } else {
          socket.emit('chat_error', {
            message: err.message || 'Failed to send message',
          });
        }
      }
    });
  });
}

module.exports = registerChatSocket;
