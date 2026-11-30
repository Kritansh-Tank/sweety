import React, { useState, useEffect } from 'react';
import { apiGetReport } from '../api';
import { todayStr, extractError } from '../utils';
import ReportView from '../components/ReportView';

const REPORT_TYPES = [
  { key: 'daily',          label: '📅 Daily' },
  { key: 'month_to_date',  label: '📆 Month-to-date' },
  { key: 'monthly',        label: '🗓️ Previous month' },
];

export default function ReportsPage() {
  const [type,    setType]    = useState('daily');
  const [date,    setDate]    = useState(todayStr());
  const [report,  setReport]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiErr,  setApiErr]  = useState('');

  async function fetchReport() {
    setLoading(true);
    setApiErr('');
    setReport(null);
    try {
      const data = await apiGetReport({ type, date });
      setReport(data);
    } catch (err) {
      setApiErr(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  // Auto-fetch on mount and when type/date changes
  useEffect(() => {
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, date]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">📊 Reports</h1>
      </div>

      {/* Controls */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="tab-bar">
          {REPORT_TYPES.map(rt => (
            <button
              key={rt.key}
              className={`tab-btn${type === rt.key ? ' active' : ''}`}
              onClick={() => setType(rt.key)}
            >
              {rt.label}
            </button>
          ))}
        </div>

        <div className="report-controls">
          <div>
            <label style={{ fontSize: '.82rem', color: '#64748b', display: 'block', marginBottom: '.25rem' }}>
              {type === 'monthly' ? 'Month to look back from' : 'Select date'}
            </label>
            <input
              type="date"
              className="form-control"
              value={date}
              max={todayStr()}
              onChange={e => setDate(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={fetchReport} disabled={loading} style={{ alignSelf: 'flex-end' }}>
            {loading ? 'Loading…' : 'Generate'}
          </button>
        </div>

        {report && (
          <p style={{ fontSize: '.9rem', color: '#475569' }}>
            Showing data for: <strong>{report.label}</strong>
          </p>
        )}
      </div>

      {apiErr && <div className="alert alert-error">⚠️ {apiErr}</div>}

      {loading && <div className="spinner" />}

      {!loading && report && <ReportView report={report} />}
    </div>
  );
}

