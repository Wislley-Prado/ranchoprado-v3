import React from 'react';
import PackageCard from './PackageCard';
import PackageFeatures from './PackageFeatures';
import { usePacotes, useSiteSettings } from '@/hooks/useOptimizedData';
import { Skeleton } from './ui/skeleton';
import { SectionBannerDivider } from './SectionBannerDivider';
import { formatBRL, stripHtml } from '@/lib/htmlUtils';

const PackagesSection = () => {
  const { data: pacotesData, isLoading } = usePacotes(true);
  const { data: settings } = useSiteSettings();

  // Transform data to expected format
  const packages = React.useMemo(() => {
    if (!pacotesData) return [];
    return pacotesData.map((pacote, index) => {
      const mainImage = pacote.imagens.find(img => img.principal) || pacote.imagens[0];
      const highlights = Array.from(
        new Set([...(pacote.inclusos || []), ...(pacote.caracteristicas || [])].filter(Boolean))
      );
      return {
        id: index + 1,
        slug: pacote.slug || '',
        title: pacote.nome,
        description: stripHtml(pacote.descricao),
        price: formatBRL(pacote.preco),
        duration: pacote.duracao,
        people: `${pacote.pessoas} pessoa${pacote.pessoas > 1 ? 's' : ''}`,
        rating: pacote.rating,
        features: highlights.slice(0, 4),
        image: mainImage?.url || '',
        popular: pacote.popular
      };
    });
  }, [pacotesData]);

  return (
    <section id="pacotes" className="pb-20 bg-sand-beige">
      {/* Banner full-width separando a seção (editável no Admin) */}
      <SectionBannerDivider
        title="Pacotes de Pesca"
        subtitle="Escolha o pacote perfeito para sua experiência no Rio São Francisco. Todos incluem equipamentos de qualidade e guias especializados."
        imageUrl={settings?.banner_pacotes_url}
        fadeFromClass="from-sand-beige via-sand-beige/75"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Packages Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {isLoading ? (
            <>
              <Skeleton className="h-[500px] w-full" />
              <Skeleton className="h-[500px] w-full" />
              <Skeleton className="h-[500px] w-full" />
            </>
          ) : packages.length > 0 ? (
            packages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))
          ) : (
            <div className="col-span-3 text-center py-12">
              <p className="text-gray-500">Nenhum pacote disponível no momento.</p>
            </div>
          )}
        </div>

        {/* Additional Info */}
        <PackageFeatures />
      </div>
    </section>
  );
};

export default PackagesSection;
