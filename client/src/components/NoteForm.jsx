import { useState } from 'react';

export function NoteForm({ onCreateNote, saving }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [pinned, setPinned] = useState(false);
  const [validationError, setValidationError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle) {
      setValidationError('Please enter a note title.');
      return;
    }
    if (!trimmedContent) {
      setValidationError('Please enter note content.');
      return;
    }

    setValidationError('');
    const result = await onCreateNote({
      title: trimmedTitle,
      content: trimmedContent,
      pinned,
    });

    if (result.ok) {
      setTitle('');
      setContent('');
      setPinned(false);
    }
  }

  return (
    <form className="note-form" onSubmit={handleSubmit} noValidate>
      <div className="note-form__header">
        <h2 className="note-form__title">Create a Note</h2>
        <label className="pin-toggle-label">
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
            disabled={saving}
          />
          <span>Pin to top</span>
        </label>
      </div>

      <div className="note-form__fields">
        <div className="field">
          <label htmlFor="note-title" className="field__label">
            Title
          </label>
          <input
            id="note-title"
            type="text"
            className="field__input"
            placeholder="e.g., Sprint Planning Ideas"
            value={title}
            maxLength={120}
            onChange={(e) => {
              setTitle(e.target.value);
              if (validationError) setValidationError('');
            }}
            disabled={saving}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="note-content" className="field__label">
            Content
          </label>
          <textarea
            id="note-content"
            className="field__textarea"
            placeholder="Write your thoughts, reminders, or checklist..."
            rows={4}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (validationError) setValidationError('');
            }}
            disabled={saving}
            required
          />
        </div>
      </div>

      {validationError && (
        <p className="note-form__error" role="alert">
          {validationError}
        </p>
      )}

      <div className="note-form__footer">
        <button
          type="submit"
          className="btn btn--primary"
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Add Note'}
        </button>
      </div>
    </form>
  );
}
