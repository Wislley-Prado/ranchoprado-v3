import React, { useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import WeatherDashboard from '@/components/WeatherDashboard';
import { AnunciosSection } from '@/components/AnunciosSection';
import { useWeatherData } from '@/hooks/useWeatherData';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { ChevronRight, Home, CloudSun, Droplets, Moon, Compass, BookOpen } from 'lucide-react';

const PAGE_URL = 'https://ranchoprado.com.br/previsao-do-tempo';

const WEATHER_FAQS = [
  {
    q: 'Como a pressão atmosférica e o vento afetam a pesca em Três Marias/MG?',
    a: 'Pressão atmosférica estável entre 1013 e 1020 hPa e ventos fracos (abaixo de 15 km/h) deixam as águas da Represa de Três Marias e do Rio São Francisco mais seguras para navegação e favorecem a atividade dos peixes.',
  },
  {
    q: 'Qual a melhor época climática para pescar no Rio São Francisco?',
    a: 'Os períodos de tempo firme e temperaturas entre 20°C e 28°C oferecem excelentes condições de pesca esportiva, especialmente no amanhecer e final da tarde. Sempre confira a previsão de 7 dias antes de embarcar.',
  },
  {
    q: 'Os dados meteorológicos de Três Marias são atualizados em tempo real?',
    a: 'Sim. Exibimos temperatura atual, sensação térmica, umidade, velocidade do vento, nebulosidade, pressão atmosférica, nascer/pôr do sol e previsão estendida de 7 dias com índice específico para pesca.',
  },
];

const PrevisaoTempo = () => {
  const { data: weatherData } = useWeatherData();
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

  const temp = weatherData?.current?.temperature != null
    ? `${Math.round(weatherData.current.temperature)}°C`
    : null;
  const desc = weatherData?.current?.weather_description || null;

  const pageTitle = temp
    ? `Previsão do Tempo em Três Marias Hoje (${temp}) | Condições Meteorológicas - Rancho Prado`
    : 'Condições Meteorológicas e Previsão do Tempo em Três Marias/MG | Rancho Prado';

  const pageDescription = temp && desc
    ? `Condições meteorológicas em Três Marias/MG hoje (${todayFormatted}): ${temp}, ${desc}. Acompanhe vento, pressão atmosférica, previsão 7 dias e índice para pesca no Rio São Francisco.`
    : 'Dados meteorológicos em tempo real para Três Marias/MG: temperatura, vento, pressão, umidade, previsão de 7 dias e condições para pesca no Rio São Francisco.';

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
              name: 'Previsão do Tempo',
              item: PAGE_URL,
            },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: WEATHER_FAQS.map((item) => ({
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
          content="previsão do tempo Três Marias MG, clima Três Marias hoje, condições meteorológicas Rio São Francisco, vento represa Três Marias, tempo para pesca Três Marias"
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
        <section className="relative bg-gradient-to-r from-sky-700 via-rio-blue to-water-green py-16 text-white overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-white/80 mb-4">
              <Link to="/" className="hover:text-white flex items-center gap-1">
                <Home className="h-3.5 w-3.5" />
                Início
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-white font-medium">Previsão do Tempo</span>
            </nav>

            <div className="flex items-center gap-3 mb-3">
              <CloudSun className="h-8 w-8 text-yellow-200 shrink-0" />
              <h1 className="text-3xl md:text-5xl font-bold drop-shadow-md">
                Condições Meteorológicas em Três Marias/MG
              </h1>
            </div>
            <p className="text-lg md:text-xl text-white/95 max-w-3xl drop-shadow-md">
              {todayFormatted} — Dados em tempo real para Três Marias/MG e Rio São Francisco.
              Planeje sua pescaria com temperatura, vento, pressão atmosférica e previsão de 7 dias.
            </p>
          </div>
        </section>

        {/* Painel Meteorológico em Tempo Real */}
        <WeatherDashboard isDedicatedPage />

        {/* FAQ + Links internos SEO */}
        <section className="bg-muted/30 border-t py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
              Perguntas Frequentes sobre o Clima em Três Marias
            </h2>

            <div className="grid md:grid-cols-3 gap-6 mb-12">
              {WEATHER_FAQS.map((item) => (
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
                to="/calendario-lunar"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Moon className="h-6 w-6 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Calendário Lunar</div>
                  <div className="text-xs text-muted-foreground">Lua de hoje e horários de pesca</div>
                </div>
              </Link>

              <Link
                to="/ranchos"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Compass className="h-6 w-6 text-water-green shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Ranchos em Três Marias</div>
                  <div className="text-xs text-muted-foreground">Aluguel às margens do rio</div>
                </div>
              </Link>

              <Link
                to="/blog"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <BookOpen className="h-6 w-6 text-sunset-orange shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Blog Rancho Prado</div>
                  <div className="text-xs text-muted-foreground">Dicas e guias do São Francisco</div>
                </div>
              </Link>
            </div>
          </div>
        </section>
        {/* Propaganda / Patrocinado no final da página */}
        <AnunciosSection posicao="final_previsao_tempo" />
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default PrevisaoTempo;
