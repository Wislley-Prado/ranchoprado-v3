import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '@/integrations/supabase/client';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Calendar, ArrowLeft, Tag, BadgeCheck, ExternalLink, BookOpen } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { resolveAuthorProfile } from '@/lib/authorProfile';
import { Skeleton } from '@/components/ui/skeleton';
import { sanitizeBlogHtml, formatSeoTitle, formatSeoDescription } from '@/lib/htmlUtils';
import { SocialShareButtons } from '@/components/blog/SocialShareButtons';
import { AutoShareButtons } from '@/components/blog/AutoShareButtons';
import { PaidMediaBannerDisplay } from '@/components/blog/PaidMediaBannerDisplay';
import RelatedPosts from '@/components/blog/RelatedPosts';
import RecentPostsCarousel from '@/components/blog/RecentPostsCarousel';
import { AnunciosSection } from '@/components/AnunciosSection';
import { getBlogPostCanonicalUrl, normalizeBlogSlug } from '@/lib/blogUrls';

const BlogPost = () => {
  const { slug: rawSlug } = useParams<{ slug: string }>();
  const resolvedSlug = React.useMemo(
    () => (rawSlug ? normalizeBlogSlug(rawSlug) : undefined),
    [rawSlug]
  );
  const { data: siteSettings } = useSiteSettings();

  const { data: post, isLoading } = useQuery({
    queryKey: ['blog-post', resolvedSlug],
    queryFn: async () => {
      if (!resolvedSlug) return null;
      // Busca primeiro pelo slug normalizado; se não achar, tenta o slug bruto
      const candidates = rawSlug && rawSlug !== resolvedSlug
        ? [resolvedSlug, rawSlug]
        : [resolvedSlug];

      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .in('slug', candidates)
        .eq('publicado', true)
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!resolvedSlug,
  });

  // View count removed - using Google Analytics for accurate tracking

  // Sanitize HTML content e normaliza embeds do YouTube (horizontais 16:9 e Shorts 9:16)
  const sanitizedContent = React.useMemo(() => {
    return sanitizeBlogHtml(post?.conteudo);
  }, [post?.conteudo]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 bg-background">
          <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <Skeleton className="h-12 w-3/4 mb-4" />
            <Skeleton className="h-6 w-1/2 mb-8" />
            <Skeleton className="h-96 w-full mb-8 rounded-lg" />
            <div className="space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </article>
        </main>
        <Footer />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center bg-background">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">Post não encontrado</h1>
            <p className="text-muted-foreground mb-8">O post que você está procurando não existe.</p>
            <Button asChild>
              <Link to="/blog">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar ao Blog
              </Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Always use exact canonical production URL (preserves Google SEO ranking)
  const pageUrl = getBlogPostCanonicalUrl(post.slug);
  const ogImage = post.imagem_destaque || 'https://ranchoprado.com.br/og-image.png';
  const author = resolveAuthorProfile(siteSettings);
  const authorImageAbsolute = author.avatarUrl.startsWith('http')
    ? author.avatarUrl
    : `https://ranchoprado.com.br${author.avatarUrl}`;

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.titulo,
    description: post.resumo || post.titulo,
    image: ogImage,
    url: pageUrl,
    datePublished: post.data_publicacao || post.created_at,
    dateModified: post.updated_at || post.data_publicacao || post.created_at,
    author: {
      '@type': 'Person',
      name: author.name,
      url: author.profileCanonicalUrl,
      image: authorImageAbsolute,
      sameAs: author.sameAs,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Rancho Prado',
      logo: {
        '@type': 'ImageObject',
        url: 'https://ranchoprado.com.br/logo-rancho-prado.png',
      },
    },
    inLanguage: 'pt-BR',
  };

  const seoTitle = formatSeoTitle(post.titulo, 'Rancho Prado', 65);
  const seoDescription = formatSeoDescription(post.resumo, `${post.titulo} — Guia completo no Blog Rancho Prado em Três Marias/MG.`, 155);

  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDescription} />
        <meta property="og:title" content={post.titulo} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:url" content={pageUrl} />
        <meta property="og:type" content="article" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={post.titulo} />
        <meta name="twitter:description" content={post.resumo || post.titulo} />
        <meta name="twitter:image" content={ogImage} />
        <link rel="canonical" href={pageUrl} />
        <script type="application/ld+json">{JSON.stringify(articleJsonLd)}</script>
      </Helmet>
      
      <Header />
      
      <main className="flex-1 bg-background">
        {/* Back Button */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          <Button variant="ghost" asChild>
            <Link to="/blog">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar ao Blog
            </Link>
          </Button>
        </div>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Category Badge */}
          {post.categoria && (
            <Badge className="mb-4">{post.categoria}</Badge>
          )}

          {/* Title */}
          <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
            {post.titulo}
          </h1>

          {/* Meta Information */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-8">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <time>
                {new Date(post.data_publicacao || post.created_at).toLocaleDateString('pt-BR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </time>
            </div>
            <Link
              to={author.profilePath}
              rel="author"
              className="flex items-center gap-2 group hover:text-primary transition-colors"
              title={`Ver página do autor ${author.name}`}
            >
              <Avatar className="h-8 w-8 border border-border/60 bg-white group-hover:ring-2 group-hover:ring-primary/40 transition-all">
                <AvatarImage
                  src={author.avatarUrl}
                  alt={author.name}
                  className="object-cover"
                />
                <AvatarFallback className="text-xs">{author.initials}</AvatarFallback>
              </Avatar>
              <span className="font-medium text-foreground group-hover:text-primary group-hover:underline underline-offset-4 flex items-center gap-1">
                {author.name}
                <BadgeCheck className="w-4 h-4 text-emerald-600" />
              </span>
            </Link>
          </div>

          {/* Featured Image */}
          {post.imagem_destaque && (
            <div className="aspect-video mb-8 rounded-lg overflow-hidden">
              <img
                src={post.imagem_destaque}
                alt={post.titulo}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Excerpt */}
          {post.resumo && (
            <div className="bg-muted/50 border-l-4 border-primary p-6 rounded-r-lg mb-8">
              <p className="text-lg leading-relaxed">{post.resumo}</p>
            </div>
          )}

          <Separator className="my-8" />

          {/* Content */}
          <div 
            className="prose prose-lg max-w-none dark:prose-invert prose-headings:text-foreground prose-p:text-foreground prose-strong:text-foreground prose-li:text-foreground prose-a:text-primary hover:prose-a:text-primary/80"
            dangerouslySetInnerHTML={{ __html: sanitizedContent }}
          />

          {/* Caixa de Autor (E-E-A-T / SEO) */}
          <Card className="mt-10 border bg-muted/25">
            <CardContent className="p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <Link to={author.profilePath} rel="author" className="flex-shrink-0 group">
                <Avatar className="h-20 w-20 border-2 border-primary/25 bg-white shadow-sm group-hover:scale-105 transition-transform">
                  <AvatarImage src={author.avatarUrl} alt={author.name} className="object-cover" />
                  <AvatarFallback className="text-lg font-bold">{author.initials}</AvatarFallback>
                </Avatar>
              </Link>
              <div className="flex-1 text-center sm:text-left space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Escrito e revisado por
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                  <Link
                    to={author.profilePath}
                    rel="author"
                    className="text-xl font-bold text-foreground hover:text-primary transition-colors"
                  >
                    {author.name}
                  </Link>
                  <BadgeCheck className="w-5 h-5 text-emerald-600" />
                </div>
                <p className="text-xs font-medium text-muted-foreground">{author.role}</p>
                <p className="text-sm text-muted-foreground leading-relaxed">{author.shortBio}</p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-2">
                  <Button size="sm" variant="default" asChild>
                    <Link to={author.profilePath} rel="author">
                      <BookOpen className="w-3.5 h-3.5 mr-1.5" />
                      Ver página do autor e artigos
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <a href={author.externalSiteUrl} target="_blank" rel="noopener">
                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                      Portal PradoAqui.com.br
                    </a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Paid Media Banner */}
          <PaidMediaBannerDisplay 
            postId={post.id}
            banner_midia_paga={post.banner_midia_paga as any} 
          />

          {/* Auto Share Buttons - Always visible */}
          <AutoShareButtons 
            postId={post.id}
            titulo={post.titulo}
            url={pageUrl}
            resumo={post.resumo || undefined}
          />

          {/* Manual Social Media Links - Only if configured */}
          {post.redes_sociais && (
            <SocialShareButtons 
              postId={post.id}
              redes_sociais={post.redes_sociais as any} 
            />
          )}

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <>
              <Separator className="my-8" />
              <div className="flex flex-wrap items-center gap-2">
                <Tag className="h-4 w-4 text-muted-foreground" />
                {post.tags.map((tag: string) => (
                  <Badge key={tag} variant="secondary">
                    {tag}
                  </Badge>
                ))}
              </div>
            </>
          )}

        </article>

        {/* Related Posts Section */}
        <RelatedPosts 
          currentPostId={post.id}
          categoria={post.categoria}
          tags={post.tags}
        />
      </main>

      {/* Recent Posts Carousel */}
      <RecentPostsCarousel currentPostId={post.id} />

      {/* Propaganda / Patrocinado no final da página */}
      <AnunciosSection posicao="final_post_blog" />

      <Footer />
    </div>
  );
};

export default BlogPost;
