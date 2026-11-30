export const visitorIdCookie = 'dehaat-visitor-id';
export const visitorSessionCookie = 'dehaat-visitor-session';

export function trackMemberEvent(eventName, properties = {}, extra = {}) {
  try {
    return fetch('/api/tracking/events', {
      method: 'POST',
      cache: 'no-store',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: crypto.randomUUID(), eventName, properties, ...extra }),
    }).catch(() => null);
  } catch {
    return Promise.resolve(null);
  }
}
