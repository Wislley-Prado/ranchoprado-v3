import DOMPurify from 'dompurify';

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

  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel'],
  });
}

/**
 * Sanitiza HTML de artigos do blog preservando iframes do YouTube e
 * normalizando automaticamente vídeos horizontais (16:9) e Shorts verticais (9:16)
 * para nunca quebrarem o layout com padding-bottom gigante.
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
      const isAllowedYoutube =
        src.startsWith('https://www.youtube.com/embed/') ||
        src.startsWith('https://www.youtube-nocookie.com/embed/');

      if (!isAllowedYoutube) {
        iframe.remove();
        continue;
      }

      const idMatch = src.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
      const videoId = idMatch?.[1] || '';

      const parent = iframe.parentElement;
      const parentStyle = (parent?.getAttribute('style') || '').toLowerCase();
      const parentClass = (parent?.getAttribute('class') || '').toLowerCase();
      const iframeStyle = (iframe.getAttribute('style') || '').toLowerCase();
      const hasShortsLink =
        !!videoId && sanitized.toLowerCase().includes(`youtube.com/shorts/${videoId.toLowerCase()}`);

      const isVerticalShort =
        hasShortsLink ||
        /padding-bottom\s*:\s*1\d\d/.test(parentStyle) ||
        /max-width\s*:\s*(3\d\d|4\d\d)px/.test(parentStyle) ||
        parentClass.includes('9/16') ||
        iframeStyle.includes('9/16');

      const cleanIframe = doc.createElement('iframe');
      cleanIframe.setAttribute('src', src);
      cleanIframe.setAttribute('title', iframe.getAttribute('title') || 'Vídeo do YouTube');
      cleanIframe.setAttribute('class', 'w-full h-full border-0');
      cleanIframe.setAttribute(
        'allow',
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
      );
      cleanIframe.setAttribute('allowfullscreen', '');
      cleanIframe.setAttribute('loading', 'lazy');

      const outer = doc.createElement('div');
      if (isVerticalShort) {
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
      } else {
        outer.setAttribute(
          'class',
          'not-prose my-8 rounded-2xl overflow-hidden shadow-lg bg-black aspect-video w-full border border-border/50'
        );
        outer.appendChild(cleanIframe);
      }

      // Se o pai for um wrapper dedicado só ao iframe (ex: div com padding-bottom quebrado), substitui o wrapper inteiro
      const isDedicatedWrapper =
        parent &&
        parent !== doc.body &&
        (parent.tagName === 'DIV' || parent.tagName === 'P') &&
        parent.children.length === 1 &&
        (parent.textContent || '').trim() === '';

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
