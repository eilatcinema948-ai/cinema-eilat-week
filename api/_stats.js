import { get, put, list } from '@vercel/blob';

export function jerusalemDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(d);
}

export async function readDay(date) {
  const result = await get(`stats/${date}.json`, { access: 'private', useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const text = await new Response(result.stream).text();
  return { data: JSON.parse(text), etag: result.blob?.etag };
}

export async function increment(event, movie, value) {
  const date = jerusalemDate();
  for (let attempt = 0; attempt < 4; attempt++) {
    const existing = await readDay(date).catch(() => null);
    const data = existing?.data || { date, events: {}, movies: {}, devices: {} };
    data.events[event] = (data.events[event] || 0) + 1;
    if (movie) {
      data.movies[event] = data.movies[event] || {};
      data.movies[event][movie] = (data.movies[event][movie] || 0) + 1;
    }
    if (event === 'page_view' && value) {
      data.devices[value] = (data.devices[value] || 0) + 1;
    }
    data.updatedAt = new Date().toISOString();
    try {
      await put(`stats/${date}.json`, JSON.stringify(data), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 0,
        ...(existing?.etag ? { ifMatch: existing.etag } : {}),
      });
      return data;
    } catch (e) {
      if (attempt === 3) throw e;
    }
  }
}

export async function readSummary(days = 30) {
  const { blobs } = await list({ prefix: 'stats/', limit: 1000 });
  const sorted = blobs
    .map(b => b.pathname)
    .filter(p => /^stats\/\d{4}-\d{2}-\d{2}\.json$/.test(p))
    .sort()
    .slice(-days);
  const daily = [];
  for (const pathname of sorted) {
    const date = pathname.slice(6, 16);
    const day = await readDay(date).catch(() => null);
    if (day?.data) daily.push(day.data);
  }
  const totals = { events: {}, movies: {}, devices: {} };
  for (const day of daily) {
    for (const [k, v] of Object.entries(day.events || {})) totals.events[k] = (totals.events[k] || 0) + v;
    for (const [k, v] of Object.entries(day.devices || {})) totals.devices[k] = (totals.devices[k] || 0) + v;
    for (const [event, movies] of Object.entries(day.movies || {})) {
      totals.movies[event] = totals.movies[event] || {};
      for (const [title, v] of Object.entries(movies)) {
        totals.movies[event][title] = (totals.movies[event][title] || 0) + v;
      }
    }
  }
  return { generatedAt: new Date().toISOString(), days: daily.length, totals, daily };
}
