import { useCallback, useEffect, useState } from 'react';
import { fetchLogs, fetchFacets } from './api/client';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { UploadPanel } from './components/UploadPanel';
import { FiltersBar } from './components/FiltersBar';
import { LogsTable } from './components/LogsTable';
import { Pagination } from './components/Pagination';
import { LogDetailModal } from './components/LogDetailModal';

const DEFAULT_FILTERS = {
  search: '',
  role: '',
  action: '',
  resourceType: '',
  region: '',
  severity: '',
  status: '',
  from: '',
  to: '',
};

export default function App() {
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, page: 1, limit: 25 });
  const [sort, setSort] = useState({ sortBy: 'timestamp', sortOrder: 'desc' });
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [facets, setFacets] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const [error, setError] = useState('');

  const debouncedSearch = useDebouncedValue(filters.search, 350);

  const loadFacets = useCallback(() => {
    fetchFacets().then(setFacets).catch(() => {});
  }, []);

  useEffect(() => {
    loadFacets();
  }, [loadFacets]);

  const loadLogs = useCallback(() => {
    setLoading(true);
    setError('');
    fetchLogs({ ...filters, search: debouncedSearch, ...sort })
      .then((res) => {
        setLogs(res.data);
        setPagination(res.pagination);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [filters, debouncedSearch, sort]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  function handleSort(sortBy, sortOrder) {
    setSort({ sortBy, sortOrder });
  }

  function handleUploaded() {
    loadFacets();
    setFilters((prev) => ({ ...prev, page: 1 }));
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Security Audit Log Dashboard</h1>
        <p>Upload, filter, search, and investigate system audit logs.</p>
      </header>

      <UploadPanel onUploaded={handleUploaded} />

      <FiltersBar
        filters={filters}
        facets={facets}
        onChange={setFilters}
        onReset={() => setFilters({ ...DEFAULT_FILTERS, page: 1, limit: filters.limit })}
      />

      {error && <div className="panel error-banner">{error}</div>}

      <LogsTable
        logs={logs}
        loading={loading}
        sortBy={sort.sortBy}
        sortOrder={sort.sortOrder}
        onSort={handleSort}
        onSelect={setSelectedLog}
      />

      <Pagination
        page={filters.page}
        limit={filters.limit}
        total={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        onLimitChange={(limit) => setFilters((prev) => ({ ...prev, limit, page: 1 }))}
      />

      <LogDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  );
}
