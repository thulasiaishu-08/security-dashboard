const FIELD_LABELS = {
  role: 'Role',
  action: 'Action',
  resourceType: 'Resource Type',
  region: 'Region',
  severity: 'Severity',
  status: 'Status',
};

// Dropdown options come from GET /audit-logs/facets (distinct values actually present in the
// data) rather than a hardcoded enum list, so filters never go stale as new log data lands.
export function FiltersBar({ filters, facets, onChange, onReset }) {
  function set(field, value) {
    onChange({ ...filters, [field]: value, page: 1 });
  }

  return (
    <div className="panel filters-bar">
      <input
        className="search-input"
        type="text"
        placeholder="Search actor, action, resource, IP…"
        value={filters.search}
        onChange={(e) => set('search', e.target.value)}
      />

      {Object.keys(FIELD_LABELS).map((field) => (
        <select key={field} value={filters[field]} onChange={(e) => set(field, e.target.value)}>
          <option value="">{FIELD_LABELS[field]}: All</option>
          {(facets[field] || []).map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      ))}

      <input type="date" value={filters.from} onChange={(e) => set('from', e.target.value)} title="From date" />
      <input type="date" value={filters.to} onChange={(e) => set('to', e.target.value)} title="To date" />

      <button type="button" className="reset-button" onClick={onReset}>
        Reset filters
      </button>
    </div>
  );
}
