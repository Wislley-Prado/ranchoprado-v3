import React, { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import RanchCard from '@/components/RanchCard';
import { AnunciosSection } from '@/components/AnunciosSection';
import { useRanchos, useSiteSettings } from '@/hooks/useOptimizedData';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, Search, Loader2, ChevronRight, Droplets, Package, BookOpen, Home } from 'lucide-react';

const PAGE_URL = 'https://ranchoprado.com.br/ranchos';

const Ranchos = () => {
  const { data: ranchosData, isLoading } = useRanchos(true);
  const { data: settings } = useSiteSettings();
  const [searchTerm, setSearchTerm] = useState('');
  const [capacityFilter, setCapacityFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('destaque');

  const ranchos = useMemo(() => {
    if (!ranchosData) return [];

    const mapped = ranchosData.map((rancho) => ({
      id: rancho.id,
      name: rancho.nome,
      slug: rancho.slug,
      description: rancho.descricao,
      location: rancho.localizacao,
      capacity: rancho.capacidade,
      price: rancho.preco,
      rating: rancho.rating,
      destaque: rancho.destaque,
      images: [...rancho.imagens]
        .sort((a, b) => {
          if (a.principal && !b.principal) return -1;
          if (!a.principal && b.principal) return 1;
          return a.ordem - b.ordem;
        })
        .map((img) => img.url),
      amenities: rancho.comodidades,
      available: rancho.disponivel,
      features: {
        bedrooms: rancho.quartos,
        bathrooms: rancho.banheiros,
        area: rancho.area ? `${rancho.area}m²` : '0m²',
      },
    }));

    const filtered = mapped.filter((r) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q);

      const matchesCapacity =
        capacityFilter === 'all' ||
        (capacityFilter === '6' && r.capacity >= 6) ||
        (capacityFilter === '10' && r.capacity >= 10) ||
        (capacityFilter === '15' && r.capacity >= 15);

      return matchesSearch && matchesCapacity;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'preco-asc') return a.price - b.price;
      if (sortBy === 'preco-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (a.destaque && !b.destaque) return -1;
      if (!a.destaque && b.destaque) return 1;
      return 0;
    });
  }, [ranchosData, searchTerm, capacityFilter, sortBy]);

  const ogImage = settings?.banner_ranchos_url || settings?.og_image_url || '/og-image.png';

  const structuredData = useMemo(() => {
    const itemListElements = ranchos.map((r, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `https://ranchoprado.com.br/rancho/${r.slug}`,
      name: r.name,
    }));

    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: 'Ranchos para Aluguel em Três Marias | Rancho Prado',
          description:
            'Alugue ranchos completos às margens do Rio São Francisco e da Represa de Três Marias/MG com estrutura para pesca esportiva e lazer em família.',
          url: PAGE_URL,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: itemListElements.length,
            itemListElement: itemListElements,
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Início',
              item: 'https://ranchoprado.com.br/',
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Ranchos',
              item: PAGE_URL,
            },
          ],
        },
      ],
    };
  }, [ranchos]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Ranchos para Aluguel em Três Marias | Rio São Francisco - Rancho Prado</title>
        <meta
          name="description"
          content="Alugue ranchos exclusivos às margens do Rio São Francisco e da Represa de Três Marias/MG. Estrutura completa para pescaria esportiva, famílias e grupos."
        />
        <meta
          name="keywords"
          content="ranchos para alugar Três Marias, rancho beira rio São Francisco, aluguel de rancho pesca MG, rancho represa Três Marias, Rancho Prado"
        />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Ranchos para Aluguel em Três Marias | Rancho Prado" />
        <meta
          property="og:description"
          content="Ranchos completos às margens do Rio São Francisco em Três Marias/MG para sua pescaria ou final de semana."
        />
        <meta property="og:image" content={ogImage} />
        <meta property="og:url" content={PAGE_URL} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Ranchos para Aluguel em Três Marias | Rancho Prado" />
        <meta name="twitter:image" content={ogImage} />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-r from-rio-blue to-water-green py-12 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-white/80 mb-4">
              <Link to="/" className="hover:text-white flex items-center gap-1">
                <Home className="h-3.5 w-3.5" />
                Início
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-white font-medium">Ranchos</span>
            </nav>

            <h1 className="text-3xl md:text-5xl font-bold mb-3 drop-shadow-sm">
              Ranchos para Aluguel em Três Marias
            </h1>
            <p className="text-base md:text-xl text-white/95 max-w-3xl">
              Escolha o rancho ideal às margens do Rio São Francisco e da Represa de Três Marias/MG.
              Conforto, acesso ao rio e estrutura completa para pescadores e famílias.
            </p>
          </div>
        </section>

        {/* Banner de Destaque limpo (sem texto sobreposto nem cortes) */}
        {settings?.banner_ranchos_url && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
            <div className="rounded-2xl overflow-hidden shadow-xl border border-border bg-card">
              <img
                src={settings.banner_ranchos_url}
                alt="Banner Ranchos para Aluguel em Três Marias"
                className="w-full h-auto block"
              />
            </div>
          </section>
        )}

        {/* Filtros */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-card border rounded-xl p-4 shadow-sm">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Buscar por nome, região ou comodidade..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={capacityFilter} onValueChange={setCapacityFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Capacidade" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Qualquer capacidade</SelectItem>
                <SelectItem value="6">6+ pessoas</SelectItem>
                <SelectItem value="10">10+ pessoas</SelectItem>
                <SelectItem value="15">15+ pessoas</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="destaque">Mais relevantes</SelectItem>
                <SelectItem value="preco-asc">Menor preço</SelectItem>
                <SelectItem value="preco-desc">Maior preço</SelectItem>
                <SelectItem value="rating">Melhor avaliação</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </section>

        {/* Listagem */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {isLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-12 w-12 animate-spin text-rio-blue" />
            </div>
          ) : ranchos.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {ranchos.map((rancho) => (
                <RanchCard key={rancho.id} ranch={rancho} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-muted/30 rounded-xl border">
              <MapPin className="h-14 w-14 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Nenhum rancho encontrado</h2>
              <p className="text-muted-foreground mb-4">
                Tente limpar os filtros para visualizar todas as opções disponíveis.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm('');
                  setCapacityFilter('all');
                }}
              >
                Limpar filtros
              </Button>
            </div>
          )}
        </section>

        {/* Conteúdo SEO e Links Internos */}
        <section className="bg-muted/30 border-t py-14 mt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-10">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
                Por que alugar um rancho em Três Marias no Rio São Francisco?
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-3">
                A região de Três Marias/MG é um dos principais destinos de pesca esportiva do Brasil,
                famosa pela pesca de dourado, surubim, curimba, piau e tucunaré. Nossos ranchos oferecem
                acesso facilitado às águas do Velho Chico e da represa, área gourmet, quartos climatizados
                e espaço seguro para embarcações.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Antes de programar sua viagem, acompanhe o nível atualizado da represa e confira nossas
                dicas exclusivas de pescaria no blog.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <Link
                to="/nivel-da-represa"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Droplets className="h-6 w-6 text-rio-blue shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Nível da Represa Hoje</div>
                  <div className="text-xs text-muted-foreground">Dados em tempo real da UHE Três Marias</div>
                </div>
              </Link>

              <Link
                to="/pacotes"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Package className="h-6 w-6 text-sunset-orange shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Pacotes de Pesca</div>
                  <div className="text-xs text-muted-foreground">Roteiros completos com barco e guia</div>
                </div>
              </Link>

              <Link
                to="/blog"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <BookOpen className="h-6 w-6 text-water-green shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Blog de Pesca</div>
                  <div className="text-xs text-muted-foreground">Guias, iscas e notícias do São Francisco</div>
                </div>
              </Link>
            </div>
          </div>
        </section>
        {/* Propaganda / Patrocinado no final da página */}
        <AnunciosSection posicao="final_ranchos" />
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default Ranchos;
