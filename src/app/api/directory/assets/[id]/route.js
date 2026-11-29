import { partnerBackend } from '../../../../../lib/partnerBackend';

export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^[a-f0-9]{64}$/.test(id)) return new Response(null, { status: 404 });
  const authorization = request.headers.get('Authorization') || '';
  if (!/^Bearer\s+\S+$/i.test(authorization)) return new Response(null, { status: 401 });
  try {
    const source = await partnerBackend('/directory/material-suppliers/assets/' + id, {
      token: authorization.replace(/^Bearer\s+/i, ''),
      signal: AbortSignal.timeout(30000),
    });
    if (!source.ok) return new Response(null, { status: source.status });
    return new Response(source.body, {
      headers: {
        'Content-Type': source.headers.get('content-type') || 'application/octet-stream',
        'Content-Disposition': 'inline',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
