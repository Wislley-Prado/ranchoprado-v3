import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock, Users, Star, Sparkles, CheckCircle, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { supabase } from '@/integrations/supabase/client';
import { useSiteSettings } from '@/hooks/useOptimizedData';
import { AnunciosSection } from '@/components/AnunciosSection';
import { PageHeroBanner } from '@/components/PageHeroBanner';
import PackageFeatures from '@/components/PackageFeatures';
import { stripHtml, formatBRL } from '@/lib/htmlUtils';

interface Pacote {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  preco: number;
  duracao: string;
  pessoas: number;
  rating: number;
  tipo: string;
  ativo: boolean;
  popular: boolean;
  destaque: boolean;
  caracteristicas: string[];
  inclusos: string[];
  imagens: {
    url: string;
    principal: boolean;
  }[];
}

const PackagesIndexDynamic = () => {
  const { data: settings } = useSiteSettings();
  const [pacotes, setPacotes] = useState<Pacote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPacotes = async () => {
      try {
        const { data: pacotesData, error } = await supabase
          .from('pacotes')
          .select('*, pacote_imagens(url, principal)')
          .eq('ativo', true)
          .order('popular', { ascending: false })
          .order('preco', { ascending: true });

        if (error) throw error;

        const pacotesFormatados = pacotesData?.map(p => ({
          ...p,
          imagens: p.pacote_imagens || []
        })) || [];

        setPacotes(pacotesFormatados);
      } catch (error) {
        console.error('Erro ao buscar pacotes:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPacotes();
  }, []);

  const getMainImage = (pacote: Pacote) => {
    const mainImg = pacote.imagens.find(img => img.principal);
    return mainImg?.url || pacote.imagens[0]?.url || '/placeholder.svg';
  };

  const getHighlights = (pacote: Pacote) => {
    const combined = [...(pacote.inclusos || []), ...(pacote.caracteristicas || [])]
      .map((item) => item?.trim())
      .filter(Boolean);
    return Array.from(new Set(combined));
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <PageHeroBanner
        title="Pacotes de Pescaria"
        subtitle="Escolha o pacote perfeito para sua aventura no Rio São Francisco com barco, piloteiro e estrutura completa."
        breadcrumbLabel="Pacotes"
      />

      {/* Pacotes Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map(i => (
                <Card key={i}>
                  <Skeleton className="h-64 w-full rounded-t-lg" />
                  <CardContent className="p-6 space-y-4">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : pacotes.length === 0 ? (
            <div className="text-center py-16">
              <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-2xl font-semibold mb-2">Nenhum pacote disponível</h3>
              <p className="text-muted-foreground">
                Em breve teremos novos pacotes de pescaria disponíveis
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {pacotes.map((pacote) => {
                const highlights = getHighlights(pacote);
                const cleanDescription = stripHtml(pacote.descricao);

                return (
                  <Card key={pacote.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 group flex flex-col">
                    {/* Imagem */}
                    <Link to={`/pacote/${pacote.slug}`} className="relative aspect-[16/10] overflow-hidden bg-slate-900 block">
                      <img
                        src={getMainImage(pacote)}
                        alt={pacote.nome}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15" />

                      {/* Badges */}
                      <div className="absolute top-3 left-3 flex gap-2">
                        {pacote.popular && (
                          <Badge className="gap-1 bg-sunset-orange text-white border-0 shadow">
                            <Sparkles className="h-3 w-3" />
                            Popular
                          </Badge>
                        )}
                        {pacote.destaque && (
                          <Badge variant="secondary" className="shadow">Destaque</Badge>
                        )}
                      </div>

                      {/* Rating */}
                      <div className="absolute top-3 right-3 bg-black/65 backdrop-blur-sm text-white px-2.5 py-1 rounded-full flex items-center gap-1 text-sm">
                        <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                        <span className="font-semibold">{Number(pacote.rating).toFixed(1)}</span>
                      </div>
                    </Link>

                    <CardContent className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-4">
                        {/* Título e Tipo */}
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Package className="h-4 w-4 text-primary" />
                            <Badge variant="outline" className="capitalize">{pacote.tipo}</Badge>
                          </div>
                          <Link to={`/pacote/${pacote.slug}`}>
                            <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                              {pacote.nome}
                            </h3>
                          </Link>
                        </div>

                        {/* Descrição limpa (sem tags HTML) */}
                        {cleanDescription && (
                          <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                            {cleanDescription}
                          </p>
                        )}

                        {/* Info */}
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-primary/70" />
                            {pacote.duracao}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Users className="h-4 w-4 text-primary/70" />
                            {pacote.pessoas} pessoa{pacote.pessoas > 1 ? 's' : ''}
                          </div>
                        </div>

                        {/* Itens Inclusos / Características */}
                        {highlights.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            {highlights.slice(0, 3).map((item, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-sm">
                                <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                                <span className="text-muted-foreground line-clamp-1">{item}</span>
                              </div>
                            ))}
                            {highlights.length > 3 && (
                              <p className="text-xs text-primary font-medium pl-6">
                                + {highlights.length - 3} benefícios inclusos
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Preço e CTA */}
                      <div className="pt-4 border-t space-y-3">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">A partir de</p>
                          <p className="text-2xl font-extrabold text-foreground">
                            {formatBRL(pacote.preco)}
                          </p>
                          <p className="text-xs text-muted-foreground">por pessoa</p>
                        </div>

                        <Button asChild className="w-full" size="lg">
                          <Link to={`/pacote/${pacote.slug}`}>
                            Ver Detalhes
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Bloco configurável "Todos os pacotes incluem" */}
          <PackageFeatures location="pacotes" className="mt-14" />
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-muted/50">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Não encontrou o pacote ideal?</h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Criamos pacotes personalizados de acordo com suas necessidades e preferências
          </p>
          <Button size="lg" asChild>
            <Link to="/#contato">
              Solicitar Pacote Personalizado
            </Link>
          </Button>
        </div>
      </section>

      {/* Propaganda / Patrocinado no final da página */}
      <AnunciosSection posicao="final_pacotes" />

      <Footer />
    </div>
  );
};

export default PackagesIndexDynamic;
