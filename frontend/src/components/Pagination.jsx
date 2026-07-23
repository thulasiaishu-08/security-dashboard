const PAGE_SIZES = [25, 50, 100, 200];

export function Pagination({ page, limit, total, totalPages, onPageChange, onLimitChange }) {
  return (
    <div className="panel pagination-bar">
      <span>
        {total === 0 ? '0 results' : `Showing page ${page} of ${totalPages} (${total} total)`}
      </span>

      <div className="pagination-controls">
        <select value={limit} onChange={(e) => onLimitChange(Number(e.target.value))}>
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size} / page
            </option>
          ))}
        </select>

        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Prev
        </button>
        <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
