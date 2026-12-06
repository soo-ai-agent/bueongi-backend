const CLIENT_ID_KEY: string = 'bueongi_client_id';

let cached: string | null = null;

function randomId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getClientId(): string {
  if (cached !== null) {
    return cached;
  }
  try {
    const existing: string | null = localStorage.getItem(CLIENT_ID_KEY);
    if (existing) {
      cached = existing;
      return existing;
    }
    const id: string = randomId();
    localStorage.setItem(CLIENT_ID_KEY, id);
    cached = id;
    return id;
  } catch {
    cached = randomId();
    return cached;
  }
}
