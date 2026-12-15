import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch, API_BASE } from '../utils/api';

const API_URL = import.meta.env.VITE_API_URL || `${API_BASE}/notes`;

function sortNotes(list) {
  return [...list].sort((a, b) => {
    const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    if (pinDiff !== 0) return pinDiff;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function useNotes() {
  const [notes, setNotes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingNoteId, setPendingNoteId] = useState(null);
  const [error, setError] = useState(null);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch(API_URL);
      setNotes(sortNotes(Array.isArray(data) ? data : []));
    } catch (err) {
      setError(err.message || 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    apiFetch(API_URL)
      .then((data) => {
        if (!cancelled) {
          setNotes(sortNotes(Array.isArray(data) ? data : []));
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Failed to load notes');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const createNote = useCallback(async ({ title, content, pinned = false }) => {
    setSaving(true);
    setError(null);
    try {
      const created = await apiFetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({ title, content, pinned }),
      });
      setNotes((prev) => sortNotes([created, ...prev]));
      return { ok: true, note: created };
    } catch (err) {
      const message = err.message || 'Failed to create note';
      setError(message);
      return { ok: false, message };
    } finally {
      setSaving(false);
    }
  }, []);

  const updateNote = useCallback(async (id, { title, content }) => {
    setPendingNoteId(id);
    setError(null);
    try {
      const updated = await apiFetch(`${API_URL}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ title, content }),
      });
      setNotes((prev) =>
        sortNotes(prev.map((note) => (note._id === id ? updated : note)))
      );
      return { ok: true, note: updated };
    } catch (err) {
      const message = err.message || 'Failed to update note';
      setError(message);
      return { ok: false, message };
    } finally {
      setPendingNoteId(null);
    }
  }, []);

  const deleteNote = useCallback(async (id) => {
    setPendingNoteId(id);
    setError(null);
    try {
      await apiFetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      });
      setNotes((prev) => prev.filter((note) => note._id !== id));
      return { ok: true };
    } catch (err) {
      const message = err.message || 'Failed to delete note';
      setError(message);
      return { ok: false, message };
    } finally {
      setPendingNoteId(null);
    }
  }, []);

  const togglePinNote = useCallback(async (id) => {
    setPendingNoteId(id);
    setError(null);
    try {
      const updated = await apiFetch(`${API_URL}/${id}/pin`, {
        method: 'PATCH',
      });
      setNotes((prev) =>
        sortNotes(prev.map((note) => (note._id === id ? updated : note)))
      );
      return { ok: true, note: updated };
    } catch (err) {
      const message = err.message || 'Failed to toggle pin status';
      setError(message);
      return { ok: false, message };
    } finally {
      setPendingNoteId(null);
    }
  }, []);

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return sortNotes(notes);
    return sortNotes(
      notes.filter((note) => note.title.toLowerCase().includes(query))
    );
  }, [notes, searchQuery]);

  const clearError = useCallback(() => setError(null), []);

  return {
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
  };
}
