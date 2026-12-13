import { useState } from 'react';
import { request } from '../api/client.js';

export default function AuthPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const path = isRegister ? '/auth/register' : '/auth/login';
      onLogin(await request(path, { method: 'POST', body: form }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <h1>InternTrack</h1>
      <p className="muted">Keep every internship application, status and deadline in one place.</p>

      <form className="card" onSubmit={submit}>
        <h2>{isRegister ? 'Create account' : 'Log in'}</h2>
        {isRegister && (
          <label>
            Name
            <input name="name" value={form.name} onChange={change} maxLength={60} required />
          </label>
        )}
        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={change} required />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={change}
            minLength={isRegister ? 8 : undefined}
            required
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setIsRegister(!isRegister);
            setError('');
          }}
        >
          {isRegister ? 'Already have an account? Log in' : 'New here? Create an account'}
        </button>
      </form>
    </main>
  );
}
