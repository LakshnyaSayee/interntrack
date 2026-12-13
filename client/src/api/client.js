const SESSION_KEY = 'interntrack.session';

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}

/** fetch wrapper: adds the token, parses JSON and throws readable errors. */
export async function request(path, { method = 'GET', body } = {}) {
  const token = loadSession()?.token;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection.');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // An expired token on any protected call logs the user out.
    if (res.status === 401 && token) window.dispatchEvent(new Event('session-expired'));
    throw new Error(data.message || 'Cannot reach the server. Please try again.');
  }
  return data;
}
