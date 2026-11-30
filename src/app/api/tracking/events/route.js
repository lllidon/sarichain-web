import { NextResponse } from 'next/server';
import { partnerBackend, partnerSessionCookie } from '../../../../lib/partnerBackend';
import { visitorIdCookie, visitorSessionCookie } from '../../../../lib/visitorTracking';

export const runtime = 'nodejs';

export async function POST(request) {
  const token = request.cookies.get(partnerSessionCookie)?.value;
  // Anonymous visitors are limited to the essential session identifier; no behavioral events are collected.
  if (!token) return new Response(null, { status: 204 });
  if (request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 403 });
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== (request.headers.get('host') ?? request.nextUrl.host)) return new Response(null, { status: 403 });
    } catch { return new Response(null, { status: 403 }); }
  }
  const visitorId = request.cookies.get(visitorIdCookie)?.value;
  const sessionId = request.cookies.get(visitorSessionCookie)?.value;
  if (!visitorId || !sessionId) return new Response(null, { status: 409 });
  try {
    const raw = await request.text();
    if (raw.length > 8192) return new Response(null, { status: 413 });
    const input = JSON.parse(raw);
    const upstream = await partnerBackend('/web/tracking/events', {
      method: 'POST', token,
      body: JSON.stringify({ ...input, visitorId, sessionId }),
    });
    return new Response(null, { status: upstream.status, headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ message: 'ثبت رویداد انجام نشد.' }, { status: 502 });
  }
}
