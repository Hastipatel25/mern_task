export function SearchBar({ value, onChange, totalCount, filteredCount }) {
  const hasQuery = value.trim().length > 0;

  return (
    <div className="search-bar">
      <div className="search-bar__input-wrap">
        <svg
          className="search-bar__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          className="search-bar__input"
          placeholder="Search notes by title..."
          aria-label="Search notes by title"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {hasQuery && (
          <button
            type="button"
            className="search-bar__clear"
            onClick={() => onChange('')}
            aria-label="Clear search"
          >
            Clear
          </button>
        )}
      </div>
      <span className="search-bar__count">
        {hasQuery
          ? `Showing ${filteredCount} of ${totalCount} notes`
          : `${totalCount} ${totalCount === 1 ? 'note' : 'notes'}`}
      </span>
    </div>
  );
}
