import { NextResponse } from 'next/server';
import { partnerBackend, partnerSessionCookie } from '../../../lib/partnerBackend';

const paths = {
  items: '/web/weekly-basket/items',
  subscription: '/web/weekly-basket/subscription',
  pause: '/web/weekly-basket/subscription/pause',
  resume: '/web/weekly-basket/subscription/resume',
  cancel: '/web/weekly-basket/subscription/cancel',
};

function response(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function forward(request) {
  const token = request.cookies.get(partnerSessionCookie)?.value;
  if (!token) return response({}, 401);

  const method = request.method;
  const origin = request.headers.get('origin');
  const host = request.headers.get('host') ?? request.nextUrl.host;
  if (method !== 'GET' && (request.headers.get('sec-fetch-site') === 'cross-site' ||
      (origin && origin !== 'http://' + host && origin !== 'https://' + host))) return response({}, 403);

  try {
    const operation = request.nextUrl.searchParams.get('op');
    let target = '/web/weekly-basket';

    if (method === 'GET') {
      if (operation && operation !== 'subscription') return response({}, 404);
      if (operation === 'subscription') target = paths.subscription;
    } else if (method === 'POST' || method === 'PATCH') {
      if (operation === 'occurrence-cancel' && method === 'POST') {
        const occurrenceId = request.nextUrl.searchParams.get('id') ?? '';
        if (!/^[a-f0-9]{24}$/i.test(occurrenceId)) return response({ message: 'شناسه نوبت معتبر نیست.' }, 400);
        target = paths.subscription + '/occurrences/' + occurrenceId + '/cancel';
      } else {
        const allowed = method === 'POST'
          ? ['items', 'subscription', 'pause', 'resume', 'cancel']
          : ['subscription'];
        if (!allowed.includes(operation)) return response({}, 404);
        target = method === 'PATCH' ? paths.subscription : paths[operation];
      }
    } else if (method === 'DELETE') {
      target = '/web/weekly-basket';
    } else {
      return response({}, 405);
    }

    const result = await partnerBackend(target, {
      token,
      method,
      body: method === 'POST' || method === 'PATCH' ? await request.text() : undefined,
    });
    return response(await result.json(), result.status);
  } catch {
    return response({ message: 'ارتباط با سبد هفتگی برقرار نشد.' }, 502);
  }
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
