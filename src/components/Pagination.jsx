function Pagination({ currentPage, totalPages, startIndex, endIndex, totalItems, onPageChange }) {
  if (totalItems === 0) return null;

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="pagination-count" aria-live="polite">
        Showing {startIndex + 1}-{endIndex} of {totalItems}
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          Previous
        </button>
        <span aria-current="page">
          Page {currentPage} of {totalPages}
        </span>
        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
