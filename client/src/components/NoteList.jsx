import { NoteCard } from './NoteCard';

export function NoteList({
  notes,
  loading,
  searchQuery,
  pendingNoteId,
  onUpdate,
  onDelete,
  onTogglePin,
}) {
  if (loading) {
    return (
      <div className="notes-state" role="status" aria-live="polite">
        <div className="spinner" aria-hidden="true" />
        <p>Loading your notes...</p>
      </div>
    );
  }

  if (notes.length === 0) {
    const trimmed = searchQuery.trim();
    return (
      <div className="notes-state notes-state--empty">
        <h3>{trimmed ? 'No matching notes found' : 'No notes yet'}</h3>
        <p>
          {trimmed
            ? `No notes matched "${trimmed}". Try a different title or clear the search.`
            : 'Create your first note above and it will be saved automatically.'}
        </p>
      </div>
    );
  }

  return (
    <section className="notes-grid" aria-label="Notes list">
      {notes.map((note) => (
        <NoteCard
          key={note._id}
          note={note}
          isPending={pendingNoteId === note._id}
          onUpdate={onUpdate}
          onDelete={onDelete}
          onTogglePin={onTogglePin}
        />
      ))}
    </section>
  );
}
