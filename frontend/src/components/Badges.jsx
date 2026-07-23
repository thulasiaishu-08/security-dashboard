const SEVERITY_COLORS = {
  LOW: '#4ade80',
  MEDIUM: '#facc15',
  HIGH: '#fb923c',
  CRITICAL: '#f87171',
};

const STATUS_COLORS = {
  Resolved: '#4ade80',
  Investigating: '#facc15',
  Unresolved: '#f87171',
};

function Pill({ label, color }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontSize: 11.5,
        fontWeight: 700,
        padding: '3px 10px',
        borderRadius: 999,
        color,
        background: `${color}22`,
        border: `1px solid ${color}55`,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  return <Pill label={severity} color={SEVERITY_COLORS[severity] || '#94a3b8'} />;
}

export function StatusBadge({ status }) {
  return <Pill label={status} color={STATUS_COLORS[status] || '#94a3b8'} />;
}
