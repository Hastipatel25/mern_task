import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '../components/AlertBanner';
import { StatusMessage } from '../components/StatusMessage';
import { apiFetch } from '../utils/api';

const JOB_STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function JobsPage() {
  const [applications, setApplications] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    Applied: 0,
    Interview: 0,
    Selected: 0,
    Rejected: 0,
  });
  const [statusFilter, setStatusFilter] = useState('All');

  const [form, setForm] = useState({
    companyName: '',
    jobRole: '',
    applicationDate: todayIsoDate(),
    status: 'Applied',
  });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    companyName: '',
    jobRole: '',
    applicationDate: todayIsoDate(),
    status: 'Applied',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchJobs = useCallback(
    async (filterValue = statusFilter) => {
      setLoading(true);
      setError('');
      try {
        const qs =
          filterValue && filterValue !== 'All'
            ? `?status=${encodeURIComponent(filterValue)}`
            : '';
        const data = await apiFetch(`/jobs${qs}`);
        setApplications(data.applications || []);
        if (data.summary) setSummary(data.summary);
      } catch (err) {
        setError(err.message || 'Failed to load job applications');
      } finally {
        setLoading(false);
      }
    },
    [statusFilter]
  );

  useEffect(() => {
    let cancelled = false;
    const qs =
      statusFilter && statusFilter !== 'All'
        ? `?status=${encodeURIComponent(statusFilter)}`
        : '';

    apiFetch(`/jobs${qs}`)
      .then((data) => {
        if (!cancelled) {
          setApplications(data.applications || []);
          if (data.summary) setSummary(data.summary);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load job applications');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [statusFilter]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.companyName.trim() || !form.jobRole.trim() || !form.applicationDate) {
      setError('Company name, job role, and application date are required.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          jobRole: form.jobRole.trim(),
          applicationDate: form.applicationDate,
          status: form.status,
        }),
      });
      setForm({
        companyName: '',
        jobRole: '',
        applicationDate: todayIsoDate(),
        status: 'Applied',
      });
      setSuccess('Job application added.');
      await fetchJobs(statusFilter);
    } catch (err) {
      setError(err.message || 'Failed to add job application');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(e, id) {
    e.preventDefault();
    setError('');
    setSuccess('');

    setSaving(true);
    try {
      await apiFetch(`/jobs/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          companyName: editForm.companyName.trim(),
          jobRole: editForm.jobRole.trim(),
          applicationDate: editForm.applicationDate,
          status: editForm.status,
        }),
      });
      setEditingId(null);
      setSuccess('Job application updated.');
      await fetchJobs(statusFilter);
    } catch (err) {
      setError(err.message || 'Failed to update job application');
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatus(id, nextStatus) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/jobs/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      setSuccess(`Status updated to ${nextStatus}.`);
      await fetchJobs(statusFilter);
    } catch (err) {
      setError(err.message || 'Failed to update status');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/jobs/${id}`, { method: 'DELETE' });
      setSuccess('Job application deleted.');
      await fetchJobs(statusFilter);
    } catch (err) {
      setError(err.message || 'Failed to delete job application');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Job Application Tracker</h1>
          <p className="page-subheading">
            Track your personal job pipeline with status filtering and live summary counts.
          </p>
        </div>
        <span className="stat-pill">{summary.total} total applications</span>
      </div>

      <div className="summary-strip">
        <div className="summary-tile">
          <span className="muted-xs">Total</span>
          <strong>{summary.total}</strong>
        </div>
        {JOB_STATUSES.map((st) => (
          <div key={st} className={`summary-tile summary-tile--${st.toLowerCase()}`}>
            <span className="muted-xs">{st}</span>
            <strong>{summary[st] || 0}</strong>
          </div>
        ))}
      </div>

      <AlertBanner
        message={error}
        onRetry={() => fetchJobs(statusFilter)}
        onDismiss={() => setError('')}
      />
      <StatusMessage message={success} onDismiss={() => setSuccess('')} />

      <form className="panel" onSubmit={handleCreate} noValidate>
        <h2 className="panel__title">Add Job Application</h2>
        <div className="form-grid-4">
          <div className="field">
            <label htmlFor="job-company" className="field__label">
              Company Name
            </label>
            <input
              id="job-company"
              type="text"
              className="field__input"
              placeholder="Acme Corp"
              value={form.companyName}
              onChange={(e) =>
                setForm((p) => ({ ...p, companyName: e.target.value }))
              }
              disabled={saving}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="job-role" className="field__label">
              Job Role
            </label>
            <input
              id="job-role"
              type="text"
              className="field__input"
              placeholder="Full-Stack Developer"
              value={form.jobRole}
              onChange={(e) => setForm((p) => ({ ...p, jobRole: e.target.value }))}
              disabled={saving}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="job-date" className="field__label">
              Application Date
            </label>
            <input
              id="job-date"
              type="date"
              className="field__input"
              value={form.applicationDate}
              onChange={(e) =>
                setForm((p) => ({ ...p, applicationDate: e.target.value }))
              }
              disabled={saving}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="job-status" className="field__label">
              Status
            </label>
            <select
              id="job-status"
              className="field__input"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              disabled={saving}
            >
              {JOB_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="panel__actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving...' : 'Add Application'}
          </button>
        </div>
      </form>

      <div className="toolbar">
        <div className="filter-pills">
          {['All', ...JOB_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              className={`btn btn--sm ${
                statusFilter === st ? 'btn--primary' : 'btn--ghost'
              }`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="notes-state" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="notes-state notes-state--empty">
          <h3>No job applications found</h3>
          <p>
            {statusFilter !== 'All'
              ? `No applications currently marked as ${statusFilter}.`
              : 'Add your first job application above to start tracking.'}
          </p>
        </div>
      ) : (
        <div className="cards-grid">
          {applications.map((app) => (
            <article key={app._id} className="item-card">
              {editingId === app._id ? (
                <form
                  className="module-stack-sm"
                  onSubmit={(e) => handleUpdate(e, app._id)}
                >
                  <input
                    type="text"
                    className="field__input"
                    value={editForm.companyName}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, companyName: e.target.value }))
                    }
                  />
                  <input
                    type="text"
                    className="field__input"
                    value={editForm.jobRole}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, jobRole: e.target.value }))
                    }
                  />
                  <input
                    type="date"
                    className="field__input"
                    value={editForm.applicationDate}
                    onChange={(e) =>
                      setEditForm((p) => ({
                        ...p,
                        applicationDate: e.target.value,
                      }))
                    }
                  />
                  <select
                    className="field__input"
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, status: e.target.value }))
                    }
                  >
                    {JOB_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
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
                      className={`status-badge status-badge--${app.status.toLowerCase()}`}
                    >
                      {app.status}
                    </span>
                    <time className="muted-xs">
                      {new Date(app.applicationDate).toLocaleDateString()}
                    </time>
                  </div>
                  <h3 className="item-card__title">{app.companyName}</h3>
                  <p className="item-card__meta">{app.jobRole}</p>

                  <div className="field" style={{ marginTop: '0.25rem' }}>
                    <label
                      htmlFor={`quick-status-${app._id}`}
                      className="muted-xs"
                    >
                      Quick Status Update
                    </label>
                    <select
                      id={`quick-status-${app._id}`}
                      className="field__input"
                      value={app.status}
                      disabled={saving}
                      onChange={(e) => handleQuickStatus(app._id, e.target.value)}
                    >
                      {JOB_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="item-card__footer">
                    <div className="item-card__actions">
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => {
                          setEditingId(app._id);
                          setEditForm({
                            companyName: app.companyName,
                            jobRole: app.jobRole,
                            applicationDate: new Date(app.applicationDate)
                              .toISOString()
                              .slice(0, 10),
                            status: app.status,
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        disabled={saving}
                        onClick={() => handleDelete(app._id)}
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
    </div>
  );
}
