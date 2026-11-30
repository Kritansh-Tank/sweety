import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRegister } from '../api';
import { useAuth } from '../context/AuthContext';
import { extractError } from '../utils';

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'patient' });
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
    if (!form.name.trim()) e.name = 'Name is required.';
    if (!form.email) e.email = 'Email is required.';
    if (!form.password) e.password = 'Password is required.';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters.';
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { token, user } = await apiRegister(form);
      login(user, token);
      navigate('/readings');
    } catch (err) {
      setApiErr(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-box">
        <div className="auth-logo">
          <h1>Sweety</h1>
          <p>Create your account</p>
        </div>

        {apiErr && <div className="alert alert-error">⚠️ {apiErr}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="name">Full name</label>
            <input
              id="name" type="text"
              className={`form-control${errors.name ? ' error' : ''}`}
              placeholder="Your name"
              value={form.name}
              onChange={e => set('name', e.target.value)}
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>
          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email" type="email"
              className={`form-control${errors.email ? ' error' : ''}`}
              placeholder="you@example.com"
              value={form.email}
              onChange={e => set('email', e.target.value)}
              autoComplete="email"
            />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>
          <div className="form-group">
            <label htmlFor="password">Password <span style={{ color: '#94a3b8', fontWeight: 400 }}>(min 8 chars)</span></label>
            <input
              id="password" type="password"
              className={`form-control${errors.password ? ' error' : ''}`}
              placeholder="At least 8 characters"
              value={form.password}
              onChange={e => set('password', e.target.value)}
              autoComplete="new-password"
            />
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          {/* Role selector */}
          <div className="form-group">
            <label>I am registering as</label>
            <div style={{ display: 'flex', gap: '.75rem' }}>
              {['patient', 'doctor'].map(r => (
                <button
                  key={r}
                  type="button"
                  className={`btn ${form.role === r ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => set('role', r)}
                >
                  {r === 'patient' ? '🧑‍🦽 Patient' : '🩺 Doctor'}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? 'Creating account…' : `Create ${form.role} account`}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '.88rem', color: '#64748b' }}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

