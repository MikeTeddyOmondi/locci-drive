// Proxies /api/* to the drive API (a Locci Function), so the browser only ever
// talks to this origin and the session cookie stays first-party.
import { env } from '$env/dynamic/private';
import type { Handle } from '@sveltejs/kit';

// Headers that describe this hop rather than the request; fetch sets its own.
const HOP_HEADERS = ['host', 'connection', 'content-length', 'accept-encoding', 'transfer-encoding'];

export const handle: Handle = async ({ event, resolve }) => {
	const { pathname, search } = event.url;
	if (!pathname.startsWith('/api/')) return resolve(event);

	// The local function (`pnpm dev:api`) unless API_URL names a deployed one.
	const base = (env.API_URL || 'http://localhost:3489').replace(/\/+$/, '');
	const { method } = event.request;
	const headers = new Headers(event.request.headers);
	for (const h of HOP_HEADERS) headers.delete(h);

	let res: Response;
	try {
		res = await fetch(base + pathname.slice('/api'.length) + search, {
			method,
			headers,
			body: method === 'GET' || method === 'HEAD' ? undefined : await event.request.arrayBuffer(),
			redirect: 'manual'
		});
	} catch {
		return Response.json({ error: 'The drive API is unreachable' }, { status: 502 });
	}

	// fetch already decoded the body, so its encoding and length no longer apply.
	const out = new Headers(res.headers);
	out.delete('content-encoding');
	out.delete('content-length');
	return new Response(res.body, { status: res.status, headers: out });
};
