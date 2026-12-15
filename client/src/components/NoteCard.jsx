import { useState } from 'react';

function formatDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function NoteCard({
  note,
  isPending,
  onUpdate,
  onDelete,
  onTogglePin,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(note.title);
  const [draftContent, setDraftContent] = useState(note.content);
  const [editError, setEditError] = useState('');

  function startEditing() {
    setDraftTitle(note.title);
    setDraftContent(note.content);
    setEditError('');
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setEditError('');
  }

  async function handleSave(e) {
    e.preventDefault();
    const trimmedTitle = draftTitle.trim();
    const trimmedContent = draftContent.trim();

    if (!trimmedTitle) {
      setEditError('Title cannot be empty.');
      return;
    }
    if (!trimmedContent) {
      setEditError('Content cannot be empty.');
      return;
    }

    setEditError('');
    const result = await onUpdate(note._id, {
      title: trimmedTitle,
      content: trimmedContent,
    });
    if (result.ok) {
      setIsEditing(false);
    }
  }

  return (
    <article
      className={`note-card ${note.pinned ? 'note-card--pinned' : ''}`}
      data-pinned={note.pinned ? 'true' : 'false'}
    >
      {isEditing ? (
        <form className="note-card__edit-form" onSubmit={handleSave} noValidate>
          <div className="field">
            <label htmlFor={`edit-title-${note._id}`} className="field__label">
              Title
            </label>
            <input
              id={`edit-title-${note._id}`}
              type="text"
              className="field__input"
              value={draftTitle}
              maxLength={120}
              onChange={(e) => {
                setDraftTitle(e.target.value);
                if (editError) setEditError('');
              }}
              disabled={isPending}
              required
            />
          </div>

          <div className="field">
            <label htmlFor={`edit-content-${note._id}`} className="field__label">
              Content
            </label>
            <textarea
              id={`edit-content-${note._id}`}
              className="field__textarea"
              rows={4}
              value={draftContent}
              onChange={(e) => {
                setDraftContent(e.target.value);
                if (editError) setEditError('');
              }}
              disabled={isPending}
              required
            />
          </div>

          {editError && (
            <p className="note-form__error" role="alert">
              {editError}
            </p>
          )}

          <div className="note-card__actions">
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={isPending}
            >
              {isPending ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={cancelEditing}
              disabled={isPending}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="note-card__top">
            {note.pinned ? (
              <span className="pin-badge">Pinned</span>
            ) : (
              <span className="note-card__spacer" />
            )}
            <button
              type="button"
              className={`btn btn--pin btn--sm ${note.pinned ? 'is-pinned' : ''}`}
              onClick={() => onTogglePin(note._id)}
              disabled={isPending}
              aria-pressed={note.pinned}
              aria-label={note.pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
            >
              {note.pinned ? 'Unpin' : 'Pin'}
            </button>
          </div>

          <h3 className="note-card__title">{note.title}</h3>
          <p className="note-card__content">{note.content}</p>

          <footer className="note-card__footer">
            <time className="note-card__date" dateTime={note.updatedAt}>
              Updated {formatDate(note.updatedAt)}
            </time>
            <div className="note-card__actions">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={startEditing}
                disabled={isPending}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={() => onDelete(note._id)}
                disabled={isPending}
              >
                Delete
              </button>
            </div>
          </footer>
        </>
      )}
    </article>
  );
}
