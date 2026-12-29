import { timingSafeEqual } from 'node:crypto';
import { readSummary } from './_stats.js';

function authorized(req) {
  const expected = process.env.STATS_KEY || '';
  const given = String(req.headers['x-stats-key'] || '');
  if (!expected || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ ok: false });
  if (!authorized(req)) return res.status(401).json({ ok: false });
  try {
    const days = Math.min(366, Math.max(1, parseInt(req.query?.days || '30', 10) || 30));
    const summary = await readSummary(days);
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).json({ ok: true, ...summary });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e && e.message || e).slice(0, 200) });
  }
}
