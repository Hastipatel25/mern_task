import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '../components/AlertBanner';
import { StatusMessage } from '../components/StatusMessage';
import { useAuth } from '../hooks/useAuth';
import { apiFetch } from '../utils/api';

export function LibraryPage() {
  const { user } = useAuth();
  const [books, setBooks] = useState([]);
  const [borrows, setBorrows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    title: '',
    author: '',
    availableCopies: '1',
  });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    author: '',
    availableCopies: '1',
  });

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/library/books');
      setBooks(data.books || []);
      setBorrows(data.borrows || []);
    } catch (err) {
      setError(err.message || 'Failed to load library');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/library/books')
      .then((data) => {
        if (!cancelled) {
          setBooks(data.books || []);
          setBorrows(data.borrows || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load library');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAddBook(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const copies = Number(form.availableCopies);
    if (!form.title.trim() || !form.author.trim()) {
      setError('Book title and author are required.');
      return;
    }
    if (!Number.isInteger(copies) || copies < 0) {
      setError('Available copies must be a non-negative whole number.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/library/books', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title.trim(),
          author: form.author.trim(),
          availableCopies: copies,
        }),
      });
      setForm({ title: '', author: '', availableCopies: '1' });
      setSuccess('Book added to library.');
      await loadLibrary();
    } catch (err) {
      setError(err.message || 'Failed to add book');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateBook(e, id) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const copies = Number(editForm.availableCopies);
    if (!Number.isInteger(copies) || copies < 0) {
      setError('Available copies must be a non-negative whole number.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch(`/library/books/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editForm.title.trim(),
          author: editForm.author.trim(),
          availableCopies: copies,
        }),
      });
      setEditingId(null);
      setSuccess('Book updated.');
      await loadLibrary();
    } catch (err) {
      setError(err.message || 'Failed to update book');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteBook(id) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/library/books/${id}`, { method: 'DELETE' });
      setSuccess('Book removed from library.');
      await loadLibrary();
    } catch (err) {
      setError(err.message || 'Failed to delete book');
    } finally {
      setSaving(false);
    }
  }

  async function handleIssueBook(bookId) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/library/books/${bookId}/issue`, { method: 'POST' });
      setSuccess('Book issued to your account.');
      await loadLibrary();
    } catch (err) {
      setError(err.message || 'Could not issue book');
    } finally {
      setSaving(false);
    }
  }

  async function handleReturnBook(borrowId) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/library/borrows/${borrowId}/return`, { method: 'POST' });
      setSuccess('Book returned and available copies updated.');
      await loadLibrary();
    } catch (err) {
      setError(err.message || 'Could not return book');
    } finally {
      setSaving(false);
    }
  }

  const activeBorrows = borrows.filter((b) => b.status === 'borrowed');

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Library Management</h1>
          <p className="page-subheading">
            Manage book inventory, issue available copies, and track borrower returns.
          </p>
        </div>
        <span className="stat-pill">{books.length} books</span>
      </div>

      <AlertBanner
        message={error}
        onRetry={loadLibrary}
        onDismiss={() => setError('')}
      />
      <StatusMessage message={success} onDismiss={() => setSuccess('')} />

      <form className="panel" onSubmit={handleAddBook} noValidate>
        <h2 className="panel__title">Add Book</h2>
        <div className="form-grid-3">
          <div className="field">
            <label htmlFor="book-title" className="field__label">
              Book Title
            </label>
            <input
              id="book-title"
              type="text"
              className="field__input"
              placeholder="e.g., Pragmatic Programmer"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              disabled={saving}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="book-author" className="field__label">
              Author
            </label>
            <input
              id="book-author"
              type="text"
              className="field__input"
              placeholder="e.g., David Thomas"
              value={form.author}
              onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
              disabled={saving}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="book-copies" className="field__label">
              Available Copies
            </label>
            <input
              id="book-copies"
              type="number"
              min="0"
              className="field__input"
              value={form.availableCopies}
              onChange={(e) =>
                setForm((p) => ({ ...p, availableCopies: e.target.value }))
              }
              disabled={saving}
              required
            />
          </div>
        </div>
        <div className="panel__actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving...' : 'Add Book'}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="notes-state" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading library catalog...</p>
        </div>
      ) : (
        <>
          <section className="module-stack-sm">
            <h2 className="section-heading">Book Catalog</h2>
            {books.length === 0 ? (
              <div className="notes-state notes-state--empty">
                <h3>No books in catalog</h3>
                <p>Add a book above to start managing library inventory.</p>
              </div>
            ) : (
              <div className="cards-grid">
                {books.map((book) => (
                  <article key={book._id} className="item-card">
                    {editingId === book._id ? (
                      <form
                        className="module-stack-sm"
                        onSubmit={(e) => handleUpdateBook(e, book._id)}
                      >
                        <input
                          type="text"
                          className="field__input"
                          value={editForm.title}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, title: e.target.value }))
                          }
                        />
                        <input
                          type="text"
                          className="field__input"
                          value={editForm.author}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, author: e.target.value }))
                          }
                        />
                        <input
                          type="number"
                          min="0"
                          className="field__input"
                          value={editForm.availableCopies}
                          onChange={(e) =>
                            setEditForm((p) => ({
                              ...p,
                              availableCopies: e.target.value,
                            }))
                          }
                        />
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
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="item-card__top">
                          <span
                            className={`stat-pill ${
                              book.availableCopies === 0 ? 'stat-pill--danger' : ''
                            }`}
                          >
                            {book.availableCopies} copies available
                          </span>
                        </div>
                        <h3 className="item-card__title">{book.title}</h3>
                        <p className="item-card__meta">by {book.author}</p>
                        <div className="item-card__footer">
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            disabled={saving || book.availableCopies === 0}
                            onClick={() => handleIssueBook(book._id)}
                          >
                            {book.availableCopies === 0 ? 'Out of Stock' : 'Issue Book'}
                          </button>
                          <div className="item-card__actions">
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              onClick={() => {
                                setEditingId(book._id);
                                setEditForm({
                                  title: book.title,
                                  author: book.author,
                                  availableCopies: String(book.availableCopies),
                                });
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn--danger btn--sm"
                              disabled={saving}
                              onClick={() => handleDeleteBook(book._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="module-stack-sm">
            <h2 className="section-heading">
              Borrowed Books Tracking ({activeBorrows.length} active)
            </h2>
            {activeBorrows.length === 0 ? (
              <div className="notes-state notes-state--empty">
                <h3>No books currently borrowed</h3>
                <p>Issue a book from the catalog to track borrower records.</p>
              </div>
            ) : (
              <div className="panel table-panel">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Book</th>
                        <th>Borrower</th>
                        <th>Issued On</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeBorrows.map((record) => {
                        const canReturn =
                          record.user?._id === user?._id || user?.role === 'admin';
                        return (
                          <tr key={record._id}>
                            <td>
                              <strong>{record.book?.title || 'Book'}</strong>
                              <div className="muted-xs">{record.book?.author}</div>
                            </td>
                            <td>{record.user?.name || 'Unknown'}</td>
                            <td>
                              {new Date(record.issuedAt).toLocaleDateString()}
                            </td>
                            <td>
                              {canReturn ? (
                                <button
                                  type="button"
                                  className="btn btn--ghost btn--sm"
                                  disabled={saving}
                                  onClick={() => handleReturnBook(record._id)}
                                >
                                  Return Book
                                </button>
                              ) : (
                                <span className="muted-xs">Borrowed by user</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
