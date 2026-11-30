import React, { useState, useEffect, useCallback } from 'react';
import {
  apiGetPatients, apiAddPatient,
  apiRemovePatient, apiGetPatientReport,
} from '../api';
import { todayStr, extractError } from '../utils';
import ReportView from '../components/ReportView';

const REPORT_TYPES = [
  { key: 'daily',         label: '📅 Daily' },
  { key: 'month_to_date', label: '📆 Month-to-date' },
  { key: 'monthly',       label: '🗓️ Prev month' },
];

export default function DoctorDashboardPage() {
  const [patients,    setPatients]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [addEmail,    setAddEmail]    = useState('');
  const [addErr,      setAddErr]      = useState('');
  const [addOk,       setAddOk]       = useState('');
  const [adding,      setAdding]      = useState(false);
  const [selected,    setSelected]    = useState(null);   // { id, name }
  const [reportType,  setReportType]  = useState('daily');
  const [reportDate,  setReportDate]  = useState(todayStr());
  const [report,      setReport]      = useState(null);
  const [repLoading,  setRepLoading]  = useState(false);
  const [repErr,      setRepErr]      = useState('');
  const [pageErr,     setPageErr]     = useState('');

  // ── Load patient list ──────────────────────────────────────────────────────
  const loadPatients = useCallback(async () => {
    setLoading(true);
    setPageErr('');
    try {
      setPatients(await apiGetPatients());
    } catch (err) {
      setPageErr(extractError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadPatients(); }, [loadPatients]);

  // ── Add patient ────────────────────────────────────────────────────────────
  async function handleAdd(e) {
    e.preventDefault();
    if (!addEmail.trim()) return;
    setAdding(true); setAddErr(''); setAddOk('');
    try {
      const p = await apiAddPatient(addEmail.trim());
      setAddOk(`${p.name} added successfully.`);
      setAddEmail('');
      loadPatients();
    } catch (err) {
      setAddErr(extractError(err));
    } finally {
      setAdding(false);
    }
  }

  // ── Remove patient ─────────────────────────────────────────────────────────
  async function handleRemove(patientId) {
    if (!window.confirm('Remove this patient from your list?')) return;
    try {
      await apiRemovePatient(patientId);
      if (selected?.id === patientId) { setSelected(null); setReport(null); }
      loadPatients();
    } catch (err) {
      setPageErr(extractError(err));
    }
  }

  // ── Load patient report ────────────────────────────────────────────────────
  const loadReport = useCallback(async (patientId, type, date) => {
    setRepLoading(true); setRepErr(''); setReport(null);
    try {
      setReport(await apiGetPatientReport(patientId, { type, date }));
    } catch (err) {
      setRepErr(extractError(err));
    } finally {
      setRepLoading(false);
    }
  }, []);

  function selectPatient(p) {
    setSelected(p);
    setReport(null);
    loadReport(p.id, reportType, reportDate);
  }

  function handleTypeChange(t) {
    setReportType(t);
    if (selected) loadReport(selected.id, t, reportDate);
  }

  function handleDateChange(d) {
    setReportDate(d);
    if (selected) loadReport(selected.id, reportType, d);
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">🩺 Doctor Dashboard</h1>
      </div>

      {pageErr && <div className="alert alert-error">⚠️ {pageErr}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '1.25rem', alignItems: 'start' }}>

        {/* ── Left panel: patient list ───────────────────────────────────── */}
        <div>
          {/* Add patient */}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ fontWeight: 600, fontSize: '.95rem', marginBottom: '.75rem' }}>
              Add patient
            </h3>
            {addErr && <div className="alert alert-error" style={{ marginBottom: '.5rem' }}>⚠️ {addErr}</div>}
            {addOk  && <div className="alert alert-success" style={{ marginBottom: '.5rem' }}>✅ {addOk}</div>}
            <form onSubmit={handleAdd}>
              <div className="form-group" style={{ marginBottom: '.5rem' }}>
                <input
                  type="email"
                  className="form-control"
                  placeholder="patient@email.com"
                  value={addEmail}
                  onChange={e => { setAddEmail(e.target.value); setAddErr(''); setAddOk(''); }}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={adding}>
                {adding ? 'Adding…' : '+ Add patient'}
              </button>
            </form>
          </div>

          {/* Patient list */}
          <div className="card">
            <h3 style={{ fontWeight: 600, fontSize: '.95rem', marginBottom: '.75rem' }}>
              My patients {!loading && <span style={{ color: '#94a3b8', fontWeight: 400 }}>({patients.length})</span>}
            </h3>

            {loading ? <div className="spinner" style={{ margin: '1rem auto' }} /> : patients.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.5rem' }}>
                <div className="es-icon">👤</div>
                <p>No patients yet. Add one above.</p>
              </div>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {patients.map(p => (
                  <li
                    key={p.id}
                    style={{
                      padding: '.6rem .75rem',
                      borderRadius: '7px',
                      cursor: 'pointer',
                      background: selected?.id === p.id ? 'var(--primary-light)' : 'transparent',
                      marginBottom: '.25rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                    onClick={() => selectPatient(p)}
                  >
                    <div>
                      <div style={{ fontWeight: 500, fontSize: '.9rem' }}>{p.name}</div>
                      <div style={{ fontSize: '.75rem', color: '#94a3b8' }}>{p.email}</div>
                    </div>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={e => { e.stopPropagation(); handleRemove(p.id); }}
                      style={{ flexShrink: 0 }}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ── Right panel: report viewer ─────────────────────────────────── */}
        <div>
          {!selected ? (
            <div className="card">
              <div className="empty-state">
                <div className="es-icon">📊</div>
                <h3>Select a patient</h3>
                <p>Click a patient on the left to view their glucose reports.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div>
                    <h2 style={{ fontWeight: 700, fontSize: '1.1rem' }}>{selected.name}</h2>
                    <p style={{ color: '#64748b', fontSize: '.85rem' }}>{selected.email}</p>
                  </div>
                </div>

                <div className="tab-bar">
                  {REPORT_TYPES.map(rt => (
                    <button
                      key={rt.key}
                      className={`tab-btn${reportType === rt.key ? ' active' : ''}`}
                      onClick={() => handleTypeChange(rt.key)}
                    >{rt.label}</button>
                  ))}
                </div>

                <div className="report-controls">
                  <div>
                    <label style={{ fontSize: '.82rem', color: '#64748b', display: 'block', marginBottom: '.25rem' }}>
                      Date
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      value={reportDate}
                      max={todayStr()}
                      onChange={e => handleDateChange(e.target.value)}
                    />
                  </div>
                  <button
                    className="btn btn-primary"
                    onClick={() => loadReport(selected.id, reportType, reportDate)}
                    disabled={repLoading}
                    style={{ alignSelf: 'flex-end' }}
                  >
                    {repLoading ? 'Loading…' : 'Generate'}
                  </button>
                </div>

                {report && (
                  <p style={{ fontSize: '.9rem', color: '#475569' }}>
                    Showing: <strong>{report.label}</strong>
                  </p>
                )}
              </div>

              {repErr && <div className="alert alert-error">⚠️ {repErr}</div>}
              {repLoading && <div className="spinner" />}
              {!repLoading && report && <ReportView report={report} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

