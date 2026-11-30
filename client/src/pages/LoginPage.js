import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiLogin } from '../api';
import { useAuth } from '../context/AuthContext';
import { extractError } from '../utils';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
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
    if (!form.email) e.email = 'Email is required.';
    if (!form.password) e.password = 'Password is required.';
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { token, user } = await apiLogin(form);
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
          <p>Blood Glucose Tracker</p>
        </div>

        {apiErr && <div className="alert alert-error">⚠️ {apiErr}</div>}

        <form onSubmit={handleSubmit} noValidate>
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
            <label htmlFor="password">Password</label>
            <input
              id="password" type="password"
              className={`form-control${errors.password ? ' error' : ''}`}
              placeholder="Your password"
              value={form.password}
              onChange={e => set('password', e.target.value)}
              autoComplete="current-password"
            />
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '.88rem', color: '#64748b' }}>
          No account? <Link to="/register">Create one</Link>
        </p>

        <div style={{ marginTop: '1rem', padding: '.75rem', background: '#f1f5f9', borderRadius: '7px', fontSize: '.8rem', color: '#64748b' }}>
          <strong>Demo Patient account:</strong><br />
          Email: demo@sweety.app &nbsp;|&nbsp; Password: Demo@1234
        </div>

        <div style={{ marginTop: '1rem', padding: '.75rem', background: '#f1f5f9', borderRadius: '7px', fontSize: '.8rem', color: '#64748b' }}>
          <strong>Demo Doctor account:</strong><br />
          Email: doctor@sweety.app &nbsp;|&nbsp; Password: Doctor@1234
        </div>
      </div>
    </div>
  );
}

