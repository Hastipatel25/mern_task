require('dotenv').config();

const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const seedInitialData = require('./utils/seedData');
const registerChatSocket = require('./socket/chatSocket');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRouter = require('./routes/auth');
const notesRouter = require('./routes/notes');
const contactsRouter = require('./routes/contacts');
const profileRouter = require('./routes/profile');
const studentsRouter = require('./routes/students');
const chatRouter = require('./routes/chat');
const libraryRouter = require('./routes/library');
const feedbackRouter = require('./routes/feedback');
const eventsRouter = require('./routes/events');
const quizRouter = require('./routes/quiz');
const jobsRouter = require('./routes/jobs');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;
const CORS_ORIGIN = process.env.CLIENT_ORIGIN || '*';

const io = new Server(server, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});

registerChatSocket(io);

app.use(
  cors({
    origin: CORS_ORIGIN,
  })
);
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/notes', notesRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/profile', profileRouter);
app.use('/api/students', studentsRouter);
app.use('/api/chat', chatRouter);
app.use('/api/library', libraryRouter);
app.use('/api/feedback', feedbackRouter);
app.use('/api/events', eventsRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/jobs', jobsRouter);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();
    await seedInitialData();
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
