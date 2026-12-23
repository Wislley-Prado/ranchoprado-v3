import React from 'react';
import { Link } from 'react-router-dom';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, CarouselApi } from '@/components/ui/carousel';
import BlogCard from './BlogCard';
import { BookOpen, TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBlogPosts, useSiteSettings } from '@/hooks/useOptimizedData';
import { SectionBannerDivider } from './SectionBannerDivider';
import { getBlogPostPath } from '@/lib/blogUrls';

const BlogSection = () => {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const [count, setCount] = React.useState(0);

  const { data: settings } = useSiteSettings();
  // Fetch recent published posts with cache
  const { data: recentPosts, isLoading } = useBlogPosts(6);

  React.useEffect(() => {
    if (!api) {
      return;
    }

    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap() + 1);

    api.on("select", () => {
      setCurrent(api.selectedScrollSnap() + 1);
    });
  }, [api]);

  const scrollTo = (index: number) => {
    api?.scrollTo(index);
  };

  if (isLoading || !recentPosts || recentPosts.length === 0) {
    return null;
  }

  return (
    <section id="blog" className="pb-16 bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Banner full-width separando a seção (editável no Admin) */}
      <SectionBannerDivider
        title="Blog Rancho Prado"
        subtitle="Fique por dentro das últimas novidades, dicas de pesca e informações sobre o Rio São Francisco."
        imageUrl={settings?.banner_blog_url}
        fadeFromClass="from-slate-50 via-slate-50/75"
      >
        <div className="flex items-center justify-center space-x-1 mt-4 text-sm text-sand-beige">
          <TrendingUp className="h-4 w-4" />
          <span className="font-medium">Posts mais recentes</span>
        </div>
        <div className="md:hidden mt-3 text-xs text-white/80 flex items-center justify-center space-x-2">
          <ChevronLeft className="h-3 w-3 animate-pulse" />
          <span>Deslize para ver mais posts</span>
          <ChevronRight className="h-3 w-3 animate-pulse" />
        </div>
      </SectionBannerDivider>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Carousel de Posts */}
        <div className="relative">
          <Carousel
            setApi={setApi}
            opts={{
              align: "start",
              loop: true,
            }}
            className="w-full"
          >
            <CarouselContent className="-ml-2 md:-ml-4">
              {recentPosts.map((post) => (
                <CarouselItem key={post.id} className="pl-2 md:pl-4 basis-4/5 sm:basis-3/5 md:basis-1/2 lg:basis-1/3">
                  <Link to={getBlogPostPath(post.slug)}>
                    <BlogCard 
                      post={{
                        id: post.id,
                        title: post.titulo,
                        excerpt: post.resumo || '',
                        author: settings?.autor_nome?.trim() || 'Rancho Prado',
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
                </CarouselItem>
              ))}
            </CarouselContent>
            
            {/* Desktop Navigation */}
            <CarouselPrevious className="hidden md:flex -left-12" />
            <CarouselNext className="hidden md:flex -right-12" />
            
            {/* Mobile Navigation Buttons */}
            <CarouselPrevious className="md:hidden left-2 h-8 w-8 bg-white/80 hover:bg-white border shadow-lg" />
            <CarouselNext className="md:hidden right-2 h-8 w-8 bg-white/80 hover:bg-white border shadow-lg" />
          </Carousel>

          {/* Dots Indicators */}
          <div className="flex justify-center mt-6 space-x-2">
            {Array.from({ length: count }).map((_, index) => (
              <button
                key={index}
                onClick={() => scrollTo(index)}
                className={`w-2 h-2 rounded-full transition-all duration-200 ${
                  index === current - 1 
                    ? 'bg-rio-blue w-6' 
                    : 'bg-gray-300 hover:bg-gray-400'
                }`}
                aria-label={`Ir para post ${index + 1}`}
              />
            ))}
          </div>
        </div>

        {/* CTA para ver todos os posts */}
        <div className="text-center mt-12">
          <Button asChild size="lg" className="shadow-md hover:shadow-lg">
            <Link to="/blog">
              <BookOpen className="h-5 w-5 mr-2" />
              Ver Todos os Posts
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default BlogSection;
