import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BlogCard from '@/components/BlogCard';
import { AnunciosSection } from '@/components/AnunciosSection';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { resolveAuthorProfile } from '@/lib/authorProfile';
import { getBlogPostPath } from '@/lib/blogUrls';
import {
  BadgeCheck,
  MapPin,
  BookOpen,
  Compass,
  Fish,
  Droplets,
  ShieldCheck,
  ExternalLink,
  Instagram,
  Youtube,
  Facebook,
  MessageCircle,
  Home,
  Package,
  ArrowLeft,
} from 'lucide-react';

const EXPERTISE_AREAS = [
  {
    icon: Fish,
    title: 'Pesca Esportiva no Velho Chico',
    description:
      'Técnicas práticas, épocas ideais, iscas e pontos produtivos para Dourado, Tucunaré, Piapara, Curimba, Traíra e Surubim em Três Marias e no Rio Paracatu.',
  },
  {
    icon: Droplets,
    title: 'Monitoramento da Represa e Clima',
    description:
      'Acompanhamento constante do volume útil da Represa de Três Marias, defluência, previsão meteorológica e fases da lua para planejar pescarias com precisão.',
  },
  {
    icon: Compass,
    title: 'Turismo Local & Cachoeiras de MG',
    description:
      'Roteiros reais pelas cachoeiras de Três Marias e região (Barreirama, Guará, Riachão, Forquilha, Cascata das Virgens), praias de água doce e cultura sertaneja.',
  },
  {
    icon: ShieldCheck,
    title: 'Legislação, Piracema e Licenças',
    description:
      'Guias atualizados passo a passo sobre Carteira de Pesca Amadora no Gov.br, calendário da Piracema em Minas Gerais e boas práticas de pesca sustentável.',
  },
];

const AutorPradoAqui = () => {
  const { data: siteSettings } = useSiteSettings();
  const author = useMemo(() => resolveAuthorProfile(siteSettings), [siteSettings]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['author-posts-prado-aqui'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('id, titulo, slug, resumo, imagem_destaque, categoria, data_publicacao, created_at')
        .eq('publicado', true)
        .order('data_publicacao', { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });

  const categories = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => {
      if (p.categoria) set.add(p.categoria);
    });
    return Array.from(set).sort();
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (selectedCategory === 'all') return posts;
    return posts.filter((p) => p.categoria === selectedCategory);
  }, [posts, selectedCategory]);

  const pageTitle = `${author.name} — Autor e Especialista em Pesca em Três Marias/MG | Rancho Prado`;
  const metaDescription = `Conheça ${author.name}, autor e editor dos artigos do Rancho Prado. Especialista em pesca esportiva no Rio São Francisco, Represa de Três Marias, Rio Paracatu, ranchos e roteiros em MG.`;

  const profileJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: author.profileCanonicalUrl,
    name: pageTitle,
    description: metaDescription,
    inLanguage: 'pt-BR',
    mainEntity: {
      '@type': 'Person',
      name: author.name,
      alternateName: ['PradoAqui', 'Wislley Prado', 'Rancho Prado'],
      jobTitle: author.role,
      description: author.shortBio,
      image: author.avatarUrl.startsWith('http')
        ? author.avatarUrl
        : `https://ranchoprado.com.br${author.avatarUrl}`,
      url: author.profileCanonicalUrl,
      sameAs: author.sameAs,
      homeLocation: {
        '@type': 'Place',
        name: 'Três Marias, Minas Gerais, Brasil',
      },
      knowsAbout: [
        'Pesca Esportiva no Rio São Francisco',
        'Represa de Três Marias',
        'Pesca de Dourado',
        'Pesca de Tucunaré',
        'Pesca no Rio Paracatu',
        'Ranchos para Aluguel em Três Marias',
        'Ecoturismo em Minas Gerais',
      ],
      worksFor: {
        '@type': 'Organization',
        name: 'Rancho Prado',
        url: 'https://ranchoprado.com.br',
      },
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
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
        name: 'Blog',
        item: 'https://ranchoprado.com.br/blog',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: author.name,
        item: author.profileCanonicalUrl,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={metaDescription} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:type" content="profile" />
        <meta property="og:url" content={author.profileCanonicalUrl} />
        <meta
          property="og:image"
          content={
            author.avatarUrl.startsWith('http')
              ? author.avatarUrl
              : 'https://ranchoprado.com.br/og-image.png'
          }
        />
        <link rel="canonical" href={author.profileCanonicalUrl} />
        <script type="application/ld+json">{JSON.stringify(profileJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
      </Helmet>

      <Header />

      <main className="flex-1">
        {/* Hero Institucional do Autor */}
        <section className="relative bg-gradient-to-br from-[#0B2D48] via-[#103D60] to-[#0E4D64] text-white py-14 md:py-20 overflow-hidden">
          <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_top_right,_white,_transparent_55%)]" />
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="text-sky-100 hover:text-white hover:bg-white/10 -ml-2"
              >
                <Link to="/blog">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar ao Blog
                </Link>
              </Button>
            </div>

            <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
              <div className="relative flex-shrink-0">
                <Avatar className="h-32 w-32 md:h-40 md:w-40 border-4 border-white/80 shadow-2xl bg-white">
                  <AvatarImage
                    src={author.avatarUrl}
                    alt={author.name}
                    className="object-cover"
                  />
                  <AvatarFallback className="text-3xl font-bold text-[#0B2D48]">
                    {author.initials}
                  </AvatarFallback>
                </Avatar>
                <div
                  className="absolute bottom-1 right-1 bg-emerald-500 text-white rounded-full p-1.5 shadow-lg ring-4 ring-[#0B2D48]"
                  title="Autor e Editor Verificado"
                >
                  <BadgeCheck className="w-5 h-5" />
                </div>
              </div>

              <div className="flex-1 text-center md:text-left space-y-4">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <Badge className="bg-white/15 hover:bg-white/20 text-white border-white/25">
                    Autor &amp; Editor Verificado
                  </Badge>
                  <Badge className="bg-emerald-500/20 text-emerald-100 border-emerald-400/30">
                    <BookOpen className="w-3.5 h-3.5 mr-1.5" />
                    {posts.length} artigos publicados
                  </Badge>
                </div>

                <div>
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight">
                    {author.name}
                  </h1>
                  <p className="text-sky-100 text-base sm:text-lg font-medium mt-1">
                    {author.role}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-sm text-sky-100/90">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-amber-300" />
                    Três Marias/MG • Rio São Francisco &amp; Rio Paracatu
                  </span>
                </div>

                <p className="text-white/90 text-base leading-relaxed max-w-3xl">
                  {author.shortBio}
                </p>

                {/* Links oficiais (sinais de autoridade E-E-A-T / sameAs) */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-2">
                  <Button
                    size="sm"
                    asChild
                    className="bg-white text-[#0B2D48] hover:bg-sky-50 font-semibold"
                  >
                    <a href={author.externalSiteUrl} target="_blank" rel="noopener">
                      <ExternalLink className="w-4 h-4 mr-1.5" />
                      Portal PradoAqui.com.br
                    </a>
                  </Button>
                  {author.youtubeUrl && (
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="bg-white/10 text-white border-white/25 hover:bg-white/20 hover:text-white"
                    >
                      <a href={author.youtubeUrl} target="_blank" rel="noopener noreferrer">
                        <Youtube className="w-4 h-4 mr-1.5" />
                        YouTube
                      </a>
                    </Button>
                  )}
                  {author.instagramUrl && (
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="bg-white/10 text-white border-white/25 hover:bg-white/20 hover:text-white"
                    >
                      <a href={author.instagramUrl} target="_blank" rel="noopener noreferrer">
                        <Instagram className="w-4 h-4 mr-1.5" />
                        Instagram
                      </a>
                    </Button>
                  )}
                  {author.facebookUrl && (
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="bg-white/10 text-white border-white/25 hover:bg-white/20 hover:text-white"
                    >
                      <a href={author.facebookUrl} target="_blank" rel="noopener noreferrer">
                        <Facebook className="w-4 h-4 mr-1.5" />
                        Facebook
                      </a>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    asChild
                    className="bg-emerald-600 hover:bg-emerald-700 text-white border-0"
                  >
                    <a
                      href={`${author.whatsappUrl}?text=${encodeURIComponent(
                        'Olá! Vim pela página do autor Prado Aqui no Rancho Prado e gostaria de mais informações.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="w-4 h-4 mr-1.5" />
                      Falar no WhatsApp
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* História, Vivência Local e Política Editorial (E-E-A-T) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 border shadow-sm">
              <CardContent className="p-6 md:p-8 space-y-4">
                <h2 className="text-2xl font-bold text-foreground">
                  Sobre {author.name} e a curadoria editorial
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  O projeto <strong>{author.name}</strong>, conduzido por <strong>Wislley Prado</strong> em{' '}
                  <strong>Três Marias/MG</strong>, nasceu da vivência diária às margens do{' '}
                  <strong>Rio São Francisco</strong> (&ldquo;Velho Chico&rdquo;) e da{' '}
                  <strong>Represa de Três Marias</strong>. Muito além de publicar artigos, nossa equipe
                  acompanha pescadores, piloteiros locais, proprietários de ranchos e turistas o ano inteiro.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Todo guia publicado no blog do <strong>Rancho Prado</strong> passa por curadoria prática:
                  conferimos condições reais de acesso às cachoeiras e pontos de pesca, regras vigentes do
                  IEF-MG e do Gov.br (como Piracema e Carteira de Pesca), dados atualizados da represa e
                  recomendações honestas de equipamentos e hospedagem.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/ranchos">
                      <Home className="w-4 h-4 mr-1.5" />
                      Ver Ranchos em Três Marias
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/pacotes">
                      <Package className="w-4 h-4 mr-1.5" />
                      Ver Pacotes de Pesca
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/nivel-da-represa">
                      <Droplets className="w-4 h-4 mr-1.5" />
                      Nível da Represa Hoje
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border shadow-sm bg-muted/20">
              <CardContent className="p-6 md:p-8 space-y-4">
                <h3 className="text-lg font-bold text-foreground">Compromisso Editorial</h3>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2.5">
                    <BadgeCheck className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <span>Conteúdo original escrito com experiência prática em Três Marias/MG.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <BadgeCheck className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <span>Fotos reais da região, vídeos gravados no rio e guias revisados periodicamente.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <BadgeCheck className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <span>Incentivo à pesca esportiva consciente (pesque e solte) e preservação ambiental.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <BadgeCheck className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <span>
                      Integração oficial entre{' '}
                      <a
                        href={author.externalSiteUrl}
                        target="_blank"
                        rel="noopener"
                        className="text-primary font-medium underline underline-offset-2"
                      >
                        PradoAqui.com.br
                      </a>{' '}
                      e RanchoPrado.com.br.
                    </span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Pilares de Especialidade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {EXPERTISE_AREAS.map((area) => (
              <Card key={area.title} className="border shadow-xs">
                <CardContent className="p-5 space-y-2.5">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <area.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-foreground">{area.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {area.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Lista Completa de Artigos do Autor (Hub de Linkagem Interna para SEO) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b pb-4">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                Artigos publicados por {author.name}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {filteredPosts.length} guia(s) e reportagens disponíveis para leitura
              </p>
            </div>

            {categories.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant={selectedCategory === 'all' ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory('all')}
                >
                  Todos ({posts.length})
                </Button>
                {categories.map((cat) => (
                  <Button
                    key={cat}
                    size="sm"
                    variant={selectedCategory === cat ? 'default' : 'outline'}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPosts.map((post) => (
                <Link key={post.id} to={getBlogPostPath(post.slug)}>
                  <BlogCard
                    post={{
                      id: post.id,
                      title: post.titulo,
                      excerpt: post.resumo || '',
                      author: author.name,
                      authorAvatar: author.avatarUrl,
                      date: new Date(post.data_publicacao || post.created_at).toLocaleDateString(
                        'pt-BR',
                        { day: 'numeric', month: 'short', year: 'numeric' }
                      ),
                      image: post.imagem_destaque || '/placeholder.svg',
                      category: post.categoria || 'Geral',
                    }}
                  />
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <AnunciosSection posicao="final_blog" />
      <Footer />
    </div>
  );
};

export default AutorPradoAqui;
