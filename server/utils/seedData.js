const Book = require('../models/Book');
const Event = require('../models/Event');
const QuizQuestion = require('../models/QuizQuestion');

async function seedInitialData() {
  const [quizCount, bookCount, eventCount] = await Promise.all([
    QuizQuestion.countDocuments(),
    Book.countDocuments(),
    Event.countDocuments(),
  ]);

  if (quizCount === 0) {
    await QuizQuestion.insertMany([
      {
        category: 'MongoDB',
        question: 'Which Mongoose method is used to reference documents from another collection in query results?',
        options: ['aggregate()', 'populate()', 'lean()', 'skip()'],
        correctOptionIndex: 1,
      },
      {
        category: 'Express',
        question: 'Which Express middleware parses incoming JSON request bodies into req.body?',
        options: ['express.urlencoded()', 'express.static()', 'express.json()', 'cors()'],
        correctOptionIndex: 2,
      },
      {
        category: 'React',
        question: 'Which React hook is best suited for memoizing derived values between renders?',
        options: ['useMemo', 'useRef', 'useEffect', 'useId'],
        correctOptionIndex: 0,
      },
      {
        category: 'Security',
        question: 'Why is bcryptjs used before storing user passwords in MongoDB?',
        options: [
          'To compress database storage',
          'To securely hash passwords with a salt',
          'To encrypt JWT tokens in localStorage',
          'To validate email formatting',
        ],
        correctOptionIndex: 1,
      },
      {
        category: 'Realtime',
        question: 'Which protocol/library enables bidirectional real-time event messaging in this app?',
        options: ['Multer', 'Socket.io', 'Mongoose', 'Dotenv'],
        correctOptionIndex: 1,
      },
      {
        category: 'MongoDB',
        question: 'Which combination of Mongoose query methods implements server-side pagination?',
        options: [
          'sort() and select()',
          'skip() and limit()',
          'match() and group()',
          'find() and save()',
        ],
        correctOptionIndex: 1,
      },
    ]);
  }

  if (bookCount === 0) {
    await Book.insertMany([
      {
        title: 'Clean Code',
        author: 'Robert C. Martin',
        availableCopies: 3,
      },
      {
        title: 'Designing Data-Intensive Applications',
        author: 'Martin Kleppmann',
        availableCopies: 2,
      },
      {
        title: 'You Don\'t Know JS Yet',
        author: 'Kyle Simpson',
        availableCopies: 4,
      },
      {
        title: 'MongoDB: The Definitive Guide',
        author: 'Shannon Bradshaw',
        availableCopies: 1,
      },
    ]);
  }

  if (eventCount === 0) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    await Event.insertMany([
      {
        title: 'MERN Architecture Workshop',
        description: 'Hands-on session covering JWT auth, MongoDB aggregation, and Socket.io patterns.',
        date: new Date(now + 7 * dayMs),
        location: 'Innovation Lab 204',
        totalSeats: 30,
        availableSeats: 30,
      },
      {
        title: 'Full-Stack Career Prep Seminar',
        description: 'Resume reviews, system design tips, and mock interviews for graduating developers.',
        date: new Date(now + 14 * dayMs),
        location: 'Main Auditorium',
        totalSeats: 50,
        availableSeats: 50,
      },
      {
        title: 'Open Source Hackathon',
        description: 'Build and ship collaborative web apps in teams over a weekend sprint.',
        date: new Date(now + 21 * dayMs),
        location: 'Tech Hub Hall B',
        totalSeats: 20,
        availableSeats: 20,
      },
    ]);
  }
}

module.exports = seedInitialData;
