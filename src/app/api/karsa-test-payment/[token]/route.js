import { NextResponse } from 'next/server';
import { partnerBackend } from '../../../../lib/partnerBackend';

function reply(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}
function validToken(token) { return /^[a-f0-9]{64}$/i.test(token); }
function sameOrigin(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host') ?? request.nextUrl.host;
  return Boolean(origin) && request.headers.get('sec-fetch-site') !== 'cross-site' && (origin === 'http://' + host || origin === 'https://' + host);
}
export async function GET(_request, { params }) {
  const { token } = await params;
  if (!validToken(token)) return reply({}, 404);
  try {
    const result = await partnerBackend('/web/karsha/test-payments/' + token);
    return reply(await result.json().catch(() => ({})), result.status);
  } catch { return reply({ message: 'ارتباط با درگاه آزمایشی برقرار نشد.' }, 502); }
}
export async function POST(request, { params }) {
  if (!sameOrigin(request)) return reply({}, 403);
  const { token } = await params;
  if (!validToken(token)) return reply({}, 404);
  const { action } = await request.json().catch(() => ({}));
  if (!['confirm','cancel'].includes(action)) return reply({ message: 'عملیات پرداخت معتبر نیست.' }, 400);
  try {
    const result = await partnerBackend('/web/karsha/test-payments/' + token + '/' + action, { method: 'POST', body: '{}' });
    return reply(await result.json().catch(() => ({})), result.status);
  } catch { return reply({ message: 'ثبت نتیجه پرداخت ناموفق بود.' }, 502); }
}
