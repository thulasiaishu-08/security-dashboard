import { useState } from 'react';
import { bulkUploadLogs } from '../api/client';

// Reads the chosen file client-side and posts it as one JSON body to POST /audit-logs/bulk —
// the "bulk upload API that accepts ... 10,000 log records in a single request" from the
// spec is the backend endpoint; this panel is just the browser-side way to feed it a file
// instead of requiring curl/Postman.
export function UploadPanel({ onUploaded }) {
  const [fileName, setFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setError('');
    setResult(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const logs = Array.isArray(parsed) ? parsed : parsed.logs;
      if (!Array.isArray(logs)) {
        throw new Error('File must be a JSON array of log records, or an object with a "logs" array.');
      }

      setUploading(true);
      const res = await bulkUploadLogs(logs);
      setResult(res);
      onUploaded();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  return (
    <div className="panel upload-panel">
      <label className="upload-button">
        {uploading ? 'Uploading…' : 'Upload log file (.json)'}
        <input type="file" accept="application/json" onChange={handleFile} disabled={uploading} hidden />
      </label>
      {fileName && <span className="upload-filename">{fileName}</span>}

      {error && <div className="upload-error">{error}</div>}
      {result && (
        <div className="upload-result">
          Inserted <strong>{result.insertedCount}</strong> / {result.receivedCount} records
          {result.failedCount > 0 && <span className="upload-error"> · {result.failedCount} failed</span>}
        </div>
      )}
    </div>
  );
}
