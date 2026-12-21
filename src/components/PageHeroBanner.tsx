import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import defaultHeroImage from '@/assets/pescaria-rio-sao-francisco-header.jpg';

interface PageHeroBannerProps {
  title: string;
  subtitle: string;
  breadcrumbLabel: string;
  imageUrl?: string | null;
}

export const PageHeroBanner = ({
  title,
  subtitle,
  breadcrumbLabel,
  imageUrl,
}: PageHeroBannerProps) => {
  const bgImage = imageUrl || defaultHeroImage;

  return (
    <section
      className="relative w-full min-h-[320px] md:min-h-[400px] flex items-center justify-center overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: `url("${bgImage}")` }}
    >
      {/* Escurecimento cinematográfico suave para contraste do texto branco */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/20" />

      {/* Degradê inferior suave dissolvendo para o fundo branco da página */}
      <div className="absolute inset-x-0 bottom-0 h-32 md:h-40 bg-gradient-to-t from-background via-background/75 to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 text-center text-white">
        <nav
          aria-label="Breadcrumb"
          className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm text-white/85 mb-4 drop-shadow"
        >
          <Link to="/" className="hover:text-white flex items-center gap-1 transition-colors">
            <Home className="h-3.5 w-3.5" />
            Início
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-75" />
          <span className="text-white font-medium">{breadcrumbLabel}</span>
        </nav>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4 drop-shadow-md">
          {title}
        </h1>
        <p className="text-base sm:text-lg md:text-xl text-white/95 max-w-3xl mx-auto leading-relaxed drop-shadow">
          {subtitle}
        </p>
      </div>
    </section>
  );
};
