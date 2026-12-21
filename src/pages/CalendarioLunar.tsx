import React, { useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import LunarCalendar from '@/components/LunarCalendar';
import { AnunciosSection } from '@/components/AnunciosSection';
import { useLunarData } from '@/hooks/useLunarData';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { ChevronRight, Home, Moon, Droplets, Compass, BookOpen, Package } from 'lucide-react';

const PAGE_URL = 'https://ranchoprado.com.br/calendario-lunar';

const LUNAR_FAQS = [
  {
    q: 'Qual é a melhor lua para pescar no Rio São Francisco?',
    a: 'As fases de Lua Nova e Lua Minguante costumam apresentar excelente atividade alimentar de peixes como dourado, tucunaré, surubim e curimba. A Lua Crescente também oferece boas janelas no amanhecer e no entardecer.',
  },
  {
    q: 'Por que a Lua Cheia interfere na pescaria diurna?',
    a: 'Com noites muito claras na Lua Cheia, muitos peixes se alimentam durante a madrugada, reduzindo o apetite nas horas mais quentes do dia. Nessa fase, priorize pescarias ao amanhecer, entardecer ou noturnas.',
  },
  {
    q: 'Como usar a tábua lunar junto com o nível da Represa de Três Marias?',
    a: 'Combine os melhores horários solunares do dia com o monitoramento de volume útil, vazão (defluência) e previsão do tempo da represa para escolher os dias mais produtivos no Velho Chico.',
  },
];

const CalendarioLunar = () => {
  const { data: lunarData } = useLunarData();
  const { data: settings } = useSiteSettings();

  const todayFormatted = useMemo(() => {
    const str = new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return str.charAt(0).toUpperCase() + str.slice(1);
  }, []);

  const currentPhase = lunarData?.currentPhase?.phase;
  const currentIllumination = lunarData?.currentPhase?.illumination;

  const pageTitle = currentPhase
    ? `Lua de Hoje: Lua ${currentPhase} (${currentIllumination}%) | Calendário Lunar para Pesca - Rancho Prado`
    : 'Lua de Hoje e Calendário Lunar para Pesca | Rio São Francisco - Rancho Prado';

  const pageDescription = currentPhase
    ? `Lua de hoje (${todayFormatted}): Lua ${currentPhase} com ${currentIllumination}% de iluminação. Confira as próximas fases lunares e os melhores horários para pesca em Três Marias/MG.`
    : 'Veja a Lua de Hoje, próximas fases da lua e os melhores horários solunares para pesca no Rio São Francisco e Represa de Três Marias/MG.';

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
              name: 'Calendário Lunar',
              item: PAGE_URL,
            },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: LUNAR_FAQS.map((item) => ({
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
          content="lua de hoje, calendário lunar para pesca, fase da lua hoje, melhor lua para pescar, tábua solunar pesca Três Marias, calendário lunar Rio São Francisco"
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
        <section className="relative bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 py-16 text-white overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-white/80 mb-4">
              <Link to="/" className="hover:text-white flex items-center gap-1">
                <Home className="h-3.5 w-3.5" />
                Início
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-white font-medium">Calendário Lunar</span>
            </nav>

            <div className="flex items-center gap-3 mb-3">
              <Moon className="h-8 w-8 text-yellow-200 shrink-0" />
              <h1 className="text-3xl md:text-5xl font-bold drop-shadow-md">
                Lua de Hoje e Calendário Lunar para Pesca
              </h1>
            </div>
            <p className="text-lg md:text-xl text-white/95 max-w-3xl drop-shadow-md">
              {todayFormatted} — Acompanhe a fase da lua atual, iluminação, próximas viradas lunares e
              os melhores horários para pescar no Rio São Francisco em Três Marias/MG.
            </p>
          </div>
        </section>

        {/* Calendário Lunar em Tempo Real */}
        <LunarCalendar isDedicatedPage />

        {/* Guia SEO sobre Fases da Lua na Pesca + FAQ + Links Internos */}
        <section className="bg-muted/30 border-t py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
              Perguntas Frequentes sobre a Lua de Hoje e Pesca
            </h2>

            <div className="grid md:grid-cols-3 gap-6 mb-12">
              {LUNAR_FAQS.map((item) => (
                <div key={item.q} className="bg-card border rounded-xl p-5 shadow-sm">
                  <h3 className="font-semibold text-foreground mb-2">{item.q}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                to="/nivel-da-represa"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Droplets className="h-6 w-6 text-rio-blue shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Nível da Represa</div>
                  <div className="text-xs text-muted-foreground">Volume útil e vazão hoje</div>
                </div>
              </Link>

              <Link
                to="/ranchos"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Compass className="h-6 w-6 text-water-green shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Ranchos em Três Marias</div>
                  <div className="text-xs text-muted-foreground">Aluguel à beira do rio</div>
                </div>
              </Link>

              <Link
                to="/pacotes"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Package className="h-6 w-6 text-sunset-orange shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Pacotes de Pesca</div>
                  <div className="text-xs text-muted-foreground">Barco, guia e hospedagem</div>
                </div>
              </Link>

              <Link
                to="/blog"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <BookOpen className="h-6 w-6 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Blog de Pesca</div>
                  <div className="text-xs text-muted-foreground">Dicas e guias do Velho Chico</div>
                </div>
              </Link>
            </div>
          </div>
        </section>
        {/* Propaganda / Patrocinado no final da página */}
        <AnunciosSection posicao="final_calendario_lunar" />
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default CalendarioLunar;
