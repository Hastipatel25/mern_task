import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertBanner } from '../components/AlertBanner';
import { useAuth } from '../hooks/useAuth';
import { apiFetch } from '../utils/api';

const MODULES = [
  {
    key: 'notes',
    task: 'Task 1',
    title: 'Notes App',
    desc: 'Create, edit, delete, pin, and search your personal notes.',
    to: '/notes',
    unit: 'saved notes',
  },
  {
    key: 'contacts',
    task: 'Task 2',
    title: 'Contact Manager',
    desc: 'Manage private contacts with email, phone, and validation.',
    to: '/contacts',
    unit: 'contacts',
  },
  {
    key: 'profile',
    task: 'Task 3',
    title: 'User Profile',
    desc: 'Update profile info, upload JPG/PNG photo, and change password.',
    to: '/profile',
    unit: 'account',
  },
  {
    key: 'students',
    task: 'Task 4',
    title: 'Student Management',
    desc: 'Paginated student directory with search, sort, and Admin controls.',
    to: '/students',
    unit: 'students',
  },
  {
    key: 'messages',
    task: 'Task 5',
    title: 'Simple Chat App',
    desc: 'Real-time Socket.io messaging saved persistently in MongoDB.',
    to: '/chat',
    unit: 'messages',
  },
  {
    key: 'books',
    task: 'Task 6',
    title: 'Library Management',
    desc: 'Manage book inventory, issue copies, and track borrower returns.',
    to: '/library',
    unit: 'books',
  },
  {
    key: 'feedbacks',
    task: 'Task 7',
    title: 'Feedback & Rating',
    desc: 'Submit 1-5 ratings with MongoDB aggregation average scores.',
    to: '/feedback',
    unit: 'reviews',
  },
  {
    key: 'events',
    task: 'Task 8',
    title: 'Event Registration',
    desc: 'Browse upcoming events, check seat capacity, and register.',
    to: '/events',
    unit: 'events',
  },
  {
    key: 'quizQuestions',
    task: 'Task 9',
    title: 'Quiz App',
    desc: 'One-question-at-a-time quiz with secure server-side scoring.',
    to: '/quiz',
    unit: 'questions',
  },
  {
    key: 'jobs',
    task: 'Task 10',
    title: 'Job Application Tracker',
    desc: 'Track applications across Applied, Interview, Selected, and Rejected.',
    to: '/jobs',
    unit: 'applications',
  },
];

export function DashboardOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    apiFetch('/auth/overview')
      .then((data) => {
        if (!cancelled) {
          setStats(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Failed to load dashboard overview');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="module-stack">
      <section className="hero-banner">
        <div>
          <span className="eyebrow">Integrated MERN Workspace</span>
          <h1>Hello, {user?.name}</h1>
          <p>
            You are signed in as <strong>{user?.role}</strong>. Choose any of the 10
            modules below or from the sidebar to work with live MongoDB data.
          </p>
        </div>
        {stats && (
          <div className="hero-banner__metric">
            <span className="hero-metric__value">{stats.averageRating || '0.0'}</span>
            <span className="hero-metric__label">Avg Feedback Rating</span>
          </div>
        )}
      </section>

      <AlertBanner message={error} onDismiss={() => setError('')} />

      {loading ? (
        <div className="notes-state" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading workspace metrics...</p>
        </div>
      ) : (
        <div className="overview-grid">
          {MODULES.map((mod) => {
            const countValue =
              mod.key === 'profile'
                ? user?.role === 'admin'
                  ? 'Admin'
                  : 'Active'
                : stats?.[mod.key] ?? 0;

            return (
              <Link key={mod.key} to={mod.to} className="module-card">
                <div className="module-card__top">
                  <span className="module-card__task">{mod.task}</span>
                  <span className="module-card__stat">
                    {countValue} {mod.key === 'profile' ? '' : mod.unit}
                  </span>
                </div>
                <h3 className="module-card__title">{mod.title}</h3>
                <p className="module-card__desc">{mod.desc}</p>
                <span className="module-card__cta">Open module &rarr;</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
