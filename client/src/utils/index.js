/** Returns 'low' | 'normal' | 'high' | 'very-high' CSS class suffix */
export function glucoseClass(value) {
  if (value < 70)  return 'low';
  if (value < 140) return 'normal';
  if (value < 200) return 'high';
  return 'very-high';
}

export const SLOT_LABELS = {
  morning_fasting: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch:     'After lunch',
  after_dinner:    'After dinner',
};

export const SLOTS = Object.keys(SLOT_LABELS);

/** YYYY-MM-DD of today in local time */
export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Extract a human-readable error from an Axios error */
export function extractError(err) {
  if (err.response) {
    const data = err.response.data;
    if (data?.error) return data.error;
    if (data?.errors?.length) return data.errors[0].msg;
    return `Server error (${err.response.status})`;
  }
  if (err.request) return 'No response from server. Is it running?';
  return err.message || 'Unknown error';
}

