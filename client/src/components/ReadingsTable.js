import React from 'react';
import { glucoseClass, SLOT_LABELS } from '../utils';

export default function ReadingsTable({ readings, onEdit, onDelete }) {
  if (!readings.length) {
    return (
      <div className="empty-state">
        <div className="es-icon">📋</div>
        <h3>No readings yet</h3>
        <p>Add your first blood glucose reading using the button above.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Slot</th>
            <th>Value (mg/dL)</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {readings.map(r => (
            <tr key={r.id}>
              <td>{formatDate(r.date)}</td>
              <td>
                <span className={`slot-badge slot-${r.slot}`}>
                  {SLOT_LABELS[r.slot] || r.slotLabel}
                </span>
              </td>
              <td>
                <span className={`value-pill value-${glucoseClass(r.value)}`}>
                  {r.value}
                </span>
              </td>
              <td>
                <button className="btn btn-sm btn-secondary" onClick={() => onEdit(r)} style={{ marginRight: '.4rem' }}>
                  Edit
                </button>
                <button className="btn btn-sm btn-danger" onClick={() => onDelete(r)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatDate(str) {
  if (!str) return '';
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

