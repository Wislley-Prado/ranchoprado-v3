import React from 'react';
import defaultHeroImage from '@/assets/pescaria-rio-sao-francisco-header.jpg';

interface SectionBannerDividerProps {
  title: string;
  subtitle: string;
  imageUrl?: string | null;
  fadeFromClass?: string;
  children?: React.ReactNode;
}

/**
 * Banner separador full-width cinematográfico para seções da Home.
 * Usa a imagem configurada no Admin (ou a foto padrão do pôr do sol no rio)
 * com degradê inferior dissolvendo suavemente para o fundo da seção.
 */
export const SectionBannerDivider = ({
  title,
  subtitle,
  imageUrl,
  fadeFromClass = 'from-background via-background/75',
  children,
}: SectionBannerDividerProps) => {
  const bgImage = imageUrl || defaultHeroImage;

  return (
    <div
      className="relative w-full min-h-[280px] md:min-h-[360px] flex items-center justify-center overflow-hidden bg-cover bg-center mb-12"
      style={{ backgroundImage: `url("${bgImage}")` }}
    >
      {/* Contraste suave para leitura do texto branco */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/20" />

      {/* Degradê inferior dissolvendo na cor de fundo da seção */}
      <div
        className={`absolute inset-x-0 bottom-0 h-28 md:h-36 bg-gradient-to-t ${fadeFromClass} to-transparent pointer-events-none`}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 text-center text-white">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4 drop-shadow-md">
          {title}
        </h2>
        <p className="text-base sm:text-lg md:text-xl text-white/95 max-w-3xl mx-auto leading-relaxed drop-shadow">
          {subtitle}
        </p>
        {children}
      </div>
    </div>
  );
};
