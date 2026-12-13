import { useEffect, useState } from 'react';
import { loadSession, saveSession } from './api/client.js';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  const [session, setSession] = useState(loadSession);

  function updateSession(next) {
    saveSession(next);
    setSession(next);
  }

  useEffect(() => {
    const logout = () => updateSession(null);
    window.addEventListener('session-expired', logout);
    return () => window.removeEventListener('session-expired', logout);
  }, []);

  if (!session) return <AuthPage onLogin={updateSession} />;
  return <Dashboard user={session.user} onLogout={() => updateSession(null)} />;
}
