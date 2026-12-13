import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '../api/client.js';
import { STATUSES } from '../constants.js';
import StatsBar from '../components/StatsBar.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import ApplicationList from '../components/ApplicationList.jsx';

export default function Dashboard({ user, onLogout }) {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [editing, setEditing] = useState(null); // the application being edited
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const latestRequest = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++latestRequest.current;
    try {
      const query = new URLSearchParams({ search, status, sort });
      const [list, summary] = await Promise.all([
        request(`/applications?${query}`),
        request('/applications/stats'),
      ]);
      // Ignore slow, outdated responses (for example while typing a search).
      if (id !== latestRequest.current) return;
      setApplications(list);
      setStats(summary);
      setError('');
    } catch (err) {
      if (id === latestRequest.current) setError(err.message);
    } finally {
      if (id === latestRequest.current) setLoading(false);
    }
  }, [search, status, sort]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Errors are thrown to the form, which shows them next to the fields.
  async function save(values) {
    if (editing) {
      await request(`/applications/${editing._id}`, { method: 'PUT', body: values });
      setEditing(null);
    } else {
      await request('/applications', { method: 'POST', body: values });
    }
    await refresh();
  }

  async function runAction(action) {
    try {
      await action();
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  const changeStatus = (app, next) =>
    runAction(() => request(`/applications/${app._id}`, { method: 'PUT', body: { status: next } }));

  function remove(app) {
    if (!window.confirm(`Delete the application for ${app.company}?`)) return;
    if (editing?._id === app._id) setEditing(null);
    runAction(() => request(`/applications/${app._id}`, { method: 'DELETE' }));
  }

  return (
    <main className="dashboard">
      <header>
        <h1>InternTrack</h1>
        <div>
          <span className="muted">Hi, {user.name}</span>
          <button onClick={onLogout}>Log out</button>
        </div>
      </header>

      <StatsBar stats={stats} active={status} onSelect={setStatus} />

      <div className="layout">
        {/* The key resets the form whenever we switch between add and edit. */}
        <ApplicationForm
          key={editing?._id ?? 'new'}
          initial={editing}
          onSave={save}
          onCancel={() => setEditing(null)}
        />

        <section>
          <div className="filters">
            <input
              type="search"
              aria-label="Search by company or role"
              placeholder="Search company or role"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest applied</option>
              <option value="deadline">Nearest deadline</option>
            </select>
          </div>

          {error && <p className="error" role="alert">{error}</p>}
          {loading ? (
            <p className="muted">Loading…</p>
          ) : (
            <ApplicationList
              applications={applications}
              filtered={Boolean(search || status)}
              onEdit={setEditing}
              onDelete={remove}
              onStatusChange={changeStatus}
            />
          )}
        </section>
      </div>
    </main>
  );
}
