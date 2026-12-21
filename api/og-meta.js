// api/og-meta.js - Dynamic Open Graph & Twitter Card HTML for social crawlers (Facebook, WhatsApp, X, Telegram, LinkedIn)
export const config = {
  runtime: 'edge',
};

const SITE_ORIGIN = 'https://ranchoprado.com.br';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;
const DEFAULT_TITLE = 'Rancho Prado - Pesca no Rio São Francisco | Três Marias/MG';
const DEFAULT_DESC =
  'Sua experiência de pesca no Rio São Francisco começa no Rancho Prado! Ranchos exclusivos, pacotes personalizados e dicas de pesca em Três Marias/MG.';

const rawUrl = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_URL =
  rawUrl && !rawUrl.includes('elteoovghevwrefykkyh')
    ? rawUrl.replace(/\/+$/, '')
    : 'https://ranchoprado.vendopro.com.br';

const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ewogICJyb2xlIjogImFub24iLAogICJpc3MiOiAic3VwYWJhc2UiLAogICJpYXQiOiAxNzE1MDUwODAwLAogICJleHAiOiAxODcyODE3MjAwCn0.0if6RmuwClXzN1FBo0qE4a8TNRrKEuVMPDC4PVK9O2A';

const LEGACY_SLUG_ALIASES = {
  'nossas-musicas-2': 'nossas-musicas',
  'rancho-a-venda': 'rancho-a-venda-em-tres-marias-minas-gerais',
  'rancho-a-venda-tres-marias-minas-gerais': 'rancho-a-venda-em-tres-marias-minas-gerais',
  'quando-acaba-a-piracema': 'quando-acaba-a-piracema-em-minas-gerais',
  'carnamarias-2023': 'carnaval-tres-marias-2026',
  'carnamarias-2024': 'carnaval-tres-marias-2026',
  'carnaval-tres-marias-2024': 'carnaval-tres-marias-2026',
};

function normalizeSlug(raw) {
  let decoded = raw || '';
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // keep raw
  }
  const normalized = decoded
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return LEGACY_SLUG_ALIASES[normalized] || normalized;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toAbsoluteImageUrl(imgUrl) {
  if (!imgUrl || typeof imgUrl !== 'string') return DEFAULT_OG_IMAGE;
  if (imgUrl.startsWith('http://') || imgUrl.startsWith('https://')) return imgUrl;
  if (imgUrl.startsWith('/')) return `${SITE_ORIGIN}${imgUrl}`;
  return DEFAULT_OG_IMAGE;
}

function stripText(str, maxLen = 200) {
  const clean = String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return DEFAULT_DESC;
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 3).replace(/\s+\S*$/, '')}...` : clean;
}

function pickPrimaryImage(images) {
  if (!Array.isArray(images) || images.length === 0) return DEFAULT_OG_IMAGE;
  const sorted = [...images].sort((a, b) => {
    if (a.principal && !b.principal) return -1;
    if (!a.principal && b.principal) return 1;
    return (a.ordem ?? 0) - (b.ordem ?? 0);
  });
  return toAbsoluteImageUrl(sorted[0]?.url);
}

async function sbGet(endpoint) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
  });
  if (!res.ok) return null;
  const data = await res.json();
  return Array.isArray(data) ? data[0] : data;
}

export default async function handler(req) {
  const reqUrl = new URL(req.url);
  const type = reqUrl.searchParams.get('type') || 'blog';
  const rawSlug = reqUrl.searchParams.get('slug') || '';
  const prefix = reqUrl.searchParams.get('prefix') || '';

  let title = DEFAULT_TITLE;
  let description = DEFAULT_DESC;
  let image = DEFAULT_OG_IMAGE;
  let ogType = 'website';
  let canonicalUrl = SITE_ORIGIN;

  try {
    if (type === 'blog' && rawSlug) {
      const normalized = normalizeSlug(rawSlug);
      const candidates = rawSlug !== normalized ? [normalized, rawSlug] : [normalized];
      const inList = candidates.map((s) => `"${s.replace(/"/g, '')}"`).join(',');
      const post = await sbGet(
        `blog_posts?slug=in.(${encodeURIComponent(inList)})&publicado=eq.true&select=titulo,slug,resumo,imagem_destaque&limit=1`
      );

      if (post) {
        title = `${post.titulo} | Blog Rancho Prado`;
        description = stripText(post.resumo || post.titulo);
        image = toAbsoluteImageUrl(post.imagem_destaque);
        ogType = 'article';
        if (prefix === 'pontos') {
          canonicalUrl = `${SITE_ORIGIN}/rancho-tr%C3%AAs-marias/blog/ponto-tur%C3%ADsticos/${encodeURIComponent(rawSlug)}`;
        } else if (prefix === 'blog') {
          canonicalUrl = `${SITE_ORIGIN}/rancho-tr%C3%AAs-marias/blog/${encodeURIComponent(rawSlug)}`;
        } else if (prefix === 'root') {
          canonicalUrl = `${SITE_ORIGIN}/rancho-tr%C3%AAs-marias/${encodeURIComponent(rawSlug)}`;
        } else {
          canonicalUrl = `${SITE_ORIGIN}/blog/${encodeURIComponent(post.slug)}`;
        }
      }
    } else if (type === 'rancho' && rawSlug) {
      const rancho = await sbGet(
        `ranchos?slug=eq.${encodeURIComponent(rawSlug)}&select=nome,slug,descricao,localizacao,preco,rancho_imagens!rancho_imagens_rancho_id_fkey(url,principal,ordem)&limit=1`
      );
      if (rancho) {
        title = `${rancho.nome} | Rancho Prado`;
        description = stripText(
          rancho.descricao ||
            `Aluguel de rancho em ${rancho.localizacao || 'Três Marias/MG'} — diária a partir de R$ ${Number(rancho.preco || 0).toFixed(0)}.`
        );
        image = pickPrimaryImage(rancho.rancho_imagens);
        canonicalUrl = `${SITE_ORIGIN}/rancho/${encodeURIComponent(rancho.slug)}`;
      }
    } else if (type === 'pacote' && rawSlug) {
      const pacote = await sbGet(
        `pacotes?slug=eq.${encodeURIComponent(rawSlug)}&select=nome,slug,descricao,duracao,preco,pacote_imagens(url,principal,ordem)&limit=1`
      );
      if (pacote) {
        title = `${pacote.nome} | Pacotes Rancho Prado`;
        description = stripText(
          pacote.descricao ||
            `Pacote de pesca ${pacote.duracao || ''} no Rio São Francisco em Três Marias/MG.`
        );
        image = pickPrimaryImage(pacote.pacote_imagens);
        canonicalUrl = `${SITE_ORIGIN}/pacote/${encodeURIComponent(pacote.slug)}`;
      }
    }
  } catch (err) {
    console.error('[og-meta] error:', err);
  }

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

  <meta property="og:site_name" content="Rancho Prado" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(image)}" />
  <meta property="og:image:alt" content="${escapeHtml(title)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:site" content="@ranchoprado" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(description)}</p>
  <img src="${escapeHtml(image)}" alt="${escapeHtml(title)}" />
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
    },
  });
}
