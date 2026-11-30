import React, { useState, useEffect, useCallback } from 'react';
import { apiGetReadings, apiDeleteReading } from '../api';
import { extractError } from '../utils';
import Modal from '../components/Modal';
import ReadingForm from '../components/ReadingForm';
import ReadingsTable from '../components/ReadingsTable';

export default function ReadingsPage() {
  const [readings,   setReadings]   = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading,    setLoading]    = useState(true);
  const [apiErr,     setApiErr]     = useState('');

  // Modal state
  const [showAdd,    setShowAdd]    = useState(false);
  const [editing,    setEditing]    = useState(null);
  const [delTarget,  setDelTarget]  = useState(null);
  const [deleting,   setDeleting]   = useState(false);

  const fetchReadings = useCallback(async (page = 1) => {
    setLoading(true);
    setApiErr('');
    try {
      const data = await apiGetReadings({ page, limit: 20 });
      setReadings(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setApiErr(extractError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReadings(1); }, [fetchReadings]);

  function handleSaved() {
    setShowAdd(false);
    setEditing(null);
    fetchReadings(pagination.page);
  }

  async function handleDelete() {
    if (!delTarget) return;
    setDeleting(true);
    try {
      await apiDeleteReading(delTarget.id);
      setDelTarget(null);
      fetchReadings(pagination.page);
    } catch (err) {
      setApiErr(extractError(err));
      setDelTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">📋 My Readings</h1>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          + Add reading
        </button>
      </div>

      {apiErr && <div className="alert alert-error">⚠️ {apiErr}</div>}

      <div className="card">
        {loading ? (
          <div className="spinner" />
        ) : (
          <>
            <ReadingsTable
              readings={readings}
              onEdit={r => setEditing(r)}
              onDelete={r => setDelTarget(r)}
            />
            {pagination.totalPages > 1 && (
              <Pagination pagination={pagination} onPage={fetchReadings} />
            )}
          </>
        )}
      </div>

      {/* Add modal */}
      {showAdd && (
        <Modal title="Add blood glucose reading" onClose={() => setShowAdd(false)}>
          <ReadingForm onSaved={handleSaved} onCancel={() => setShowAdd(false)} />
        </Modal>
      )}

      {/* Edit modal */}
      {editing && (
        <Modal title="Edit reading" onClose={() => setEditing(null)}>
          <ReadingForm
            initial={{ ...editing, date: editing.date?.slice(0, 10) }}
            onSaved={handleSaved}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {/* Delete confirmation */}
      {delTarget && (
        <Modal title="Delete reading?" onClose={() => setDelTarget(null)}>
          <p style={{ marginBottom: '1rem', color: '#475569' }}>
            Are you sure you want to delete the{' '}
            <strong>{delTarget.slotLabel}</strong> reading of{' '}
            <strong>{delTarget.value} mg/dL</strong> on{' '}
            <strong>{delTarget.date?.slice(0, 10)}</strong>?
            This cannot be undone.
          </p>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setDelTarget(null)} disabled={deleting}>
              Cancel
            </button>
            <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Yes, delete'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Pagination({ pagination, onPage }) {
  const { page, totalPages } = pagination;
  return (
    <div className="pagination">
      <button className="page-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ← Prev
      </button>
      <span style={{ fontSize: '.85rem', color: '#64748b' }}>
        Page {page} of {totalPages}
      </span>
      <button className="page-btn" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
        Next →
      </button>
    </div>
  );
}

