import { SITE_CONFIG } from '@/lib/constants';

/**
 * Mapeamento de slugs do blog para as URLs exatas originalmente indexadas no Google.
 * Garante 200 OK e preserva 100% do histórico de ranqueamento orgânico (SEO / IA Generativa).
 */
export const LEGACY_BLOG_PATHS: Record<string, string> = {
  // Root-level (/rancho-três-marias/:slug)
  'aluguel-de-barco': '/rancho-três-marias/aluguel-de-barco',
  'guia-de-pesca-tres-marias': '/rancho-três-marias/guia-de-pesca-tres-marias',
  'pescaria-de-piapara-tres-marias': '/rancho-três-marias/pescaria-de-piapara-tres-marias',
  'rancho-a-venda-em-tres-marias-minas-gerais': '/rancho-três-marias/rancho-a-venda-em-tres-marias-minas-gerais',
  'nossas-musicas': '/rancho-três-marias/nossas-musicas',

  // Blog-level (/rancho-três-marias/blog/:slug)
  'pesca-noturna': '/rancho-três-marias/blog/--PESCA-NOTURNA-',
  'carnaval-tres-marias-2026': '/rancho-três-marias/blog/carnaval-tres-marias-2026',
  'carnamarias-foi-cancelado': '/rancho-três-marias/blog/carnamarias-foi-cancelado',
  'carteira-de-pesca-2026': '/rancho-três-marias/blog/carteira-de-pesca-2026',
  'carteira-de-pesca-amador-desembarcada': '/rancho-três-marias/blog/carteira-de-pesca-amador-desembarcada',
  'clube-nautico-tres-marias': '/rancho-três-marias/blog/clube-nautico-três-marias',
  'como-chegar-a-tres-marias': '/rancho-três-marias/blog/como-chegar-a-tres-marias',
  'dicas-de-pesca': '/rancho-três-marias/blog/dicas-de-pesca',
  'distancias-das-capitais-a-tres-marias': '/rancho-três-marias/blog/distancias-das-capitais-a-tres-marias',
  'ferramentas-pescaria-noturna-tres-marias': '/rancho-três-marias/blog/ferramentas-pescaria-noturna-três-marias',
  'festa-de-manuelzao-2025': '/rancho-três-marias/blog/festa-de-manuelzão-2025',
  'hospital-em-tres-marias-mg': '/rancho-três-marias/blog/hospital-em-três-marias-mg',
  'jets-na-rota-do-velho-chico-aventura-alem-das-margens': '/rancho-três-marias/blog/jets-na-rota-do-velho-chico-aventura-além-das-margens',
  'molinete-saiba-mais': '/rancho-três-marias/blog/molinete-saiba-mais',
  'o-que-fazer-em-tres-marias': '/rancho-três-marias/blog/o-que-fazer-em-três-marias',
  'pedras-tres-marias': '/rancho-três-marias/blog/pedras-três-marias',
  'pesca-sub-lixo-zero': '/rancho-três-marias/blog/pesca_sub_lixo_zero',
  'pescaria-de-curimba': '/rancho-três-marias/blog/pescaria-de-curimba',
  'pescaria-de-dourado': '/rancho-três-marias/blog/pescaria-de-dourado',
  'pescaria-de-traira-em-tres-marias': '/rancho-três-marias/blog/pescaria-de-traira-em-tres-marias',
  'pescaria-de-tucunare': '/rancho-três-marias/blog/pescaria-de-tucunaré',
  'pescaria-em-tres-marias': '/rancho-três-marias/blog/pescaria-em-tres-marias',
  'pontal-do-abaete': '/rancho-três-marias/blog/pontal-do-abaeté',
  'prefeitura-municipal-de-tres-marias-mg': '/rancho-três-marias/blog/prefeitura-municipal-de-três-marias-mg',
  'quando-acaba-a-piracema-em-minas-gerais': '/rancho-três-marias/blog/quando-acaba-a-piracema-em-minas-gerais',
  'represa-de-tres-marias': '/rancho-três-marias/blog/represa-de-três-marias',
  'tres-marias-mg': '/rancho-três-marias/blog/três-marias-mg',
  'usina-hidreletrica-de-tres-marias': '/rancho-três-marias/blog/usina-hidrelétrica-de-três-marias',

  // Pontos Turísticos (/rancho-três-marias/blog/ponto-turísticos/:slug)
  'allegria-lounge-bar': '/rancho-três-marias/blog/ponto-turísticos/allegria-lounge-bar',
  'cachoeira-da-barreirama': '/rancho-três-marias/blog/ponto-turísticos/cachoeira-da-barreirama',
  'cachoeira-da-forquilha': '/rancho-três-marias/blog/ponto-turísticos/cachoeira-da-forquilha',
  'cachoeira-da-tapera': '/rancho-três-marias/blog/ponto-turísticos/cachoeira-da-tapera',
  'cachoeira-do-guara': '/rancho-três-marias/blog/ponto-turísticos/cachoeira-do-guará',
  'cachoeira-do-riachao': '/rancho-três-marias/blog/ponto-turísticos/cachoeira-do-riachão',
  'camping-municipal-tres-marias-mg': '/rancho-três-marias/blog/ponto-turísticos/camping-municipal-três-marias-mg',
  'capela-da-tolda': '/rancho-três-marias/blog/ponto-turísticos/capela-da-tolda',
  'cascata-das-virgens': '/rancho-três-marias/blog/ponto-turísticos/cascata-das-virgens',
  'museu-casa-de-manuelzao': '/rancho-três-marias/blog/ponto-turísticos/museu-casa-de-manuelzão',
  'pedra-do-mirante': '/rancho-três-marias/blog/ponto-turísticos/pedra-do-mirante',
  'praia-tres-marias': '/rancho-três-marias/blog/ponto-turísticos/praia-três-marias',
  'prainha-de-tres-marias': '/rancho-três-marias/blog/ponto-turísticos/prainha-de-três-marias',
};

/**
 * Aliases extras para variações de slug (duplicados antigos, anos anteriores, sem acento).
 */
export const LEGACY_SLUG_ALIASES: Record<string, string> = {
  'nossas-musicas-2': 'nossas-musicas',
  'rancho-a-venda': 'rancho-a-venda-em-tres-marias-minas-gerais',
  'rancho-a-venda-tres-marias-minas-gerais': 'rancho-a-venda-em-tres-marias-minas-gerais',
  'quando-acaba-a-piracema': 'quando-acaba-a-piracema-em-minas-gerais',
  'carnamarias-2023': 'carnaval-tres-marias-2026',
  'carnamarias-2024': 'carnaval-tres-marias-2026',
  'carnaval-tres-marias-2024': 'carnaval-tres-marias-2026',
};

/**
 * Normaliza qualquer slug vindo da URL (com ou sem acentos, %C3%A9, underscores, maiúsculas).
 */
export function normalizeBlogSlug(rawSlug: string): string {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    // manter rawSlug se já estiver decodificado ou malformado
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

/**
 * Retorna o caminho interno canônico de um post do blog.
 */
export function getBlogPostPath(slug: string): string {
  return LEGACY_BLOG_PATHS[slug] || `/blog/${slug}`;
}

/**
 * Retorna a URL absoluta canônica (percent-encoded conforme RFC 3986) para meta tags e SEO.
 */
export function getBlogPostCanonicalUrl(slug: string): string {
  return `${SITE_CONFIG.PRODUCTION_DOMAIN}${encodeURI(getBlogPostPath(slug))}`;
}
