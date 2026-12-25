// api/resolve-embed.js - Resolve links curtos (maps.app.goo.gl, goo.gl/maps, vm.tiktok.com, vt.tiktok.com)
// para permitir incorporar localização do Google Maps e vídeos do TikTok direto no editor do blog.
export const config = {
  runtime: 'edge',
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
};

const ALLOWED_SHORT_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'g.co',
  'vm.tiktok.com',
  'vt.tiktok.com',
  'tiktok.com',
  'www.tiktok.com',
  'm.tiktok.com',
  'instagr.am',
  'instagram.com',
  'www.instagram.com',
]);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: CORS_HEADERS });
  }

  try {
    let rawUrl = '';
    if (req.method === 'POST') {
      const data = await req.json().catch(() => ({}));
      rawUrl = String(data?.url || '').trim();
    } else {
      const u = new URL(req.url);
      rawUrl = String(u.searchParams.get('url') || '').trim();
    }

    if (!rawUrl) {
      return json({ error: 'URL não informada' }, 400);
    }

    const normalized = rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
      ? rawUrl
      : `https://${rawUrl}`;

    let parsed;
    try {
      parsed = new URL(normalized);
    } catch {
      return json({ error: 'URL inválida' }, 400);
    }

    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_SHORT_HOSTS.has(host)) {
      return json({ resolvedUrl: normalized });
    }

    const res = await fetch(normalized, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    return json({
      resolvedUrl: res.url || normalized,
    });
  } catch (err) {
    return json({ error: err?.message || 'Erro ao resolver link' }, 500);
  }
}
