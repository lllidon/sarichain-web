import { NextResponse } from 'next/server';
import { partnerBackend, partnerSessionCookie } from '../../../lib/partnerBackend';

export const runtime = 'nodejs';

function invalid() {
  return NextResponse.json({ message: 'درخواست معتبر نیست.' }, { status: 403, headers: { 'Cache-Control': 'private, no-store' } });
}

function sessionToken(request) {
  return request.cookies.get(partnerSessionCookie)?.value;
}

function validateOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const caller = new URL(origin);
    const host = request.headers.get('host') ?? request.nextUrl.host;
    return caller.host === host && ['http:', 'https:'].includes(caller.protocol) &&
      request.headers.get('sec-fetch-site') !== 'cross-site';
  } catch {
    return false;
  }
}

export async function GET(request) {
  const token = sessionToken(request);
  if (!token) return NextResponse.json({}, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
  try {
    const result = await partnerBackend('/web/business-applications', { token });
    const data = await result.json().catch(() => ({}));
    return NextResponse.json(data, { status: result.status, headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ message: 'ارتباط با بک‌اند برقرار نشد.' }, { status: 502, headers: { 'Cache-Control': 'private, no-store' } });
  }
}

export async function POST(request) {
  if (!validateOrigin(request)) return invalid();
  const token = sessionToken(request);
  if (!token) return NextResponse.json({}, { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
  const contentType = request.headers.get('content-type')?.split(';')[0].trim();
  if (contentType !== 'application/json' && contentType !== 'multipart/form-data') {
    return NextResponse.json({}, { status: 415, headers: { 'Cache-Control': 'private, no-store' } });
  }
  try {
    const body = contentType === 'multipart/form-data' ? await request.formData() : await request.text();
    const result = await partnerBackend('/web/business-applications', { method: 'POST', token, body });
    const data = await result.json().catch(() => ({}));
    return NextResponse.json(data, { status: result.status, headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ message: 'ارتباط با بک‌اند برقرار نشد.' }, { status: 502, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
