import { NextResponse } from 'next/server';
import { partnerSessionCookie } from '../../../../lib/partnerBackend';

export const runtime = 'nodejs';

const routes = {
  login: { method: 'POST', path: '/auth/login' },
  suppliers: { method: 'GET', path: '/directory/material-suppliers' },
  categories: { method: 'GET', path: '/directory/material-suppliers/categories' },
  tags: { method: 'GET', path: '/catalog/tags' },
};

async function forward(request, { params }) {
  const { resource } = await params;
  const route = Object.hasOwn(routes, resource) ? routes[resource] : null;
  if (!route || route.method !== request.method) return new Response(null, { status: 404 });

  const isLogin = resource === 'login';
  if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    try {
      const caller = origin ? new URL(origin) : undefined;
      if (request.headers.get('sec-fetch-site') === 'cross-site' ||
          (caller && (caller.host !== request.nextUrl.host || !['http:', 'https:'].includes(caller.protocol)))) {
        return NextResponse.json({ message: 'درخواست ورود پذیرفته نشد.' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ message: 'درخواست ورود پذیرفته نشد.' }, { status: 403 });
    }
  }

  const token = request.cookies.get(partnerSessionCookie)?.value;
  if (!isLogin && !token) {
    return NextResponse.json({ message: 'برای مشاهده دفترچه تأمین‌کنندگان وارد حساب شوید.' }, { status: 401 });
  }

  const headers = new Headers();
  if (token) headers.set('Authorization', 'Bearer ' + token);
  if (request.method === 'POST') headers.set('Content-Type', 'application/json');

  try {
    const backend = new URL(route.path, process.env.BACKEND_URL || 'http://127.0.0.1:3001');
    if (request.method === 'GET') backend.search = new URL(request.url).search;
    const response = await fetch(backend, {
      method: route.method, headers, cache: 'no-store', redirect: 'error',
      ...(request.method === 'POST' && { body: await request.text() }),
      signal: AbortSignal.timeout(10000),
    });

    if (isLogin) {
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        return NextResponse.json(data ?? { message: 'ورود انجام نشد.' }, {
          status: response.status, headers: { 'Cache-Control': 'private, no-store' },
        });
      }
      if (typeof data?.accessToken !== 'string' || !data.accessToken ||
          !Number.isSafeInteger(data.expiresIn) || data.expiresIn <= 0) {
        return NextResponse.json({ message: 'پاسخ سامانه ورود معتبر نیست.' }, { status: 502 });
      }
      const session = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
      session.cookies.set(partnerSessionCookie, data.accessToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: request.nextUrl.protocol === 'https:',
        path: '/',
        maxAge: data.expiresIn,
      });
      session.headers.append('Set-Cookie', partnerSessionCookie + '=; Path=/web; Max-Age=0; HttpOnly; SameSite=Lax');
      return session;
    }

    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return NextResponse.json({ message: 'ارتباط با سرور برقرار نشد.' }, {
      status: 502, headers: { 'Cache-Control': 'no-store' },
    });
  }
}

export const GET = forward;
export const POST = forward;
