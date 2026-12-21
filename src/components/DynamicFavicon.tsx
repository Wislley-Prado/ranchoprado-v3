import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const getIconMimeType = (href: string): string => {
  const clean = href.split('?')[0].toLowerCase();
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  if (clean.endsWith('.ico')) return 'image/x-icon';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  return 'image/png';
};

const replaceFaviconLinks = (faviconUrl: string, pwaIconUrl: string) => {
  const faviconType = getIconMimeType(faviconUrl);
  const pwaType = getIconMimeType(pwaIconUrl);

  // Remove todos os links de favicon/apple-touch-icon antigos (evita conflito com /favicon.png e /favicon.ico do index.html)
  document
    .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]')
    .forEach((el) => el.remove());

  const appendLink = (rel: string, href: string, type?: string, sizes?: string) => {
    const link = document.createElement('link');
    link.rel = rel;
    link.href = href;
    if (type) link.type = type;
    if (sizes) link.setAttribute('sizes', sizes);
    document.head.appendChild(link);
  };

  appendLink('icon', faviconUrl, faviconType);
  appendLink('shortcut icon', faviconUrl, faviconType);
  appendLink('icon', faviconUrl, faviconType, '32x32');
  appendLink('icon', faviconUrl, faviconType, '16x16');
  appendLink('apple-touch-icon', pwaIconUrl || faviconUrl);
  appendLink('icon', pwaIconUrl || faviconUrl, pwaType, '192x192');
};

async function fetchFaviconSettings(): Promise<{ favicon_url?: string | null; pwa_icon_url?: string | null } | null> {
  // 1. Tenta ler da view pública
  const { data, error } = await supabase
    .from('site_settings_public' as any)
    .select('*')
    .limit(1)
    .maybeSingle();

  const pub = data as any;
  if (!error && pub && (pub.favicon_url || pub.pwa_icon_url)) {
    return {
      favicon_url: pub.favicon_url ?? null,
      pwa_icon_url: pub.pwa_icon_url ?? null,
    };
  }

  // 2. Fallback para tabela direta (quando logado como admin e a view pública ainda não tem as colunas)
  const { data: directData } = await supabase
    .from('site_settings')
    .select('favicon_url, pwa_icon_url')
    .limit(1)
    .maybeSingle();

  if (directData && ((directData as any).favicon_url || (directData as any).pwa_icon_url)) {
    return directData as any;
  }

  // 3. Fallback via endpoint público de branding na Vercel
  try {
    const res = await fetch('/api/site-branding');
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const branding = await res.json();
      if (branding?.favicon_url || branding?.pwa_icon_url) {
        return {
          favicon_url: branding.favicon_url ?? null,
          pwa_icon_url: branding.pwa_icon_url ?? null,
        };
      }
    }
  } catch {
    // Segue com ícones padrão locais
  }

  return pub ?? null;
}

export const DynamicFavicon = () => {
  const { data: settings } = useQuery({
    queryKey: ['site-settings-favicon'],
    queryFn: fetchFaviconSettings,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: true,
  });

  useEffect(() => {
    const faviconUrl = settings?.favicon_url || '/icons/icon-32x32.png';
    const pwaIconUrl = settings?.pwa_icon_url || settings?.favicon_url || '/icons/icon-192x192.png';

    replaceFaviconLinks(faviconUrl, pwaIconUrl);
  }, [settings?.favicon_url, settings?.pwa_icon_url]);

  return null;
};
