import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export const ADSENSE_CLIENT_ID = 'ca-pub-5278450715289775';

interface AdSenseUnitProps {
  slot: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal' | 'vertical';
  responsive?: boolean;
  className?: string;
  minHeight?: number;
}

/**
 * Componente seguro de bloco Google AdSense para SPA React.
 * Nunca renderiza em rotas administrativas (/admin).
 */
export const AdSenseUnit = ({
  slot,
  format = 'auto',
  responsive = true,
  className = '',
  minHeight = 100,
}: AdSenseUnitProps) => {
  const { pathname } = useLocation();
  const pushedRef = useRef(false);

  const isBlockedRoute = pathname.startsWith('/admin');

  useEffect(() => {
    if (isBlockedRoute || !slot || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignora caso bloqueador de anúncios impeça o carregamento
    }
  }, [isBlockedRoute, slot, pathname]);

  if (isBlockedRoute || !slot) {
    return null;
  }

  return (
    <div
      className={`w-full overflow-hidden my-4 ${className}`}
      style={{ minHeight }}
      aria-label="Publicidade"
    >
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive ? 'true' : 'false'}
      />
    </div>
  );
};
