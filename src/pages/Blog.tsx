import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BlogCard from '@/components/BlogCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, ChevronLeft, ChevronRight, Home, Compass, Droplets, Package } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import WhatsAppButton from '@/components/WhatsAppButton';
import { AnunciosSection } from '@/components/AnunciosSection';

const POSTS_PER_PAGE = 9;
const BLOG_PAGE_URL = 'https://ranchoprado.com.br/blog';

const Blog = () => {
  const { data: settings } = useSiteSettings();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const { data: posts, isLoading } = useQuery({
    queryKey: ['blog-posts', searchTerm, categoryFilter],
    queryFn: async () => {
      let query = supabase
        .from('blog_posts')
        .select('*')
        .eq('publicado', true)
        .order('data_publicacao', { ascending: false });

      if (searchTerm) {
        query = query.or(`titulo.ilike.%${searchTerm}%,resumo.ilike.%${searchTerm}%`);
      }

      if (categoryFilter && categoryFilter !== 'all') {
        query = query.eq('categoria', categoryFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  // Get unique categories
  const categories = React.useMemo(() => {
    if (!posts) return [];
    const cats = new Set(posts.map(p => p.categoria).filter(Boolean));
    return Array.from(cats);
  }, [posts]);

  // Pagination
  const totalPages = Math.ceil((posts?.length || 0) / POSTS_PER_PAGE);
  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const endIndex = startIndex + POSTS_PER_PAGE;
  const currentPosts = posts?.slice(startIndex, endIndex) || [];

  // Reset to page 1 when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter]);

  const ogImage = settings?.banner_blog_url || settings?.og_image_url || '/og-image.png';

  const structuredData = React.useMemo(() => {
    const blogPostsLd = (posts || []).slice(0, 20).map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `https://ranchoprado.com.br/blog/${p.slug}`,
      name: p.titulo,
    }));

    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Blog',
          name: 'Blog Rancho Prado — Pesca no Rio São Francisco',
          description:
            'Dicas, guias, notícias e informações sobre pesca esportiva, ranchos e turismo no Rio São Francisco em Três Marias/MG.',
          url: BLOG_PAGE_URL,
          inLanguage: 'pt-BR',
        },
        {
          '@type': 'ItemList',
          numberOfItems: blogPostsLd.length,
          itemListElement: blogPostsLd,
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
              name: 'Blog',
              item: BLOG_PAGE_URL,
            },
          ],
        },
      ],
    };
  }, [posts]);

  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>Blog Rancho Prado | Dicas de Pesca no Rio São Francisco e Três Marias</title>
        <meta name="description" content="Dicas, guias, novidades e informações sobre pesca no Rio São Francisco em Três Marias/MG. Aprenda técnicas, iscas, melhores épocas e notícias da região." />
        <meta name="keywords" content="blog pesca Rio São Francisco, dicas de pesca Três Marias, pesca dourado surubim curimba, turismo Três Marias MG, Rancho Prado" />
        <link rel="canonical" href={BLOG_PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Blog Rancho Prado | Dicas de Pesca no Rio São Francisco" />
        <meta property="og:description" content="Dicas, novidades e informações sobre pesca no Rio São Francisco em Três Marias/MG." />
        <meta property="og:image" content={ogImage} />
        <meta property="og:url" content={BLOG_PAGE_URL} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Blog Rancho Prado | Dicas de Pesca" />
        <meta name="twitter:image" content={ogImage} />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>
      
      <Header />
      
      <main className="flex-1 bg-gradient-to-br from-background to-muted/20">
        {/* Hero Section */}
        <section className="bg-gradient-to-r from-rio-blue to-water-green py-12 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-white/80 mb-4">
              <Link to="/" className="hover:text-white flex items-center gap-1">
                <Home className="h-3.5 w-3.5" />
                Início
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-white font-medium">Blog</span>
            </nav>
            <h1 className="text-3xl md:text-5xl font-bold mb-3 drop-shadow-sm">Blog Rancho Prado</h1>
            <p className="text-base md:text-xl text-white/95 max-w-2xl">
              Dicas, novidades e informações sobre pesca no Rio São Francisco
            </p>
          </div>
        </section>

        {/* Banner do Blog limpo (sem texto sobreposto nem cortes) */}
        {settings?.banner_blog_url && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
            <div className="rounded-2xl overflow-hidden shadow-xl border border-border bg-card">
              <img
                src={settings.banner_blog_url}
                alt="Banner Blog Rancho Prado"
                className="w-full h-auto block"
              />
            </div>
          </section>
        )}

        {/* Filters Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Buscar posts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas Categorias</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </section>

        {/* Posts Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="h-48 w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))}
            </div>
          ) : currentPosts.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-lg text-muted-foreground">
                Nenhum post encontrado com os filtros selecionados.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {currentPosts.map((post) => (
                  <Link key={post.id} to={`/blog/${post.slug}`}>
                    <BlogCard
                      post={{
                        id: post.id,
                        title: post.titulo,
                        excerpt: post.resumo || '',
                        author: 'Rancho Prado',
                        date: new Date(post.data_publicacao || post.created_at).toLocaleDateString('pt-BR', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        }),
                        image: post.imagem_destaque || '/placeholder.svg',
                        category: post.categoria || 'Geral'
                      }}
                    />
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-12">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  
                  <div className="flex items-center gap-1">
                    {[...Array(totalPages)].map((_, i) => (
                      <Button
                        key={i}
                        variant={currentPage === i + 1 ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(i + 1)}
                        className="min-w-[40px]"
                      >
                        {i + 1}
                      </Button>
                    ))}
                  </div>

                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
        {/* Links internos SEO */}
        <section className="bg-muted/30 border-t py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-xl font-bold text-foreground mb-5">
              Planeje sua pescaria em Três Marias
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <Link
                to="/ranchos"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Compass className="h-6 w-6 text-rio-blue shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Ranchos para Aluguel</div>
                  <div className="text-xs text-muted-foreground">Hospedagem completa à beira do rio</div>
                </div>
              </Link>

              <Link
                to="/nivel-da-represa"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Droplets className="h-6 w-6 text-water-green shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Nível da Represa Hoje</div>
                  <div className="text-xs text-muted-foreground">Volume útil, vazão e previsão do tempo</div>
                </div>
              </Link>

              <Link
                to="/pacotes"
                className="flex items-center gap-3 p-4 rounded-xl bg-card border hover:border-rio-blue transition-colors"
              >
                <Package className="h-6 w-6 text-sunset-orange shrink-0" />
                <div>
                  <div className="font-semibold text-foreground">Pacotes de Pesca</div>
                  <div className="text-xs text-muted-foreground">Roteiros com barco, guia e estrutura</div>
                </div>
              </Link>
            </div>
          </div>
        </section>
        {/* Propaganda / Patrocinado no final da página */}
        <AnunciosSection posicao="final_blog" />
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default Blog;
