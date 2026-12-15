import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '../components/AlertBanner';
import { StatusMessage } from '../components/StatusMessage';
import { useAuth } from '../hooks/useAuth';
import { apiFetch } from '../utils/api';

function formatEventDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    totalSeats: '25',
  });

  const [activeEventId, setActiveEventId] = useState(null);
  const [regName, setRegName] = useState(user?.name || '');
  const [regEmail, setRegEmail] = useState(user?.email || '');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/events');
      setEvents(data.events || []);
      setRegistrations(data.myRegistrations || []);
    } catch (err) {
      setError(err.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/events')
      .then((data) => {
        if (!cancelled) {
          setEvents(data.events || []);
          setRegistrations(data.myRegistrations || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load events');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateEvent(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const seats = Number(newEvent.totalSeats);
    if (!newEvent.title.trim() || !newEvent.date) {
      setError('Event title and date are required.');
      return;
    }
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Total seats must be at least 1.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/events', {
        method: 'POST',
        body: JSON.stringify({
          title: newEvent.title.trim(),
          description: newEvent.description.trim(),
          date: newEvent.date,
          location: newEvent.location.trim() || 'Main Auditorium',
          totalSeats: seats,
        }),
      });
      setNewEvent({
        title: '',
        description: '',
        date: '',
        location: '',
        totalSeats: '25',
      });
      setSuccess('Event created.');
      await loadEvents();
    } catch (err) {
      setError(err.message || 'Failed to create event');
    } finally {
      setSaving(false);
    }
  }

  async function handleRegister(e, eventId) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (regName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(regEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSaving(true);
    try {
      const data = await apiFetch(`/events/${eventId}/register`, {
        method: 'POST',
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
        }),
      });
      setActiveEventId(null);
      setSuccess(data.message || 'Registered successfully.');
      await loadEvents();
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEvent(eventId) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/events/${eventId}`, { method: 'DELETE' });
      setSuccess('Event deleted.');
      await loadEvents();
    } catch (err) {
      setError(err.message || 'Failed to delete event');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Event Registration</h1>
          <p className="page-subheading">
            Browse upcoming events, check live seat availability, and register with duplicate protection.
          </p>
        </div>
        <span className="stat-pill">{events.length} events</span>
      </div>

      <AlertBanner
        message={error}
        onRetry={loadEvents}
        onDismiss={() => setError('')}
      />
      <StatusMessage message={success} onDismiss={() => setSuccess('')} />

      <form className="panel" onSubmit={handleCreateEvent} noValidate>
        <h2 className="panel__title">Create New Event</h2>
        <div className="form-grid-4">
          <div className="field">
            <label htmlFor="ev-title" className="field__label">
              Event Title
            </label>
            <input
              id="ev-title"
              type="text"
              className="field__input"
              placeholder="React Summit"
              value={newEvent.title}
              onChange={(e) =>
                setNewEvent((p) => ({ ...p, title: e.target.value }))
              }
              disabled={saving}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="ev-date" className="field__label">
              Date &amp; Time
            </label>
            <input
              id="ev-date"
              type="datetime-local"
              className="field__input"
              value={newEvent.date}
              onChange={(e) =>
                setNewEvent((p) => ({ ...p, date: e.target.value }))
              }
              disabled={saving}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="ev-location" className="field__label">
              Location
            </label>
            <input
              id="ev-location"
              type="text"
              className="field__input"
              placeholder="Hall A"
              value={newEvent.location}
              onChange={(e) =>
                setNewEvent((p) => ({ ...p, location: e.target.value }))
              }
              disabled={saving}
            />
          </div>
          <div className="field">
            <label htmlFor="ev-seats" className="field__label">
              Total Seats
            </label>
            <input
              id="ev-seats"
              type="number"
              min="1"
              className="field__input"
              value={newEvent.totalSeats}
              onChange={(e) =>
                setNewEvent((p) => ({ ...p, totalSeats: e.target.value }))
              }
              disabled={saving}
              required
            />
          </div>
        </div>
        <div className="field" style={{ marginTop: '0.75rem' }}>
          <label htmlFor="ev-desc" className="field__label">
            Description
          </label>
          <input
            id="ev-desc"
            type="text"
            className="field__input"
            placeholder="Brief event summary..."
            value={newEvent.description}
            onChange={(e) =>
              setNewEvent((p) => ({ ...p, description: e.target.value }))
            }
            disabled={saving}
          />
        </div>
        <div className="panel__actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Creating...' : 'Add Event'}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="notes-state" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading events...</p>
        </div>
      ) : events.length === 0 ? (
        <div className="notes-state notes-state--empty">
          <h3>No events scheduled</h3>
          <p>Create an event above to open registrations.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {events.map((event) => {
            const isFull = event.availableSeats <= 0;
            const canDelete =
              event.createdBy === user?._id || user?.role === 'admin';
            const isRegistering = activeEventId === event._id;

            return (
              <article key={event._id} className="item-card">
                <div className="item-card__top">
                  <span
                    className={`stat-pill ${isFull ? 'stat-pill--danger' : ''}`}
                  >
                    {isFull
                      ? 'Seats Full'
                      : `${event.availableSeats} / ${event.totalSeats} seats left`}
                  </span>
                  <span className="muted-xs">{event.location}</span>
                </div>

                <h3 className="item-card__title">{event.title}</h3>
                <p className="muted-sm">{formatEventDate(event.date)}</p>
                {event.description && (
                  <p className="item-card__body">{event.description}</p>
                )}

                {isRegistering ? (
                  <form
                    className="module-stack-sm"
                    onSubmit={(e) => handleRegister(e, event._id)}
                    noValidate
                  >
                    <div className="field">
                      <label className="field__label">Your Name</label>
                      <input
                        type="text"
                        className="field__input"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        disabled={saving}
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="field__label">Your Email</label>
                      <input
                        type="email"
                        className="field__input"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        disabled={saving}
                        required
                      />
                    </div>
                    <div className="item-card__actions">
                      <button
                        type="submit"
                        className="btn btn--primary btn--sm"
                        disabled={saving}
                      >
                        Confirm Registration
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setActiveEventId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="item-card__footer">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      disabled={isFull || saving}
                      onClick={() => {
                        setActiveEventId(event._id);
                        setRegName(user?.name || '');
                        setRegEmail(user?.email || '');
                      }}
                    >
                      {isFull ? 'Full' : 'Register'}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        disabled={saving}
                        onClick={() => handleDeleteEvent(event._id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <section className="module-stack-sm">
        <h2 className="section-heading">
          My Event Registrations ({registrations.length})
        </h2>
        {registrations.length === 0 ? (
          <div className="notes-state notes-state--empty">
            <h3>No registrations yet</h3>
            <p>Select Register on any available event above to reserve a seat.</p>
          </div>
        ) : (
          <div className="panel table-panel">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date</th>
                    <th>Registered Name</th>
                    <th>Registered Email</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((reg) => (
                    <tr key={reg._id}>
                      <td>
                        <strong>{reg.event?.title || 'Event'}</strong>
                      </td>
                      <td>{formatEventDate(reg.event?.date)}</td>
                      <td>{reg.name}</td>
                      <td>{reg.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
