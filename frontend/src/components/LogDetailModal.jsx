export function LogDetailModal({ log, onClose }) {
  if (!log) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Log detail</h3>
          <button type="button" onClick={onClose}>✕</button>
        </div>
        <pre className="modal-body">{JSON.stringify(log, null, 2)}</pre>
      </div>
    </div>
  );
}
