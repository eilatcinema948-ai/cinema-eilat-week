import { increment } from './_stats.js';

const ALLOWED = new Set([
  'page_view', 'movie_visible', 'poster_click', 'trailer_play', 'trailer_pause',
  'trailer_end', 'trailer_progress', 'booking_click', 'whatsapp_click',
  'share_click', 'interest_click', 'reminder_click', 'similar_suggestion',
  'day_filter', 'filter_reset', 'scroll_depth', 'language_toggle',
]);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const event = String(body.event || '').slice(0, 40);
    if (!ALLOWED.has(event)) return res.status(200).json({ ok: true, ignored: true });
    const movie = body.movie ? String(body.movie).slice(0, 80) : null;
    const value = body.value != null ? String(body.value).slice(0, 40) : null;
    // Anonymous aggregate counters only. No session id, no personal data stored.
    await increment(event, movie, value);
    console.log('CINEMA_TRACK ' + JSON.stringify({ event, movie, value }));
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.log('CINEMA_TRACK_ERROR ' + String(e && e.message || e).slice(0, 200));
    return res.status(200).json({ ok: true });
  }
}
