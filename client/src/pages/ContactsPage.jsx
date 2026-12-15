import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '../components/AlertBanner';
import { StatusMessage } from '../components/StatusMessage';
import { apiFetch } from '../utils/api';

const PHONE_REGEX = /^[+\d][\d\s()-]{6,19}$/;
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

function validateContact({ name, email, phone }) {
  if (name.trim().length < 2) return 'Name must be at least 2 characters.';
  if (!EMAIL_REGEX.test(email.trim())) return 'Please enter a valid email address.';
  if (!PHONE_REGEX.test(phone.trim())) {
    return 'Please enter a valid phone number (7 to 20 digits/symbols).';
  }
  return '';
}

export function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '' });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/contacts');
      setContacts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/contacts')
      .then((data) => {
        if (!cancelled) {
          setContacts(Array.isArray(data) ? data : []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load contacts');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const validationError = validateContact({ name, email, phone });
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      const created = await apiFetch('/contacts', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
        }),
      });
      setContacts((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      setName('');
      setEmail('');
      setPhone('');
      setSuccess('Contact added successfully.');
    } catch (err) {
      setError(err.message || 'Failed to create contact');
    } finally {
      setSaving(false);
    }
  }

  function startEdit(contact) {
    setEditingId(contact._id);
    setEditForm({
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
    });
    setConfirmDeleteId(null);
    setError('');
  }

  async function handleUpdate(e, id) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const validationError = validateContact(editForm);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      const updated = await apiFetch(`/contacts/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editForm.name.trim(),
          email: editForm.email.trim(),
          phone: editForm.phone.trim(),
        }),
      });
      setContacts((prev) =>
        prev
          .map((c) => (c._id === id ? updated : c))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setEditingId(null);
      setSuccess('Contact updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update contact');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/contacts/${id}`, { method: 'DELETE' });
      setContacts((prev) => prev.filter((c) => c._id !== id));
      setConfirmDeleteId(null);
      setSuccess('Contact deleted.');
    } catch (err) {
      setError(err.message || 'Failed to delete contact');
    } finally {
      setSaving(false);
    }
  }

  const query = search.trim().toLowerCase();
  const visibleContacts = query
    ? contacts.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.email.toLowerCase().includes(query) ||
          c.phone.toLowerCase().includes(query)
      )
    : contacts;

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Contact Manager</h1>
          <p className="page-subheading">
            Store and manage your personal contacts with validated names, emails, and phones.
          </p>
        </div>
        <span className="stat-pill">{contacts.length} contacts</span>
      </div>

      <AlertBanner
        message={error}
        onRetry={loadContacts}
        onDismiss={() => setError('')}
      />
      <StatusMessage message={success} onDismiss={() => setSuccess('')} />

      <form className="panel" onSubmit={handleCreate} noValidate>
        <h2 className="panel__title">Add New Contact</h2>
        <div className="form-grid-3">
          <div className="field">
            <label htmlFor="contact-name" className="field__label">
              Name
            </label>
            <input
              id="contact-name"
              type="text"
              className="field__input"
              placeholder="Jane Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="contact-email" className="field__label">
              Email
            </label>
            <input
              id="contact-email"
              type="email"
              className="field__input"
              placeholder="jane@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={saving}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="contact-phone" className="field__label">
              Phone
            </label>
            <input
              id="contact-phone"
              type="tel"
              className="field__input"
              placeholder="+1 555 234 5678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={saving}
              required
            />
          </div>
        </div>
        <div className="panel__actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving...' : 'Add Contact'}
          </button>
        </div>
      </form>

      <div className="toolbar">
        <input
          type="search"
          className="field__input toolbar__search"
          placeholder="Search contacts by name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="notes-state" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading contacts...</p>
        </div>
      ) : visibleContacts.length === 0 ? (
        <div className="notes-state notes-state--empty">
          <h3>{query ? 'No matching contacts' : 'No contacts saved yet'}</h3>
          <p>
            {query
              ? 'Try another name, email, or phone number.'
              : 'Use the form above to add your first contact.'}
          </p>
        </div>
      ) : (
        <div className="cards-grid">
          {visibleContacts.map((contact) => (
            <article key={contact._id} className="item-card">
              {editingId === contact._id ? (
                <form
                  className="module-stack-sm"
                  onSubmit={(e) => handleUpdate(e, contact._id)}
                  noValidate
                >
                  <div className="field">
                    <label className="field__label">Name</label>
                    <input
                      type="text"
                      className="field__input"
                      value={editForm.name}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      disabled={saving}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Email</label>
                    <input
                      type="email"
                      className="field__input"
                      value={editForm.email}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      disabled={saving}
                    />
                  </div>
                  <div className="field">
                    <label className="field__label">Phone</label>
                    <input
                      type="tel"
                      className="field__input"
                      value={editForm.phone}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      disabled={saving}
                    />
                  </div>
                  <div className="item-card__actions">
                    <button
                      type="submit"
                      className="btn btn--primary btn--sm"
                      disabled={saving}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setEditingId(null)}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h3 className="item-card__title">{contact.name}</h3>
                  <p className="item-card__meta">{contact.email}</p>
                  <p className="item-card__meta">{contact.phone}</p>

                  {confirmDeleteId === contact._id ? (
                    <div className="confirm-bar">
                      <span>Delete this contact?</span>
                      <div className="item-card__actions">
                        <button
                          type="button"
                          className="btn btn--danger btn--sm"
                          onClick={() => handleDelete(contact._id)}
                          disabled={saving}
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={saving}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="item-card__footer">
                      <div className="item-card__actions">
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => startEdit(contact)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger btn--sm"
                          onClick={() => setConfirmDeleteId(contact._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
