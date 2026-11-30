import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || '/api';

function getToken() {
  return localStorage.getItem('sweety_token');
}

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}` };
}

// ── Auth ─────────────────────────────────────────────────────────────────────
export async function apiRegister(data) {
  const res = await axios.post(`${BASE}/auth/register`, data);
  return res.data;
}

export async function apiLogin(data) {
  const res = await axios.post(`${BASE}/auth/login`, data);
  return res.data;
}

// ── Readings ──────────────────────────────────────────────────────────────────
export async function apiGetReadings({ page = 1, limit = 20 } = {}) {
  const res = await axios.get(`${BASE}/readings`, {
    headers: authHeaders(),
    params: { page, limit },
  });
  return res.data;
}

export async function apiCreateReading(data) {
  const res = await axios.post(`${BASE}/readings`, data, { headers: authHeaders() });
  return res.data;
}

export async function apiUpdateReading(id, data) {
  const res = await axios.put(`${BASE}/readings/${id}`, data, { headers: authHeaders() });
  return res.data;
}

export async function apiDeleteReading(id) {
  const res = await axios.delete(`${BASE}/readings/${id}`, { headers: authHeaders() });
  return res.data;
}

// ── Reports ───────────────────────────────────────────────────────────────────
export async function apiGetReport({ type, date }) {
  const res = await axios.get(`${BASE}/reports`, {
    headers: authHeaders(),
    params: { type, date },
  });
  return res.data;
}

// ── Doctor ────────────────────────────────────────────────────────────────────
export async function apiGetPatients() {
  const res = await axios.get(`${BASE}/doctor/patients`, { headers: authHeaders() });
  return res.data;
}

export async function apiAddPatient(email) {
  const res = await axios.post(`${BASE}/doctor/patients`, { email }, { headers: authHeaders() });
  return res.data;
}

export async function apiRemovePatient(patientId) {
  const res = await axios.delete(`${BASE}/doctor/patients/${patientId}`, { headers: authHeaders() });
  return res.data;
}

export async function apiGetPatientReport(patientId, { type, date }) {
  const res = await axios.get(`${BASE}/doctor/patients/${patientId}/reports`, {
    headers: authHeaders(),
    params: { type, date },
  });
  return res.data;
}

