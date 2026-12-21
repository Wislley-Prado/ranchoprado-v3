import React, { useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import DamInfo from '@/components/DamInfo';
import { AnunciosSection } from '@/components/AnunciosSection';
import { useDamData } from '@/hooks/useDamData';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { ChevronRight, Home, Droplets, Compass, BookOpen, Moon, CloudSun } from 'lucide-react';

const PAGE_URL = 'https://ranchoprado.com.br/nivel-da-represa';

const DAM_FAQS = [
  {
    q: 'Com que frequência o nível da Represa de Três Marias é atualizado?',
    a: 'Os dados de nível (cota em metros), volume útil percentual, afluência e defluência da UHE Três Marias são atualizados diariamente com base nos boletins oficiais da CEMIG e do ONS.',
  },
  {
    q: 'O que significa volume útil, afluência e defluência da represa?',
    a: 'Volume útil indica o percentual de água armazenada disponível para operação. Afluência é a vazão de água que entra no reservatório (em m³/s), e defluência é a vazão liberada pela barragem para o Rio São Francisco.',
  },
  {
    q: 'Como o nível e a vazão da barragem influenciam a pesca no Rio São Francisco?',
    a: 'A estabilidade da defluência e o volume útil adequado melhoram a transparência da água e a atividade de peixes como dourado, curimba, piau e surubim. Combinar o monitoramento do nível com o calendário lunar e a previsão do tempo aumenta muito o sucesso da pescaria.',
  },
];

const NivelRepresa = () => {
  const { data: damData } = useDamData();
  const { data: settings } = useSiteSettings();

  const volumePercent = damData?.volume_util_percentual
    ? `${parseFloat(damData.volume_util_percentual).toFixed(1)}%`
    : null;
  const nivelMetros = damData?.nivel_atual
    ? `${parseFloat(damData.nivel_atual).toFixed(2)}m`
    : null;

  const pageTitle = volumePercent
    ? `Nível da Represa de Três Marias Hoje (${volumePercent}) | Rio São Francisco - Rancho Prado`
    : 'Nível da Represa de Três Marias Hoje em Tempo Real | Rio São Francisco - Rancho Prado';

  const pageDescription = volumePercent && nivelMetros
    ? `Acompanhe o nível da Represa de Três Marias hoje: ${nivelMetros} (${volumePercent} de volume útil), afluência, defluência, histórico diário, previsão do tempo e calendário lunar para pesca.`
    : 'Consulte o nível da Represa de Três Marias hoje em tempo real: cota, volume útil (%), afluência, defluência CEMIG, histórico, clima e tábua lunar no Rio São Francisco.';

  const ogImage = settings?.og_image_url || '/og-image.png';

  const structuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: pageTitle,
          description: pageDescription,
          url: PAGE_URL,
          inLanguage: 'pt-BR',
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
              name: 'Nível da Represa',
              item: PAGE_URL,
            },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: DAM_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
      ],
    }),
    [pageTitle, pageDescription]
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <meta
          name="keywords"
          content="nível da represa de Três Marias hoje, volume útil Três Marias, vazão barragem Três Marias CEMIG, afluência defluência Rio São Francisco, cota represa Três Marias"
        />
        <link rel="canonical" href={PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:url" content={PAGE_URL} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
        <meta name="twitter:image" content={ogImage} />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero SEO */}
        <section className="relative bg-gradient-to-r from-rio-blue to-water-green py-16 text-white overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-white/80 mb-4">
              <Link to="/" className="hover:text-white flex items-center gap-1">
                <Home className="h-3.5 w-3.5" />
                Início
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-white font-medium">Nível da Represa</span>
            </nav>

            <div className="flex items-center gap-3 mb-3">
              <Droplets className="h-8 w-8 text-sand-beige shrink-0" />
              <h1 className="text-3xl md:text-5xl font-bold drop-shadow-md">
                Nível da Represa de Três Marias Hoje
              </h1>
            </div>
            <p className="text-lg md:text-xl text-white/95 max-w-3xl drop-shadow-md">
              Monitoramento atualizado do reservatório da UHE Três Marias no Rio São Francisco:
              volume útil, cota atual, afluência, defluência, histórico diário, clima e fases da lua.
            </p>
          </div>
        </section>

        {/* Monitoramento em tempo real da Represa */}
        <DamInfo isDedicatedPage />

        {/* FAQ + Links internos SEO */}
        <section className="bg-muted/30 border-t py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
              Perguntas Frequentes sobre o Nível da Represa de Três Marias
            </h2>

            <div className="grid md:grid-cols-3 gap-6 mb-12">
              {DAM_FAQS.map((item) => (
                <div key={item.q} className="bg-card border rounded-xl p-5 shadow-sm">
                  <h3 className="font-semibold text-foreground mb-2">{item.q}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                to="/calendario-lunar"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Moon className="h-6 w-6 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Calendário Lunar</div>
                  <div className="text-xs text-muted-foreground">Lua de hoje e melhores horários</div>
                </div>
              </Link>

              <Link
                to="/ranchos"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Compass className="h-6 w-6 text-rio-blue shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Ranchos para Aluguel</div>
                  <div className="text-xs text-muted-foreground">Hospedagem às margens do São Francisco</div>
                </div>
              </Link>

              <Link
                to="/previsao-do-tempo"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <CloudSun className="h-6 w-6 text-sky-600 shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Previsão do Tempo</div>
                  <div className="text-xs text-muted-foreground">Clima em Três Marias em tempo real</div>
                </div>
              </Link>

              <Link
                to="/blog"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <BookOpen className="h-6 w-6 text-water-green shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Blog Rancho Prado</div>
                  <div className="text-xs text-muted-foreground">Dicas de pesca e notícias da região</div>
                </div>
              </Link>
            </div>
          </div>
        </section>
        {/* Propaganda / Patrocinado no final da página */}
        <AnunciosSection posicao="final_represa" />
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default NivelRepresa;
