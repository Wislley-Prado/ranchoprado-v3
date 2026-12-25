import DOMPurify from 'dompurify';
import { detectAllowedEmbedType } from './embedUtils';

/**
 * Converte HTML rico em texto puro limpo para cards, resumos e meta descriptions.
 */
export function stripHtml(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sanitiza HTML rico para exibição segura em páginas de detalhes (pacotes, ranchos, etc.).
 */
export function sanitizeRichHtml(html?: string | null): string {
  if (!html) return '';
  const hasHtmlTags = /<[a-z][\s\S]*>/i.test(html);
  if (!hasHtmlTags) {
    const escaped = html
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return escaped
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/\n/g, '<br />')}</p>`)
      .join('');
  }

  if (/<iframe/i.test(html)) {
    return sanitizeBlogHtml(html);
  }

  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel'],
  });
}

/**
 * Sanitiza HTML de artigos e descrições preservando iframes confiáveis
 * (YouTube normal 16:9, YouTube Shorts 9:16, Instagram, TikTok e Google Maps)
 * e enquadrando automaticamente cada mídia com visual limpo e responsivo.
 */
export function sanitizeBlogHtml(html?: string | null): string {
  if (!html) return '';

  const sanitized = DOMPurify.sanitize(html, {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: [
      'allow',
      'allowfullscreen',
      'frameborder',
      'loading',
      'referrerpolicy',
      'title',
      'target',
      'rel',
      'style',
      'class',
      'data-embed-type',
      'data-embed-url',
      'data-embed-title',
    ],
  });

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return sanitized;
  }

  try {
    const doc = new DOMParser().parseFromString(sanitized, 'text/html');
    const iframes = Array.from(doc.querySelectorAll('iframe'));

    for (const iframe of iframes) {
      const src = iframe.getAttribute('src') || '';
      const parent = iframe.parentElement;
      const parentStyle = (parent?.getAttribute('style') || '').toLowerCase();
      const parentClass = (parent?.getAttribute('class') || '').toLowerCase();
      const parentEmbedType = parent?.getAttribute('data-embed-type') || '';
      const parentEmbedUrl = parent?.getAttribute('data-embed-url') || '';
      const parentEmbedTitle = parent?.getAttribute('data-embed-title') || '';
      const iframeStyle = (iframe.getAttribute('style') || '').toLowerCase();

      const embedType = detectAllowedEmbedType(src, parentEmbedType);
      if (!embedType) {
        iframe.remove();
        continue;
      }

      const idMatch = src.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
      const videoId = idMatch?.[1] || '';
      const hasShortsLink =
        !!videoId && sanitized.toLowerCase().includes(`youtube.com/shorts/${videoId.toLowerCase()}`);

      const resolvedType =
        embedType === 'youtube' &&
        (hasShortsLink ||
          /padding-bottom\s*:\s*1\d\d/.test(parentStyle) ||
          /max-width\s*:\s*(3\d\d|4\d\d)px/.test(parentStyle) ||
          parentClass.includes('9/16') ||
          iframeStyle.includes('9/16'))
          ? 'youtube-shorts'
          : embedType;

      const cleanTitle =
        parentEmbedTitle || iframe.getAttribute('title') || 'Mídia incorporada';

      const cleanIframe = doc.createElement('iframe');
      cleanIframe.setAttribute('src', src);
      cleanIframe.setAttribute('title', cleanTitle);
      cleanIframe.setAttribute('class', 'w-full h-full border-0');
      cleanIframe.setAttribute(
        'allow',
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
      );
      cleanIframe.setAttribute('allowfullscreen', '');
      cleanIframe.setAttribute('loading', 'lazy');
      cleanIframe.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');

      const outer = doc.createElement('div');

      if (resolvedType === 'youtube-shorts') {
        outer.setAttribute(
          'class',
          'not-prose my-8 rounded-2xl bg-slate-950 p-4 sm:p-6 flex justify-center shadow-lg border border-border/50'
        );
        const inner = doc.createElement('div');
        inner.setAttribute(
          'class',
          'w-full max-w-[320px] aspect-[9/16] rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/15 bg-black'
        );
        inner.appendChild(cleanIframe);
        outer.appendChild(inner);
      } else if (resolvedType === 'youtube') {
        outer.setAttribute(
          'class',
          'not-prose my-8 rounded-2xl overflow-hidden shadow-lg bg-black aspect-video w-full border border-border/50'
        );
        outer.appendChild(cleanIframe);
      } else if (resolvedType === 'instagram') {
        outer.setAttribute(
          'class',
          'not-prose my-8 rounded-2xl bg-muted/30 p-4 sm:p-6 flex justify-center border border-border/50'
        );
        const inner = doc.createElement('div');
        inner.setAttribute(
          'class',
          'w-full max-w-[400px] h-[560px] rounded-xl overflow-hidden shadow-lg bg-white border'
        );
        inner.appendChild(cleanIframe);
        outer.appendChild(inner);
      } else if (resolvedType === 'tiktok') {
        outer.setAttribute(
          'class',
          'not-prose my-8 rounded-2xl bg-slate-950 p-4 sm:p-6 flex justify-center shadow-lg border border-border/50'
        );
        const inner = doc.createElement('div');
        inner.setAttribute(
          'class',
          'w-full max-w-[325px] h-[580px] rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/15 bg-black'
        );
        inner.appendChild(cleanIframe);
        outer.appendChild(inner);
      } else if (resolvedType === 'google-maps') {
        outer.setAttribute(
          'class',
          'not-prose my-8 rounded-2xl overflow-hidden shadow-lg border border-border bg-card'
        );
        const header = doc.createElement('div');
        header.setAttribute(
          'class',
          'bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2'
        );
        const labelSpan = doc.createElement('span');
        labelSpan.setAttribute('class', 'text-sm font-semibold');
        labelSpan.textContent = `📍 ${cleanTitle}`;
        header.appendChild(labelSpan);

        const mapsOpenHref =
          parentEmbedUrl ||
          src.replace(/&?output=embed/gi, '') ||
          'https://www.google.com/maps';
        if (mapsOpenHref.startsWith('http://') || mapsOpenHref.startsWith('https://')) {
          const openLink = doc.createElement('a');
          openLink.setAttribute('href', mapsOpenHref);
          openLink.setAttribute('target', '_blank');
          openLink.setAttribute('rel', 'noopener noreferrer');
          openLink.setAttribute(
            'class',
            'text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg transition-colors no-underline'
          );
          openLink.textContent = 'Abrir no Google Maps ↗';
          header.appendChild(openLink);
        }

        const mapBox = doc.createElement('div');
        mapBox.setAttribute('class', 'w-full h-[360px] bg-muted');
        mapBox.appendChild(cleanIframe);

        outer.appendChild(header);
        outer.appendChild(mapBox);
      }

      const isDedicatedWrapper =
        parent &&
        parent !== doc.body &&
        (parent.hasAttribute('data-embed-type') ||
          ((parent.tagName === 'DIV' || parent.tagName === 'P') &&
            parent.children.length === 1 &&
            (parent.textContent || '').trim() === ''));

      if (isDedicatedWrapper && parent.parentNode) {
        parent.parentNode.replaceChild(outer, parent);
      } else if (iframe.parentNode) {
        iframe.parentNode.replaceChild(outer, iframe);
      }
    }

    return doc.body.innerHTML;
  } catch {
    return sanitized;
  }
}

/**
 * Garante que a tag <title> fique sempre abaixo de 70 caracteres (padrão ideal: <= 65)
 * sem cortar palavras no meio, evitando truncamento no Google e Bing.
 */
export function formatSeoTitle(
  baseTitle?: string | null,
  suffix = 'Rancho Prado',
  maxLen = 65
): string {
  const cleanBase = stripHtml(baseTitle || '').trim() || suffix;
  if (!suffix || cleanBase.toLowerCase().includes(suffix.toLowerCase())) {
    if (cleanBase.length <= maxLen) return cleanBase;
  } else {
    const withSuffix = `${cleanBase} | ${suffix}`;
    if (withSuffix.length <= maxLen) return withSuffix;
    if (cleanBase.length <= maxLen) return cleanBase;
  }

  const cut = cleanBase.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 25 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/**
 * Garante que a <meta name="description"> fique sempre entre 25 e 158 caracteres
 * (padrão ideal do Google e Bing), limpa de HTML e sem cortar palavras no meio.
 */
export function formatSeoDescription(
  text?: string | null,
  fallback = 'Rancho Prado em Três Marias/MG: pesca no Rio São Francisco, ranchos exclusivos, pacotes e guias locais.',
  maxLen = 155
): string {
  const clean = stripHtml(text || '').trim();
  const source = clean.length >= 25 ? clean : fallback;
  if (source.length <= maxLen) return source;
  const cut = source.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/**
 * Formata valor numérico em moeda brasileira (ex.: R$ 4.997,00).
 */
export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value) || 0);
}
