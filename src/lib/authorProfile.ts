import type { SiteSettings } from '@/hooks/useOptimizedData';

export const AUTHOR_PROFILE_PATH = '/autor/prado-aqui';
export const AUTHOR_PROFILE_CANONICAL_URL = 'https://ranchoprado.com.br/autor/prado-aqui';

export const DEFAULT_AUTHOR_NAME = 'Prado Aqui';
export const DEFAULT_AUTHOR_ROLE = 'Especialista em Pesca Esportiva & Turismo em Três Marias/MG';
export const DEFAULT_AUTHOR_SITE_URL = 'https://pradoaqui.com.br';
export const DEFAULT_AUTHOR_SHORT_BIO =
  'Prado Aqui (liderado por Wislley Prado em Três Marias/MG) é referência em pesca esportiva, turismo náutico, monitoramento da Represa de Três Marias e experiências no Rio São Francisco e Rio Paracatu. Cada artigo é produzido e revisado com vivência local na beira do rio.';

export interface ResolvedAuthorProfile {
  name: string;
  role: string;
  shortBio: string;
  avatarUrl: string;
  initials: string;
  profilePath: string;
  profileCanonicalUrl: string;
  externalSiteUrl: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  whatsappUrl: string;
  sameAs: string[];
}

export function resolveAuthorProfile(siteSettings?: SiteSettings | null): ResolvedAuthorProfile {
  const name = siteSettings?.autor_nome?.trim() || DEFAULT_AUTHOR_NAME;
  const role = siteSettings?.autor_cargo?.trim() || DEFAULT_AUTHOR_ROLE;
  const shortBio = siteSettings?.autor_bio?.trim() || DEFAULT_AUTHOR_SHORT_BIO;
  const avatarUrl =
    siteSettings?.autor_avatar_url?.trim() ||
    siteSettings?.logo_url?.trim() ||
    '/logo-rancho-prado.png';
  const externalSiteUrl = siteSettings?.autor_site_url?.trim() || DEFAULT_AUTHOR_SITE_URL;

  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'PA';

  const instagramUrl = siteSettings?.instagram_url?.trim() || 'https://www.instagram.com/prado_aqui';
  const youtubeUrl = siteSettings?.youtube_url?.trim() || 'https://www.youtube.com/@pradoaqui';
  const facebookUrl = siteSettings?.facebook_url?.trim() || 'https://www.facebook.com/wislley.prado';
  const tiktokUrl = siteSettings?.tiktok_url?.trim() || 'https://www.tiktok.com/@prado.aqui';
  const phoneDigits = (siteSettings?.telefone_contato || '5538988320108').replace(/\D/g, '');
  const whatsappNumber = phoneDigits.startsWith('55') ? phoneDigits : `55${phoneDigits}`;
  const whatsappUrl = `https://wa.me/${whatsappNumber}`;

  const sameAs = Array.from(
    new Set([externalSiteUrl, instagramUrl, youtubeUrl, facebookUrl, tiktokUrl].filter(Boolean))
  );

  return {
    name,
    role,
    shortBio,
    avatarUrl,
    initials,
    profilePath: AUTHOR_PROFILE_PATH,
    profileCanonicalUrl: AUTHOR_PROFILE_CANONICAL_URL,
    externalSiteUrl,
    instagramUrl,
    youtubeUrl,
    facebookUrl,
    tiktokUrl,
    whatsappUrl,
    sameAs,
  };
}
