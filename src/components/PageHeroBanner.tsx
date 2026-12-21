import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

interface PageHeroBannerProps {
  title: string;
  subtitle: string;
  breadcrumbLabel: string;
}

/**
 * Cabeçalho limpo e leve para páginas dedicadas (sem banner de imagem).
 */
export const PageHeroBanner = ({
  title,
  subtitle,
  breadcrumbLabel,
}: PageHeroBannerProps) => {
  return (
    <section className="w-full bg-gradient-to-r from-rio-blue to-water-green text-white py-10 md:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-white/80 mb-3"
        >
          <Link to="/" className="hover:text-white flex items-center gap-1 transition-colors">
            <Home className="h-3.5 w-3.5" />
            Início
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-75" />
          <span className="text-white font-medium">{breadcrumbLabel}</span>
        </nav>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-3">
          {title}
        </h1>
        <p className="text-base sm:text-lg md:text-xl text-white/90 max-w-3xl leading-relaxed">
          {subtitle}
        </p>
      </div>
    </section>
  );
};
