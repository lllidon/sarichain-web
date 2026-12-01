import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { partnerBackend, partnerSessionCookie } from '../../../lib/partnerBackend';

function reply(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}
function sameOrigin(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host') ?? request.nextUrl.host;
  return Boolean(origin) && request.headers.get('sec-fetch-site') !== 'cross-site' && (origin === 'http://' + host || origin === 'https://' + host);
}
export async function GET(request) {
  const op = request.nextUrl.searchParams.get('op');
  if (op === 'summary' || op === 'deposits' || op === 'withdrawals' || op === 'instructions') {
    const token = request.cookies.get(partnerSessionCookie)?.value;
    if (!token) return reply({}, 401);
    const path = op === 'summary' ? '/web/karsha/financial-summary' : op === 'instructions' ? '/web/karsha/deposit-instructions' : '/web/karsha/' + op;
    try {
      const result = await partnerBackend(path, { token });
      return reply(await result.json().catch(() => ({})), result.status);
    } catch { return reply({ message: 'ارتباط با هسته مالی برقرار نشد.' }, 502); }
  }
  return reply({}, 404);
}
export async function POST(request) {
  if (!sameOrigin(request)) return reply({}, 403);
  const token = request.cookies.get(partnerSessionCookie)?.value;
  if (!token) return reply({}, 401);
  const op = request.nextUrl.searchParams.get('op');
  if (!['deposit','withdrawal'].includes(op)) return reply({}, 404);
  try {
    const body = await request.text();
    const idempotencyKey = request.headers.get('idempotency-key') || randomUUID();
    const path = op === 'deposit' ? '/web/karsha/deposits' : '/web/karsha/withdrawals';
    const result = await partnerBackend(path, { token, method: 'POST', body, headers: { 'Idempotency-Key': idempotencyKey } });
    return reply(await result.json().catch(() => ({})), result.status);
  } catch { return reply({ message: 'ثبت عملیات مالی انجام نشد.' }, 502); }
}
