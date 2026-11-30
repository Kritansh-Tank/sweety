import React, { useState } from 'react';
import { glucoseClass, SLOT_LABELS } from '../utils';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from 'recharts';

export default function ReportView({ report }) {
  const [showChart, setShowChart] = useState(false);

  if (!report) return null;

  const { label, summary, readings, type } = report;

  if (!summary) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="es-icon">📊</div>
          <h3>No readings found</h3>
          <p>There are no readings for <strong>{label}</strong>. Add readings and come back!</p>
        </div>
      </div>
    );
  }

  // Build chart data: group by date
  const chartData = buildChartData(readings);

  return (
    <>
      <div className="summary-grid">
        <SummaryCard label="Highest" value={summary.highest} unit="mg/dL" color="#ef4444" />
        <SummaryCard label="Lowest"  value={summary.lowest}  unit="mg/dL" color="#3b82f6" />
        <SummaryCard label="Average" value={summary.average} unit="mg/dL" color="#6366f1" />
        <SummaryCard label="Readings" value={summary.count}  color="#22c55e" />
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontWeight: 600, fontSize: '1rem' }}>
            {type === 'daily' ? 'Readings for the day' : 'All readings in range'}
          </h3>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => setShowChart(c => !c)}
          >
            {showChart ? 'Hide chart' : '📈 Show chart'}
          </button>
        </div>

        {showChart && chartData.length > 0 && (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[40, 400]} tick={{ fontSize: 11 }} unit=" mg/dL" width={80} />
                <Tooltip formatter={(v) => [`${v} mg/dL`]} />
                <Legend />
                <ReferenceLine y={70}  stroke="#3b82f6" strokeDasharray="4 2" label={{ value: 'Low', position: 'right', fontSize: 11 }} />
                <ReferenceLine y={140} stroke="#f59e0b" strokeDasharray="4 2" label={{ value: 'High', position: 'right', fontSize: 11 }} />
                <Line type="monotone" dataKey="Morning (fasting)"  stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line type="monotone" dataKey="After breakfast"    stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line type="monotone" dataKey="After lunch"        stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                <Line type="monotone" dataKey="After dinner"       stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="table-wrap" style={{ marginTop: showChart ? '1rem' : 0 }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Slot</th>
                <th>Value (mg/dL)</th>
              </tr>
            </thead>
            <tbody>
              {readings.map(r => (
                <tr key={r.id}>
                  <td>{formatDate(r.date)}</td>
                  <td><span className={`slot-badge slot-${r.slot}`}>{SLOT_LABELS[r.slot] || r.slotLabel}</span></td>
                  <td><span className={`value-pill value-${glucoseClass(r.value)}`}>{r.value}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function SummaryCard({ label, value, unit, color }) {
  return (
    <div className="summary-card">
      <div className="sc-label">{label}</div>
      <div className="sc-value" style={{ color }}>{value}{unit ? <small style={{ fontSize: '.65em', marginLeft: '.2rem' }}>{unit}</small> : ''}</div>
    </div>
  );
}

function formatDate(str) {
  if (!str) return '';
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function buildChartData(readings) {
  const map = {};
  for (const r of readings) {
    const dateKey = formatDate(r.date);
    if (!map[dateKey]) map[dateKey] = { date: dateKey };
    map[dateKey][SLOT_LABELS[r.slot] || r.slotLabel] = r.value;
  }
  return Object.values(map);
}

