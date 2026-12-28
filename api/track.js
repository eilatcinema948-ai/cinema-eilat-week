export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const clean = {
      event: String(body.event || '').slice(0, 40),
      movie: String(body.movie || '').slice(0, 80),
      day: String(body.day || '').slice(0, 30),
      time: String(body.time || '').slice(0, 20),
      hall: String(body.hall || '').slice(0, 30),
      value: String(body.value ?? '').slice(0, 40),
      session: String(body.session || '').slice(0, 40),
      ts: new Date().toISOString(),
    };
    console.log('CINEMA_TRACK ' + JSON.stringify(clean));
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(200).json({ ok: true });
  }
}
