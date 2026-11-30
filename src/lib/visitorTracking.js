export const visitorIdCookie = 'dehaat-visitor-id';
export const visitorSessionCookie = 'dehaat-visitor-session';

let sessionRequest;
let sessionRequestPending = false;

export function ensureTrackingSession(refresh = false) {
  if (sessionRequestPending) return sessionRequest;
  if (!sessionRequest || refresh) {
    sessionRequestPending = true;
    sessionRequest = fetch('/api/tracking/session', { method: 'POST', cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Tracking session initialization failed');
        return response.json();
      })
      .catch(error => {
        sessionRequest = null;
        throw error;
      })
      .finally(() => {
        sessionRequestPending = false;
      });
  }
  return sessionRequest;
}

export async function trackMemberEvent(eventName, properties = {}, extra = {}) {
  try {
    await ensureTrackingSession();
    return await fetch('/api/tracking/events', {
      method: 'POST',
      cache: 'no-store',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: crypto.randomUUID(), eventName, properties, ...extra }),
    }).catch(() => null);
  } catch {
    return null;
  }
}
