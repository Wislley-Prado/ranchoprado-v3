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
import { Calendar, ArrowLeft, Tag } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { Skeleton } from '@/components/ui/skeleton';
import DOMPurify from 'dompurify';
import { SocialShareButtons } from '@/components/blog/SocialShareButtons';
import { AutoShareButtons } from '@/components/blog/AutoShareButtons';
import { PaidMediaBannerDisplay } from '@/components/blog/PaidMediaBannerDisplay';
import RelatedPosts from '@/components/blog/RelatedPosts';
import RecentPostsCarousel from '@/components/blog/RecentPostsCarousel';
import { AnunciosSection } from '@/components/AnunciosSection';
import { getBlogPostCanonicalUrl, normalizeBlogSlug } from '@/lib/blogUrls';

// Permitir iframes somente do YouTube (vídeos incorporados nos artigos)
DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe') {
    const src = (node as Element).getAttribute('src') || '';
    const isAllowedYoutube =
      src.startsWith('https://www.youtube.com/embed/') ||
      src.startsWith('https://www.youtube-nocookie.com/embed/');
    if (!isAllowedYoutube) {
      node.parentNode?.removeChild(node);
    }
  }
});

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

  // Sanitize HTML content (permitindo vídeos do YouTube via iframe seguro)
  const sanitizedContent = React.useMemo(() => {
    if (!post?.conteudo) return '';
    return DOMPurify.sanitize(post.conteudo, {
      ADD_TAGS: ['iframe'],
      ADD_ATTR: [
        'allow',
        'allowfullscreen',
        'frameborder',
        'loading',
        'referrerpolicy',
        'title',
        'target',
        'rel',
      ],
    });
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
  const customAuthorName = siteSettings?.autor_nome?.trim();
  const authorName = customAuthorName || 'Rancho Prado';
  const authorInitials = authorName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'RP';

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
      '@type': customAuthorName ? 'Person' : 'Organization',
      name: authorName,
      url: 'https://ranchoprado.com.br',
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

  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>{post.titulo} | Blog Rancho Prado</title>
        <meta name="description" content={post.resumo || post.titulo} />
        <meta property="og:title" content={post.titulo} />
        <meta property="og:description" content={post.resumo || post.titulo} />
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
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8 border border-border/60 bg-white">
                <AvatarImage
                  src={siteSettings?.autor_avatar_url || siteSettings?.logo_url || '/logo-rancho-prado.png'}
                  alt={authorName}
                  className="object-cover"
                />
                <AvatarFallback className="text-xs">{authorInitials}</AvatarFallback>
              </Avatar>
              <span className="font-medium text-foreground">{authorName}</span>
            </div>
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
