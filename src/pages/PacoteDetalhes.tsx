import { useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { AnunciosSection } from '@/components/AnunciosSection';
import {
  Loader2,
  ArrowLeft,
  Star,
  Clock,
  Users,
  MapPin,
  Sparkles,
  CheckCircle2,
  Play,
  Navigation,
  Compass,
  ExternalLink,
  Copy,
  MessageCircle,
  Package,
  HelpCircle,
} from 'lucide-react';
import { YouTubePlayer } from '@/components/YouTubePlayer';
import { usePacoteAnalytics, dispararPixel } from '@/hooks/usePacoteAnalytics';
import { PacoteFAQs } from '@/components/PacoteFAQs';
import { PackageAbout } from '@/components/packages/PackageAbout';
import { PackagePricing } from '@/components/packages/PackagePricing';
import { PackageTestimonials } from '@/components/packages/PackageTestimonials';
import { ImageGallery } from '@/components/ImageGallery';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { usePacoteBySlug, useSiteSettings } from '@/hooks/useOptimizedData';
import { buildPacoteWhatsAppLink } from '@/lib/pacoteCheckout';
import { ShareButtons } from '@/components/ShareButtons';
import { SITE_CONFIG } from '@/lib/constants';
import { stripHtml, formatSeoTitle, formatSeoDescription } from '@/lib/htmlUtils';

const TIPO_LABELS: Record<string, string> = {
  pescaria: 'Pacote de Pescaria',
  completo: 'Pacote Completo',
  personalizado: 'Pacote Personalizado',
};

const PacoteDetalhes = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const { data: pacoteData, isLoading: loading } = usePacoteBySlug(slug);
  const { data: siteSettings } = useSiteSettings();

  const pacote = useMemo(() => {
    if (!pacoteData) return null;
    return {
      id: pacoteData.id,
      nome: pacoteData.nome,
      slug: pacoteData.slug,
      descricao: pacoteData.descricao,
      preco: pacoteData.preco,
      duracao: pacoteData.duracao,
      pessoas: pacoteData.pessoas,
      rating: pacoteData.rating,
      tipo: pacoteData.tipo || 'pescaria',
      caracteristicas: pacoteData.caracteristicas || [],
      inclusos: pacoteData.inclusos || [],
      garantias: pacoteData.garantias ?? null,
      ativo: pacoteData.ativo,
      popular: pacoteData.popular,
      destaque: pacoteData.destaque,
      parcelas_quantidade: pacoteData.parcelas_quantidade,
      parcela_valor: pacoteData.parcela_valor,
      desconto_avista: pacoteData.desconto_avista,
      vagas_disponiveis: pacoteData.vagas_disponiveis,
      video_youtube: pacoteData.video_youtube,
      tracking_code: pacoteData.tracking_code,
      telefone_whatsapp: pacoteData.telefone_whatsapp,
      checkout_url: pacoteData.checkout_url ?? null,
      checkout_texto_botao: pacoteData.checkout_texto_botao ?? null,
      checkout_nova_aba: pacoteData.checkout_nova_aba ?? true,
      whatsapp_ativo: pacoteData.whatsapp_ativo ?? true,
      whatsapp_url: pacoteData.whatsapp_url ?? null,
      whatsapp_texto_botao: pacoteData.whatsapp_texto_botao ?? null,
      mensagem_whatsapp: pacoteData.mensagem_whatsapp ?? null,
      endereco_completo: pacoteData.endereco_completo,
      latitude: pacoteData.latitude,
      longitude: pacoteData.longitude,
      imagens: (pacoteData.imagens || []).map((img) => ({
        url: img.url,
        alt_text: img.alt_text || '',
        principal: img.principal,
      })),
    };
  }, [pacoteData]);

  usePacoteAnalytics(pacote?.id || '', 'visualizacao');

  useEffect(() => {
    if (pacote?.id && pacote.tracking_code) {
      dispararPixel(pacote.tracking_code, 'ViewContent', {
        content_name: pacote.nome,
        content_id: pacote.id,
        content_type: 'product',
        value: pacote.preco,
        currency: 'BRL',
      });
    }
  }, [pacote]);

  useEffect(() => {
    if (!loading && !pacote) {
      toast.error('Pacote não encontrado ou temporariamente indisponível');
      navigate('/pacotes');
    }
  }, [loading, pacote, navigate]);

  const handleWhatsAppClick = () => {
    if (!pacote) return;
    if (pacote.tracking_code) {
      dispararPixel(pacote.tracking_code, 'Contact', {
        content_name: pacote.nome,
        content_id: pacote.id,
        content_type: 'product',
      });
    }

    const whatsappHref = buildPacoteWhatsAppLink({
      pacoteNome: pacote.nome,
      telefonePacote: pacote.telefone_whatsapp,
      telefoneSite: siteSettings?.whatsapp_numero,
      whatsappUrl: pacote.whatsapp_url,
      mensagem: pacote.mensagem_whatsapp,
      intent: 'question',
    });
    window.open(whatsappHref, '_blank', 'noopener,noreferrer');
  };

  const handleReservarClick = () => {
    if (!pacote) return;
    if (pacote.tracking_code) {
      dispararPixel(pacote.tracking_code, 'InitiateCheckout', {
        content_name: pacote.nome,
        content_id: pacote.id,
        content_type: 'product',
        value: pacote.preco,
        currency: 'BRL',
      });
    }

    if (pacote.checkout_url) {
      if (pacote.checkout_nova_aba !== false) {
        window.open(pacote.checkout_url, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = pacote.checkout_url;
      }
      return;
    }

    const reserveWhatsappHref = buildPacoteWhatsAppLink({
      pacoteNome: pacote.nome,
      telefonePacote: pacote.telefone_whatsapp,
      telefoneSite: siteSettings?.whatsapp_numero,
      whatsappUrl: pacote.whatsapp_url,
      mensagem: pacote.mensagem_whatsapp,
      intent: 'reserve',
    });
    window.open(reserveWhatsappHref, '_blank', 'noopener,noreferrer');
  };

  const getTier = (): 'vip' | 'luxo' | 'diamante' => {
    if (!pacote) return 'vip';
    if (pacote.preco > 2000) return 'diamante';
    if (pacote.preco > 1500) return 'luxo';
    return 'vip';
  };

  const includedItems = useMemo(() => {
    if (!pacote) return [];
    const combined = [...pacote.inclusos, ...pacote.caracteristicas]
      .map((item) => item?.trim())
      .filter(Boolean);
    return Array.from(new Set(combined));
  }, [pacote]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!pacote) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Pacote não encontrado</p>
      </div>
    );
  }

  const tier = getTier();
  const heroImage =
    pacote.imagens.find((img) => img.principal)?.url ||
    pacote.imagens[0]?.url ||
    'https://ranchoprado.com.br/og-image.png';
  const pageUrl = `${SITE_CONFIG.PRODUCTION_DOMAIN}/pacote/${pacote.slug}`;
  const seoTitle = formatSeoTitle(pacote.nome, 'Rancho Prado', 65);
  const metaDescription = formatSeoDescription(
    pacote.descricao,
    `Pacote ${pacote.nome}: ${pacote.duracao} para ${pacote.pessoas} pessoa${pacote.pessoas > 1 ? 's' : ''} no Rio São Francisco em Três Marias/MG.`,
    155
  );
  const locationLabel = pacote.endereco_completo || 'Rio São Francisco • Três Marias/MG';

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={metaDescription} />
        <meta property="og:title" content={`${pacote.nome} | Rancho Prado`} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:image" content={heroImage} />
        <meta property="og:url" content={pageUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${pacote.nome} | Rancho Prado`} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content={heroImage} />
        <link rel="canonical" href={pageUrl} />
      </Helmet>

      <Header />

      {/* Barra superior de navegação rápida */}
      <div className="sticky top-0 z-30 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/pacotes')}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para pacotes
          </Button>
          {pacote.whatsapp_ativo ? (
            <Button
              size="sm"
              onClick={handleWhatsAppClick}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">
                {pacote.whatsapp_texto_botao || 'Tirar dúvidas no WhatsApp'}
              </span>
              <span className="sm:hidden">WhatsApp</span>
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={handleReservarClick}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{pacote.checkout_texto_botao || 'Garantir Minha Vaga'}</span>
            </Button>
          )}
        </div>
      </div>

      <main className="flex-1">
        {/* Cabeçalho limpo do Pacote */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-5">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="outline" className="gap-1.5 text-primary border-primary/30 bg-primary/5">
              <Package className="w-3.5 h-3.5" />
              {TIPO_LABELS[pacote.tipo] || 'Pacote de Pescaria'}
            </Badge>
            {pacote.popular && (
              <Badge className="gap-1 bg-sunset-orange text-white border-0">
                <Sparkles className="w-3 h-3" />
                Mais Popular
              </Badge>
            )}
            {pacote.destaque && (
              <Badge variant="secondary">Em Destaque</Badge>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground tracking-tight leading-tight">
            {pacote.nome}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              <span>{Number(pacote.rating || 5).toFixed(1)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-primary" />
              <span>{pacote.duracao}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              <span>
                {pacote.pessoas} pessoa{pacote.pessoas > 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-primary" />
              <span>{locationLabel}</span>
            </div>
          </div>
        </section>

        {/* Galeria Principal de Fotos no Topo (sem corte em artes promocionais) */}
        {pacote.imagens.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
            <ImageGallery
              images={pacote.imagens}
              title={pacote.nome}
              fit="smartContain"
            />
          </section>
        )}

        {/* Conteúdo Principal (2 colunas) + Card de Preço Sticky */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Coluna Esquerda - Informações Completas */}
            <div className="lg:col-span-2 space-y-8">
              {/* Resumo Rápido */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Card className="border bg-muted/20">
                  <CardContent className="p-4 text-center space-y-1">
                    <Clock className="w-5 h-5 text-primary mx-auto" />
                    <p className="text-xs text-muted-foreground">Duração</p>
                    <p className="text-sm font-semibold text-foreground">{pacote.duracao}</p>
                  </CardContent>
                </Card>
                <Card className="border bg-muted/20">
                  <CardContent className="p-4 text-center space-y-1">
                    <Users className="w-5 h-5 text-primary mx-auto" />
                    <p className="text-xs text-muted-foreground">Capacidade</p>
                    <p className="text-sm font-semibold text-foreground">
                      {pacote.pessoas} pessoa{pacote.pessoas > 1 ? 's' : ''}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border bg-muted/20">
                  <CardContent className="p-4 text-center space-y-1">
                    <MapPin className="w-5 h-5 text-primary mx-auto" />
                    <p className="text-xs text-muted-foreground">Local</p>
                    <p className="text-sm font-semibold text-foreground line-clamp-1">{locationLabel}</p>
                  </CardContent>
                </Card>
                <Card className="border bg-muted/20">
                  <CardContent className="p-4 text-center space-y-1">
                    <Star className="w-5 h-5 text-yellow-500 fill-yellow-400 mx-auto" />
                    <p className="text-xs text-muted-foreground">Avaliação</p>
                    <p className="text-sm font-semibold text-foreground">
                      {Number(pacote.rating || 5).toFixed(1)} / 5.0
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Sobre este pacote (HTML rico formatado) */}
              <PackageAbout description={pacote.descricao} />

              {/* O que está incluído */}
              {includedItems.length > 0 && (
                <Card className="border shadow-sm">
                  <CardContent className="p-6 md:p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-1">
                      O que está incluído
                    </h2>
                    <p className="text-sm text-muted-foreground mb-6">
                      Tudo o que acompanha a sua experiência neste pacote
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {includedItems.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-3 p-3.5 rounded-xl bg-muted/30 border border-border/50"
                        >
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span className="text-sm font-medium text-foreground">{item}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Vídeo do Pacote */}
              {pacote.video_youtube && (
                <Card className="overflow-hidden border shadow-sm">
                  <CardContent className="p-6 md:p-8 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                          <Play className="h-5 w-5 fill-current" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-foreground">Vídeo da Experiência</h2>
                          <p className="text-sm text-muted-foreground">
                            Assista um pouco do que te espera neste pacote
                          </p>
                        </div>
                      </div>
                    </div>
                    <YouTubePlayer videoUrl={pacote.video_youtube} title={pacote.nome} hideCaption />
                  </CardContent>
                </Card>
              )}

              {/* Localização */}
              {pacote.latitude && pacote.longitude && (
                <Card className="overflow-hidden border shadow-sm">
                  <CardContent className="p-6 md:p-8 space-y-5">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-foreground">Localização</h2>
                        <p className="text-sm text-muted-foreground">
                          Veja onde acontece a pescaria
                        </p>
                      </div>
                    </div>

                    {pacote.endereco_completo && (
                      <div className="p-4 rounded-xl bg-muted/40 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <Navigation className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                          <span className="font-medium text-foreground">{pacote.endereco_completo}</span>
                        </div>
                        <div className="flex gap-2 flex-shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              window.open(
                                `https://www.google.com/maps?q=${pacote.latitude},${pacote.longitude}`,
                                '_blank'
                              )
                            }
                          >
                            <ExternalLink className="h-4 w-4 mr-1.5" />
                            Abrir no Maps
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(pacote.endereco_completo || '');
                              toast.success('Endereço copiado!');
                            }}
                          >
                            <Copy className="h-4 w-4 mr-1.5" />
                            Copiar
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl overflow-hidden border">
                      <div className="bg-slate-900 px-4 py-2.5 flex items-center justify-between text-white text-xs sm:text-sm">
                        <span className="flex items-center gap-2">
                          <Compass className="h-4 w-4 text-sky-400" />
                          {Math.abs(pacote.latitude).toFixed(4)}°S, {Math.abs(pacote.longitude).toFixed(4)}°W
                        </span>
                        <Badge className="bg-white/15 text-white border-0 text-xs">
                          Localização exata
                        </Badge>
                      </div>
                      <div className="relative w-full h-[360px]">
                        <iframe
                          src={`https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d3000!2d${pacote.longitude}!3d${pacote.latitude}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1spt-BR!2sbr!4v1`}
                          width="100%"
                          height="100%"
                          style={{ border: 0 }}
                          allowFullScreen
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          title={`Mapa - ${pacote.nome}`}
                          className="absolute inset-0"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Depoimentos */}
              <Card className="border shadow-sm">
                <CardContent className="p-6 md:p-8 space-y-5">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">O que nossos clientes dizem</h2>
                    <p className="text-sm text-muted-foreground">
                      Experiências reais de quem já pescou com a gente
                    </p>
                  </div>
                  <PackageTestimonials
                    pacoteId={pacote.id}
                    tipoPacote={pacote.tipo as 'pescaria' | 'completo' | 'personalizado'}
                    maxItems={4}
                  />
                </CardContent>
              </Card>

              {/* Perguntas Frequentes */}
              <Card className="border shadow-sm">
                <CardContent className="p-6 md:p-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                      <HelpCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-foreground">Perguntas Frequentes</h2>
                      <p className="text-sm text-muted-foreground">
                        Tire todas as suas dúvidas antes de reservar
                      </p>
                    </div>
                  </div>
                  <PacoteFAQs pacoteId={pacote.id} />
                </CardContent>
              </Card>

              {/* Compartilhar (embaixo do FAQ) */}
              <ShareButtons
                titulo={pacote.nome}
                url={pageUrl}
                descricao={`Pacote ${pacote.duracao} para ${pacote.pessoas} pessoa${pacote.pessoas > 1 ? 's' : ''}`}
              />
            </div>

            {/* Coluna Direita - Preço e Reserva Sticky */}
            <div className="lg:col-span-1">
              <PackagePricing
                price={pacote.preco}
                tier={tier}
                installments={
                  pacote.parcela_valor || pacote.parcelas_quantidade
                    ? {
                        count: pacote.parcelas_quantidade || 10,
                        value:
                          pacote.parcela_valor ||
                          pacote.preco / (pacote.parcelas_quantidade || 10),
                      }
                    : undefined
                }
                discount={pacote.desconto_avista}
                spotsLeft={pacote.vagas_disponiveis}
                guarantees={pacote.garantias}
                reserveButtonText={pacote.checkout_texto_botao}
                whatsappButtonText={pacote.whatsapp_texto_botao}
                showWhatsAppButton={pacote.whatsapp_ativo}
                onReserveClick={handleReservarClick}
                onWhatsAppClick={handleWhatsAppClick}
              />
            </div>
          </div>
        </section>
      </main>

      {/* Propaganda / Patrocinado no final da página */}
      <AnunciosSection posicao="final_pacote_detalhes" />
      <Footer />
    </div>
  );
};

export default PacoteDetalhes;
