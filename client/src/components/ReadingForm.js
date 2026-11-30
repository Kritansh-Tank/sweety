import React, { useState } from 'react';
import { SLOTS, SLOT_LABELS, todayStr } from '../utils';
import { apiCreateReading, apiUpdateReading } from '../api';

const EMPTY = { date: todayStr(), slot: 'morning_fasting', value: '' };

export default function ReadingForm({ initial, onSaved, onCancel }) {
  const editing = !!initial;
  const [form,   setForm]   = useState(initial || EMPTY);
  const [errors, setErrors] = useState({});
  const [apiErr, setApiErr] = useState('');
  const [loading, setLoading] = useState(false);

  function set(field, val) {
    setForm(f => ({ ...f, [field]: val }));
    setErrors(e => ({ ...e, [field]: '' }));
    setApiErr('');
  }

  function validate() {
    const e = {};
    if (!form.value && form.value !== 0) {
      e.value = 'Please enter a glucose value.';
    } else {
      const v = parseInt(form.value, 10);
      if (!Number.isInteger(v) || v < 40 || v > 600) {
        e.value = 'Value must be between 40 and 600 mg/dl.';
      }
    }
    if (!form.date)  e.date  = 'Date is required.';
    if (!form.slot)  e.slot  = 'Slot is required.';

    // Future date check (client-side fast path)
    if (form.date) {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (new Date(form.date) > today) {
        e.date = 'Date cannot be in the future.';
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setApiErr('');
    try {
      const payload = { date: form.date, slot: form.slot, value: parseInt(form.value, 10) };
      const saved = editing
        ? await apiUpdateReading(initial.id, payload)
        : await apiCreateReading(payload);
      onSaved(saved);
    } catch (err) {
      const data = err.response?.data;
      if (data?.error) setApiErr(data.error);
      else if (data?.errors?.length) setApiErr(data.errors[0].msg);
      else setApiErr('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {apiErr && <div className="alert alert-error">⚠️ {apiErr}</div>}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="rf-date">Date</label>
          <input
            id="rf-date"
            type="date"
            className={`form-control${errors.date ? ' error' : ''}`}
            value={form.date}
            max={todayStr()}
            onChange={e => set('date', e.target.value)}
          />
          {errors.date && <p className="field-error">{errors.date}</p>}
        </div>
        <div className="form-group">
          <label htmlFor="rf-slot">Time slot</label>
          <select
            id="rf-slot"
            className={`form-control${errors.slot ? ' error' : ''}`}
            value={form.slot}
            onChange={e => set('slot', e.target.value)}
          >
            {SLOTS.map(s => (
              <option key={s} value={s}>{SLOT_LABELS[s]}</option>
            ))}
          </select>
          {errors.slot && <p className="field-error">{errors.slot}</p>}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="rf-value">Blood glucose (mg/dL)</label>
        <input
          id="rf-value"
          type="number"
          className={`form-control${errors.value ? ' error' : ''}`}
          value={form.value}
          min={40}
          max={600}
          placeholder="e.g. 95"
          onChange={e => set('value', e.target.value)}
        />
        {errors.value && <p className="field-error">{errors.value}</p>}
      </div>

      <div className="modal-footer">
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving…' : editing ? 'Update reading' : 'Add reading'}
        </button>
      </div>
    </form>
  );
}

