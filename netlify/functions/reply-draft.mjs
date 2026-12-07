import { isConfigured, runReplyDraft, rateLimit } from '../../lib/reply-draft-core.mjs';

export default async (req, context) => {
  if (req.method !== 'POST') return Response.json({ ok: false, error: 'method_not_allowed' }, { status: 405 });
  const contentLength = Number(req.headers.get('content-length') || 0);
  if (contentLength > 8192) return Response.json({ ok: false, error: 'request_too_large' }, { status: 413 });
  if (process.env.REPLY_DRAFT_ENABLED === 'false') return Response.json({ ok: false, error: 'channel_disabled' }, { status: 503 });
  if (!isConfigured()) return Response.json({ ok: false, error: 'not_configured' }, { status: 503 });
  const ip = String(context?.ip || req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (!rateLimit(`reply-draft:${ip}`)) return Response.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  let data; try { data = await req.json(); } catch { return Response.json({ ok: false, error: 'invalid_request_body' }, { status: 400 }); }
  try {
    const result = await runReplyDraft(data);
    return Response.json({ ok: true, reply: result.reply });
  } catch { return Response.json({ ok: false, error: 'reply_unavailable' }, { status: 502 }); }
};

export const config = { path: ['/.netlify/functions/reply-draft', '/api/reply-draft'], rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
