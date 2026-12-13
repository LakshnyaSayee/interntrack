import { useState } from 'react';
import { STATUSES } from '../constants.js';

// en-CA formats a date as YYYY-MM-DD, in the user's own time zone.
const today = () => new Date().toLocaleDateString('en-CA');
// The API returns ISO strings; <input type="date"> needs only the date part.
const toInputDate = (iso) => (iso ? iso.slice(0, 10) : '');

function toFormValues(app) {
  return {
    company: app?.company ?? '',
    role: app?.role ?? '',
    status: app?.status ?? 'Applied',
    appliedOn: app ? toInputDate(app.appliedOn) : today(),
    deadline: toInputDate(app?.deadline),
    link: app?.link ?? '',
    notes: app?.notes ?? '',
  };
}

export default function ApplicationForm({ initial, onSave, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(initial));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setValues({ ...values, [e.target.name]: e.target.value });
  const field = (name) => ({ name, value: values[name], onChange: change });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSave(values);
      if (!initial) setValues(toFormValues(null));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{initial ? 'Edit application' : 'Add application'}</h2>
      <label>
        Company
        <input {...field('company')} maxLength={80} required />
      </label>
      <label>
        Role
        <input {...field('role')} maxLength={80} required />
      </label>
      <label>
        Status
        <select {...field('status')}>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <div className="row">
        <label>
          Applied on
          <input type="date" {...field('appliedOn')} required />
        </label>
        <label>
          Next deadline
          <input type="date" {...field('deadline')} />
        </label>
      </div>
      <label>
        Job link
        <input type="url" {...field('link')} maxLength={300} placeholder="https://" />
      </label>
      <label>
        Notes
        <textarea {...field('notes')} maxLength={1000} rows={3} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? 'Saving…' : initial ? 'Save changes' : 'Add application'}
      </button>
      {initial && (
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </form>
  );
}
