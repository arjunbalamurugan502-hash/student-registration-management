function SearchBar({ searchTerm, onSearch }) {
  return (
    <label className="search-field">
      <span className="search-icon" aria-hidden="true">
        ⌕
      </span>
      <span className="visually-hidden">Search students</span>
      <input
        type="search"
        value={searchTerm}
        onChange={(event) => onSearch(event.target.value)}
        placeholder="Search by name, ID, email, or department..."
      />
      {searchTerm && (
        <button
          className="clear-search"
          type="button"
          onClick={() => onSearch("")}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </label>
  );
}

export default SearchBar;
