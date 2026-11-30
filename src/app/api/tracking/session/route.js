import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { partnerBackend, partnerSessionCookie } from '../../../../lib/partnerBackend';
import { visitorIdCookie, visitorSessionCookie } from '../../../../lib/visitorTracking';

export const runtime = 'nodejs';

function sameOrigin(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === (request.headers.get('host') ?? request.nextUrl.host); }
  catch { return false; }
}

export async function POST(request) {
  if (!sameOrigin(request)) return NextResponse.json({ message: 'درخواست پذیرفته نشد.' }, { status: 403 });
  const existingVisitor = request.cookies.get(visitorIdCookie)?.value;
  const existingSession = request.cookies.get(visitorSessionCookie)?.value;
  const isUuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  const hasValidPair = isUuid(existingVisitor) && isUuid(existingSession);
  let visitorId = hasValidPair ? existingVisitor : randomUUID();
  let sessionId = hasValidPair ? existingSession : randomUUID();
  const token = request.cookies.get(partnerSessionCookie)?.value;

  try {
    let upstream = await partnerBackend('/web/tracking/session/start', {
      method: 'POST', token, body: JSON.stringify({ visitorId, sessionId }),
      headers: { 'User-Agent': request.headers.get('user-agent') ?? '' },
    });
    let expiredMemberToken = false;
    if (upstream.status === 409) {
      visitorId = randomUUID();
      sessionId = randomUUID();
      upstream = await partnerBackend('/web/tracking/session/start', {
        method: 'POST', token, body: JSON.stringify({ visitorId, sessionId }),
        headers: { 'User-Agent': request.headers.get('user-agent') ?? '' },
      });
    }
    if (upstream.status === 401 && token) {
      visitorId = randomUUID();
      sessionId = randomUUID();
      expiredMemberToken = true;
      upstream = await partnerBackend('/web/tracking/session/start', {
        method: 'POST', body: JSON.stringify({ visitorId, sessionId }),
        headers: { 'User-Agent': request.headers.get('user-agent') ?? '' },
      });
    }
    const data = await upstream.json().catch(() => null);
    if (!upstream.ok) return NextResponse.json(data ?? { message: 'نشست ثبت نشد.' }, {
      status: upstream.status, headers: { 'Cache-Control': 'private, no-store' },
    });

    const result = NextResponse.json({ ...data, authenticated: data?.actorType === 'member' }, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
    const cookieOptions = {
      httpOnly: true, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:', path: '/',
    };
    if (!hasValidPair || visitorId !== existingVisitor) result.cookies.set(visitorIdCookie, visitorId, cookieOptions);
    if (!hasValidPair || sessionId !== existingSession) result.cookies.set(visitorSessionCookie, sessionId, cookieOptions);
    if (expiredMemberToken) result.cookies.delete(partnerSessionCookie);
    return result;
  } catch {
    return NextResponse.json({ message: 'ثبت نشست در دسترس نیست.' }, { status: 502 });
  }
}
