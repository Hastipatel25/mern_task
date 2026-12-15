import { AlertBanner } from '../components/AlertBanner';
import { NoteForm } from '../components/NoteForm';
import { NoteList } from '../components/NoteList';
import { SearchBar } from '../components/SearchBar';
import { useNotes } from '../hooks/useNotes';

export function NotesPage() {
  const {
    notes,
    filteredNotes,
    searchQuery,
    setSearchQuery,
    loading,
    saving,
    pendingNoteId,
    error,
    clearError,
    fetchNotes,
    createNote,
    updateNote,
    deleteNote,
    togglePinNote,
  } = useNotes();

  const pinnedCount = notes.filter((note) => note.pinned).length;

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">Notes App</h1>
          <p className="page-subheading">
            Capture ideas, pin priorities, and keep your private notes synced with MongoDB.
          </p>
        </div>
        <div className="app-stats" aria-label="Notes summary">
          <span className="stat-pill stat-pill--pinned">
            {pinnedCount} pinned
          </span>
          <span className="stat-pill">
            {notes.length} total
          </span>
        </div>
      </div>

      <AlertBanner
        message={error}
        onRetry={fetchNotes}
        onDismiss={clearError}
      />

      <NoteForm onCreateNote={createNote} saving={saving} />

      <section className="notes-section" aria-label="Saved notes">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          totalCount={notes.length}
          filteredCount={filteredNotes.length}
        />

        <NoteList
          notes={filteredNotes}
          loading={loading}
          searchQuery={searchQuery}
          pendingNoteId={pendingNoteId}
          onUpdate={updateNote}
          onDelete={deleteNote}
          onTogglePin={togglePinNote}
        />
      </section>
    </div>
  );
}
