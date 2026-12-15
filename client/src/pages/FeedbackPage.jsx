import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '../components/AlertBanner';
import { StatusMessage } from '../components/StatusMessage';
import { useAuth } from '../hooks/useAuth';
import { apiFetch } from '../utils/api';

export function FeedbackPage() {
  const { user } = useAuth();
  const [feedbacks, setFeedbacks] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [ratingFilter, setRatingFilter] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchFeedback = useCallback(async (selectedFilter = ratingFilter) => {
    setLoading(true);
    setError('');
    try {
      const qs = selectedFilter ? `?rating=${selectedFilter}` : '';
      const data = await apiFetch(`/feedback${qs}`);
      setFeedbacks(data.feedbacks || []);
      setAverageRating(data.averageRating || 0);
      setTotalReviews(data.totalReviews || 0);
    } catch (err) {
      setError(err.message || 'Failed to load feedback');
    } finally {
      setLoading(false);
    }
  }, [ratingFilter]);

  useEffect(() => {
    let cancelled = false;
    const qs = ratingFilter ? `?rating=${ratingFilter}` : '';
    apiFetch(`/feedback${qs}`)
      .then((data) => {
        if (!cancelled) {
          setFeedbacks(data.feedbacks || []);
          setAverageRating(data.averageRating || 0);
          setTotalReviews(data.totalReviews || 0);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load feedback');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ratingFilter]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setError('Rating must be between 1 and 5.');
      return;
    }
    if (!comment.trim()) {
      setError('Please write a feedback comment.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/feedback', {
        method: 'POST',
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });
      setComment('');
      setRating(5);
      setSuccess('Thank you! Your feedback has been submitted.');
      await fetchFeedback(ratingFilter);
    } catch (err) {
      setError(err.message || 'Failed to submit feedback');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/feedback/${id}`, { method: 'DELETE' });
      setSuccess('Feedback deleted.');
      await fetchFeedback(ratingFilter);
    } catch (err) {
      setError(err.message || 'Failed to delete feedback');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Feedback &amp; Rating</h1>
          <p className="page-subheading">
            Submit ratings from 1 to 5 and view the MongoDB-aggregated average score.
          </p>
        </div>
        <div className="app-stats">
          <span className="stat-pill stat-pill--pinned">
            Avg Rating: {averageRating} / 5
          </span>
          <span className="stat-pill">{totalReviews} reviews</span>
        </div>
      </div>

      <AlertBanner
        message={error}
        onRetry={() => fetchFeedback(ratingFilter)}
        onDismiss={() => setError('')}
      />
      <StatusMessage message={success} onDismiss={() => setSuccess('')} />

      <form className="panel" onSubmit={handleSubmit} noValidate>
        <h2 className="panel__title">Leave Feedback</h2>
        <div className="module-stack-sm">
          <div className="field">
            <span className="field__label">Rating (1 to 5)</span>
            <div className="star-row" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`star-btn ${rating >= star ? 'is-active' : ''}`}
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  aria-pressed={rating === star}
                >
                  &#9733; {star}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="feedback-comment" className="field__label">
              Comment
            </label>
            <textarea
              id="feedback-comment"
              className="field__textarea"
              rows={3}
              placeholder="Share your experience with the application..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={saving}
              required
            />
          </div>
        </div>
        <div className="panel__actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </div>
      </form>

      <div className="toolbar">
        <div className="filter-pills">
          <button
            type="button"
            className={`btn btn--sm ${ratingFilter === '' ? 'btn--primary' : 'btn--ghost'}`}
            onClick={() => setRatingFilter('')}
          >
            All Ratings
          </button>
          {[5, 4, 3, 2, 1].map((num) => (
            <button
              key={num}
              type="button"
              className={`btn btn--sm ${
                ratingFilter === String(num) ? 'btn--primary' : 'btn--ghost'
              }`}
              onClick={() => setRatingFilter(String(num))}
            >
              {num} &#9733;
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="notes-state" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading feedback...</p>
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="notes-state notes-state--empty">
          <h3>No feedback found</h3>
          <p>
            {ratingFilter
              ? `No ${ratingFilter}-star reviews yet.`
              : 'Be the first to share your rating and comment above.'}
          </p>
        </div>
      ) : (
        <div className="cards-grid">
          {feedbacks.map((item) => {
            const canDelete =
              item.user?._id === user?._id || user?.role === 'admin';
            return (
              <article key={item._id} className="item-card">
                <div className="item-card__top">
                  <span className="stat-pill stat-pill--pinned">
                    {'★'.repeat(item.rating)} ({item.rating}/5)
                  </span>
                  <time className="muted-xs">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </time>
                </div>
                <p className="item-card__body">{item.comment}</p>
                <div className="item-card__footer">
                  <span className="muted-sm">
                    By {item.user?.name || 'User'}
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      disabled={saving}
                      onClick={() => handleDelete(item._id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
