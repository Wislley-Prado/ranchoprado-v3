// api/site-branding.js - Retorna apenas URLs públicas de branding (logo, favicon, banners)
// Fallback seguro caso a view site_settings_public ainda não inclua as colunas de imagem
export const config = {
  runtime: 'edge',
};

const rawUrl = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_URL =
  rawUrl && !rawUrl.includes('elteoovghevwrefykkyh')
    ? rawUrl.replace(/\/+$/, '')
    : 'https://ranchoprado.vendopro.com.br';

const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const PUBLIC_BRANDING_FIELDS = [
  'logo_url',
  'favicon_url',
  'og_image_url',
  'pwa_icon_url',
  'banner_blog_url',
  'banner_ranchos_url',
  'banner_pacotes_url',
];

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
      },
    });
  }

  if (!SUPABASE_SERVICE_KEY) {
    console.error('[site-branding] SUPABASE_SERVICE_ROLE_KEY não configurada');
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  }

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/site_settings?select=*&limit=1`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      },
    });

    if (!res.ok) {
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      });
    }

    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    const branding = {};

    if (row) {
      for (const field of PUBLIC_BRANDING_FIELDS) {
        if (field in row) {
          branding[field] = row[field];
        }
      }
    }

    return new Response(JSON.stringify(branding), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    console.error('[site-branding] Erro:', err);
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  }
}
