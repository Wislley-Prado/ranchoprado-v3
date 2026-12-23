import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Star, Quote } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface PackageTestimonialsProps {
  pacoteId?: string;
  tipoPacote?: 'pescaria' | 'completo' | 'personalizado';
  maxItems?: number;
}

export const PackageTestimonials = ({
  pacoteId,
  tipoPacote,
  maxItems = 4,
}: PackageTestimonialsProps) => {
  const { data: depoimentos, isLoading } = useQuery({
    queryKey: ['depoimentos-pacote', pacoteId, tipoPacote],
    queryFn: async () => {
      let query = supabase
        .from('depoimentos')
        .select('*')
        .eq('ativo', true)
        .order('ordem', { ascending: true })
        .order('created_at', { ascending: false });

      if (pacoteId) {
        query = query.or(`pacote_id.eq.${pacoteId},pacote_id.is.null`);
      } else if (tipoPacote) {
        query = query.or(`tipo_pacote.eq.${tipoPacote},tipo_pacote.is.null`);
      } else {
        query = query.is('pacote_id', null).is('tipo_pacote', null);
      }

      const { data, error } = await query.limit(maxItems);
      if (error) throw error;
      return data || [];
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-48 rounded-xl" />
        ))}
      </div>
    );
  }

  if (!depoimentos || depoimentos.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {depoimentos.map((depoimento) => (
        <Card
          key={depoimento.id}
          className="relative overflow-hidden border border-border/60 bg-muted/20 hover:shadow-md transition-shadow h-full"
        >
          <CardContent className="p-5 flex flex-col justify-between h-full gap-4">
            <div>
              <Quote className="absolute top-4 right-4 w-8 h-8 text-primary/10" />

              <div className="flex gap-0.5 mb-3">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < depoimento.rating
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'text-muted-foreground/30'
                    }`}
                  />
                ))}
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-4">
                &ldquo;{depoimento.depoimento}&rdquo;
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-border/40">
              {depoimento.foto_url ? (
                <img
                  src={depoimento.foto_url}
                  alt={depoimento.nome}
                  className="w-10 h-10 rounded-full object-cover border border-border"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-bold text-sm">
                    {depoimento.nome.charAt(0)}
                  </span>
                </div>
              )}
              <div>
                <p className="font-semibold text-sm text-foreground">{depoimento.nome}</p>
                {depoimento.cargo && (
                  <p className="text-xs text-muted-foreground">{depoimento.cargo}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
