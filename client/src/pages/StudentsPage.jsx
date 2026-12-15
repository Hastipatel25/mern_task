import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '../components/AlertBanner';
import { StatusMessage } from '../components/StatusMessage';
import { useAuth } from '../hooks/useAuth';
import { apiFetch } from '../utils/api';

export function StudentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    name: '',
    rollNumber: '',
    course: '',
    marks: '',
  });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    rollNumber: '',
    course: '',
    marks: '',
  });

  const buildQuery = useCallback(
    (targetPage) => {
      const params = new URLSearchParams({
        page: String(targetPage),
        sortBy,
        order,
      });
      if (search.trim()) params.set('search', search.trim());
      return `/students?${params.toString()}`;
    },
    [search, sortBy, order]
  );

  const fetchStudents = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setError('');
      try {
        const data = await apiFetch(buildQuery(targetPage));
        setStudents(data.students || []);
        setTotal(data.total || 0);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        setError(err.message || 'Failed to load students');
      } finally {
        setLoading(false);
      }
    },
    [buildQuery, page]
  );

  useEffect(() => {
    let cancelled = false;
    apiFetch(buildQuery(page))
      .then((data) => {
        if (!cancelled) {
          setStudents(data.students || []);
          setTotal(data.total || 0);
          setTotalPages(data.totalPages || 1);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load students');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [buildQuery, page]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!isAdmin) return;

    setError('');
    setSuccess('');

    const marksNum = Number(form.marks);
    if (form.name.trim().length < 2 || !form.rollNumber.trim() || !form.course.trim()) {
      setError('Name, roll number, and course are required.');
      return;
    }
    if (Number.isNaN(marksNum) || marksNum < 0 || marksNum > 100) {
      setError('Marks must be a number between 0 and 100.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/students', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          rollNumber: form.rollNumber.trim().toUpperCase(),
          course: form.course.trim(),
          marks: marksNum,
        }),
      });
      setForm({ name: '', rollNumber: '', course: '', marks: '' });
      setSuccess('Student record added.');
      await fetchStudents(1);
    } catch (err) {
      setError(err.message || 'Failed to add student');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(e, id) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const marksNum = Number(editForm.marks);
    if (Number.isNaN(marksNum) || marksNum < 0 || marksNum > 100) {
      setError('Marks must be between 0 and 100.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch(`/students/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editForm.name.trim(),
          rollNumber: editForm.rollNumber.trim().toUpperCase(),
          course: editForm.course.trim(),
          marks: marksNum,
        }),
      });
      setEditingId(null);
      setSuccess('Student record updated.');
      await fetchStudents(page);
    } catch (err) {
      setError(err.message || 'Failed to update student');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/students/${id}`, { method: 'DELETE' });
      setSuccess('Student record deleted.');
      const nextPage = students.length === 1 && page > 1 ? page - 1 : page;
      await fetchStudents(nextPage);
    } catch (err) {
      setError(err.message || 'Failed to delete student');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Student Management</h1>
          <p className="page-subheading">
            Search, sort, and browse 10 records per page.{' '}
            {isAdmin
              ? 'Admin permissions active: you can add, edit, and delete records.'
              : 'Read-only access: only Admins can add, edit, or delete student records.'}
          </p>
        </div>
        <span className="stat-pill">{total} students</span>
      </div>

      <AlertBanner
        message={error}
        onRetry={() => fetchStudents(page)}
        onDismiss={() => setError('')}
      />
      <StatusMessage message={success} onDismiss={() => setSuccess('')} />

      {isAdmin && (
        <form className="panel" onSubmit={handleCreate} noValidate>
          <h2 className="panel__title">Add Student (Admin Only)</h2>
          <div className="form-grid-4">
            <div className="field">
              <label htmlFor="stu-name" className="field__label">
                Name
              </label>
              <input
                id="stu-name"
                type="text"
                className="field__input"
                placeholder="Student Name"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                disabled={saving}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="stu-roll" className="field__label">
                Roll Number
              </label>
              <input
                id="stu-roll"
                type="text"
                className="field__input"
                placeholder="CS101"
                value={form.rollNumber}
                onChange={(e) =>
                  setForm((p) => ({ ...p, rollNumber: e.target.value }))
                }
                disabled={saving}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="stu-course" className="field__label">
                Course
              </label>
              <input
                id="stu-course"
                type="text"
                className="field__input"
                placeholder="B.Tech CSE"
                value={form.course}
                onChange={(e) => setForm((p) => ({ ...p, course: e.target.value }))}
                disabled={saving}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="stu-marks" className="field__label">
                Marks (0-100)
              </label>
              <input
                id="stu-marks"
                type="number"
                min="0"
                max="100"
                className="field__input"
                placeholder="88"
                value={form.marks}
                onChange={(e) => setForm((p) => ({ ...p, marks: e.target.value }))}
                disabled={saving}
                required
              />
            </div>
          </div>
          <div className="panel__actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving...' : 'Add Student'}
            </button>
          </div>
        </form>
      )}

      <div className="toolbar">
        <input
          type="search"
          className="field__input toolbar__search"
          placeholder="Search by name, roll number, or course..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <div className="toolbar__controls">
          <select
            aria-label="Sort students by"
            className="field__input"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
          >
            <option value="createdAt">Newest</option>
            <option value="name">Name</option>
            <option value="rollNumber">Roll Number</option>
            <option value="course">Course</option>
            <option value="marks">Marks</option>
          </select>
          <select
            aria-label="Sort direction"
            className="field__input"
            value={order}
            onChange={(e) => {
              setOrder(e.target.value);
              setPage(1);
            }}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="notes-state" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading student records...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="notes-state notes-state--empty">
          <h3>No student records found</h3>
          <p>
            {search.trim()
              ? 'Try clearing or changing your search query.'
              : isAdmin
              ? 'Add student records using the form above.'
              : 'Ask an Admin to add student records.'}
          </p>
        </div>
      ) : (
        <div className="panel table-panel">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No.</th>
                  <th>Name</th>
                  <th>Course</th>
                  <th>Marks</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {students.map((student) =>
                  editingId === student._id ? (
                    <tr key={student._id}>
                      <td>
                        <input
                          type="text"
                          className="field__input"
                          value={editForm.rollNumber}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, rollNumber: e.target.value }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="field__input"
                          value={editForm.name}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, name: e.target.value }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="field__input"
                          value={editForm.course}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, course: e.target.value }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className="field__input"
                          value={editForm.marks}
                          onChange={(e) =>
                            setEditForm((p) => ({ ...p, marks: e.target.value }))
                          }
                        />
                      </td>
                      <td>
                        <div className="item-card__actions">
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={(e) => handleUpdate(e, student._id)}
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
                      </td>
                    </tr>
                  ) : (
                    <tr key={student._id}>
                      <td>
                        <span className="code-badge">{student.rollNumber}</span>
                      </td>
                      <td>{student.name}</td>
                      <td>{student.course}</td>
                      <td>
                        <strong>{student.marks}</strong> / 100
                      </td>
                      {isAdmin && (
                        <td>
                          <div className="item-card__actions">
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              onClick={() => {
                                setEditingId(student._id);
                                setEditForm({
                                  name: student.name,
                                  rollNumber: student.rollNumber,
                                  course: student.course,
                                  marks: String(student.marks),
                                });
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn--danger btn--sm"
                              onClick={() => handleDelete(student._id)}
                              disabled={saving}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination-bar">
            <span className="muted-sm">
              Page {page} of {totalPages} ({total} total records)
            </span>
            <div className="item-card__actions">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
