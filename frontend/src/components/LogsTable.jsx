import { SeverityBadge, StatusBadge } from './Badges';

const COLUMNS = [
  { key: 'timestamp', label: 'Timestamp' },
  { key: 'actor', label: 'Actor' },
  { key: 'role', label: 'Role' },
  { key: 'action', label: 'Action' },
  { key: 'resource', label: 'Resource' },
  { key: 'resourceType', label: 'Type' },
  { key: 'ipAddress', label: 'IP Address' },
  { key: 'region', label: 'Region' },
  { key: 'severity', label: 'Severity' },
  { key: 'status', label: 'Status' },
];

// Clicking a header sends sortBy/sortOrder to the server (GET /audit-logs?sortBy=...) — sorting
// is not done client-side, since only one page of rows ever reaches the browser.
export function LogsTable({ logs, loading, sortBy, sortOrder, onSort, onSelect }) {
  function handleSort(key) {
    if (sortBy === key) {
      onSort(key, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      onSort(key, 'desc');
    }
  }

  return (
    <div className="panel table-wrap">
      <table>
        <thead>
          <tr>
            {COLUMNS.map((col) => (
              <th key={col.key} onClick={() => handleSort(col.key)} className="sortable">
                {col.label}
                {sortBy === col.key && <span className="sort-arrow">{sortOrder === 'asc' ? ' ▲' : ' ▼'}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={COLUMNS.length} className="empty-cell">Loading…</td>
            </tr>
          )}
          {!loading && logs.length === 0 && (
            <tr>
              <td colSpan={COLUMNS.length} className="empty-cell">No logs match the current filters.</td>
            </tr>
          )}
          {!loading &&
            logs.map((log) => (
              <tr key={log._id} onClick={() => onSelect(log)} className="clickable-row">
                <td>{new Date(log.timestamp).toLocaleString()}</td>
                <td>{log.actor}</td>
                <td>{log.role}</td>
                <td>{log.action}</td>
                <td className="mono">{log.resource}</td>
                <td>{log.resourceType}</td>
                <td className="mono">{log.ipAddress}</td>
                <td>{log.region}</td>
                <td><SeverityBadge severity={log.severity} /></td>
                <td><StatusBadge status={log.status} /></td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
