export type EmbedType =
  | 'youtube'
  | 'youtube-shorts'
  | 'instagram'
  | 'tiktok'
  | 'google-maps';

export interface ParsedEmbed {
  type: EmbedType;
  src: string;
  title: string;
  originalUrl: string;
}

/**
 * Extrai o atributo src se o usuário colou um código <iframe ...> completo.
 */
function extractIframeSrc(raw: string): string {
  const match = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  return match ? match[1].trim() : raw.trim();
}

/**
 * Detecta se a URL é um link encurtado que precisa ser resolvido no servidor.
 */
export function needsServerResolve(raw: string): boolean {
  const cleaned = extractIframeSrc(raw).toLowerCase();
  return (
    cleaned.includes('maps.app.goo.gl') ||
    cleaned.includes('goo.gl/maps') ||
    cleaned.includes('g.co/kgs') ||
    cleaned.includes('vm.tiktok.com') ||
    cleaned.includes('vt.tiktok.com') ||
    /tiktok\.com\/t\//i.test(cleaned)
  );
}

/**
 * Resolve links curtos via /api/resolve-embed (Vercel Edge, sem erro de CORS).
 */
export async function resolveShortUrl(raw: string): Promise<string> {
  const cleaned = extractIframeSrc(raw);
  if (!needsServerResolve(cleaned)) return cleaned;

  try {
    const res = await fetch('/api/resolve-embed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: cleaned }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.resolvedUrl) return String(data.resolvedUrl);
    }
  } catch {
    // Fallback silencioso para a URL original
  }
  return cleaned;
}

export function parseYouTubeEmbed(raw: string, forceShorts = false): ParsedEmbed | null {
  const cleaned = extractIframeSrc(raw);
  if (!cleaned) return null;

  const isShorts = forceShorts || /youtube\.com\/shorts\//i.test(cleaned);
  const patterns = [
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/i,
    /youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/i,
    /[?&]v=([a-zA-Z0-9_-]{11})/i,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/i,
  ];

  let videoId: string | null = null;
  for (const re of patterns) {
    const m = cleaned.match(re);
    if (m?.[1]) {
      videoId = m[1];
      break;
    }
  }
  if (!videoId && /^[a-zA-Z0-9_-]{11}$/.test(cleaned)) {
    videoId = cleaned;
  }
  if (!videoId) return null;

  return {
    type: isShorts ? 'youtube-shorts' : 'youtube',
    src: `https://www.youtube.com/embed/${videoId}`,
    title: isShorts ? 'YouTube Shorts' : 'Vídeo do YouTube',
    originalUrl: isShorts
      ? `https://www.youtube.com/shorts/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`,
  };
}

export function parseInstagramEmbed(raw: string): ParsedEmbed | null {
  const cleaned = extractIframeSrc(raw);
  if (!cleaned) return null;

  const match = cleaned.match(/instagram\.com\/(?:[^/]+\/)?(reel|reels|p|tv)\/([a-zA-Z0-9_-]+)/i);
  if (!match) return null;

  const rawKind = match[1].toLowerCase();
  const kind = rawKind === 'reels' ? 'reel' : rawKind;
  const code = match[2];

  return {
    type: 'instagram',
    src: `https://www.instagram.com/${kind}/${code}/embed`,
    title: kind === 'reel' ? 'Instagram Reel' : 'Post do Instagram',
    originalUrl: `https://www.instagram.com/${kind}/${code}/`,
  };
}

export function parseTikTokEmbed(raw: string): ParsedEmbed | null {
  const cleaned = extractIframeSrc(raw);
  if (!cleaned) return null;

  const patterns = [
    /tiktok\.com\/@[^/]+\/video\/(\d+)/i,
    /tiktok\.com\/@[^/]+\/photo\/(\d+)/i,
    /tiktok\.com\/embed\/v\d\/(\d+)/i,
    /tiktok\.com\/v\/(\d+)/i,
    /item_id=(\d+)/i,
  ];

  let videoId: string | null = null;
  for (const re of patterns) {
    const m = cleaned.match(re);
    if (m?.[1]) {
      videoId = m[1];
      break;
    }
  }
  if (!videoId && /^\d{15,22}$/.test(cleaned)) {
    videoId = cleaned;
  }
  if (!videoId) return null;

  return {
    type: 'tiktok',
    src: `https://www.tiktok.com/embed/v2/${videoId}`,
    title: 'Vídeo do TikTok',
    originalUrl: cleaned.startsWith('http')
      ? cleaned
      : `https://www.tiktok.com/video/${videoId}`,
  };
}

export function parseGoogleMapsEmbed(raw: string, customLabel?: string): ParsedEmbed | null {
  const cleaned = extractIframeSrc(raw);
  if (!cleaned) return null;

  // 1. Já é uma URL oficial de embed do Google Maps
  if (/^https?:\/\/(www\.)?google\.com\/maps\/embed/i.test(cleaned)) {
    return {
      type: 'google-maps',
      src: cleaned,
      title: customLabel?.trim() || 'Localização no Google Maps',
      originalUrl: cleaned,
    };
  }
  if (/^https?:\/\/maps\.google\.com\/maps\?/i.test(cleaned) && cleaned.includes('output=embed')) {
    return {
      type: 'google-maps',
      src: cleaned,
      title: customLabel?.trim() || 'Localização no Google Maps',
      originalUrl: cleaned.replace(/&?output=embed/gi, ''),
    };
  }

  // 2. Coordenadas puras: "-18.241977, -45.232960"
  const pureCoords = cleaned.match(/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/);
  if (pureCoords) {
    const coords = `${pureCoords[1]},${pureCoords[2]}`;
    return {
      type: 'google-maps',
      src: `https://maps.google.com/maps?q=${encodeURIComponent(coords)}&z=15&output=embed`,
      title: customLabel?.trim() || 'Localização no Google Maps',
      originalUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords)}`,
    };
  }

  // 3. Link do Google Maps com coordenadas exatas (!3dLAT!4dLNG ou @LAT,LNG ou ?q=LAT,LNG)
  const bangCoords = cleaned.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  const atCoords = cleaned.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  const queryCoords = cleaned.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i);
  const placeMatch = cleaned.match(/\/maps\/place\/([^/@?]+)/i);
  const decodedPlace = placeMatch
    ? decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim()
    : '';

  if (bangCoords || atCoords || queryCoords) {
    const m = bangCoords || queryCoords || atCoords!;
    const coords = `${m[1]},${m[2]}`;
    const label = customLabel?.trim() || decodedPlace || 'Localização no Google Maps';
    return {
      type: 'google-maps',
      src: `https://maps.google.com/maps?q=${encodeURIComponent(coords)}&z=15&output=embed`,
      title: label,
      originalUrl: cleaned.startsWith('http')
        ? cleaned
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords)}`,
    };
  }

  // 4. Link do Google Maps com ?q=Nome+do+Local ou /place/Nome+do+Local
  let queryText = decodedPlace;
  if (!queryText) {
    try {
      const u = new URL(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
      const q = u.searchParams.get('q') || u.searchParams.get('query');
      if (q) queryText = q.trim();
    } catch {
      // Se o usuário digitou direto o nome de um lugar (ex: "Cachoeira do Guará, Três Marias MG")
      if (!cleaned.startsWith('http')) {
        queryText = cleaned;
      }
    }
  }

  if (queryText) {
    return {
      type: 'google-maps',
      src: `https://maps.google.com/maps?q=${encodeURIComponent(queryText)}&z=15&output=embed`,
      title: customLabel?.trim() || queryText,
      originalUrl: cleaned.startsWith('http')
        ? cleaned
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`,
    };
  }

  return null;
}

/**
 * Classifica um iframe src já existente no HTML para saber se é permitido e qual seu tipo.
 */
export function detectAllowedEmbedType(src: string, hintType?: string | null): EmbedType | null {
  if (!src) return null;
  const lower = src.toLowerCase();

  if (
    lower.startsWith('https://www.youtube.com/embed/') ||
    lower.startsWith('https://www.youtube-nocookie.com/embed/')
  ) {
    return hintType === 'youtube-shorts' ? 'youtube-shorts' : 'youtube';
  }
  if (
    lower.startsWith('https://www.instagram.com/') &&
    (lower.includes('/embed') || lower.includes('/p/') || lower.includes('/reel/'))
  ) {
    return 'instagram';
  }
  if (lower.startsWith('https://www.tiktok.com/embed/')) {
    return 'tiktok';
  }
  if (
    lower.startsWith('https://www.google.com/maps/embed') ||
    lower.startsWith('https://maps.google.com/maps?')
  ) {
    return 'google-maps';
  }

  return null;
}
