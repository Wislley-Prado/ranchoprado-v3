import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, ExternalLink, Pause, Play, Star, Loader2 } from 'lucide-react';
import { RanchoForm } from '@/components/admin/rancho/RanchoForm';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { invalidateCacheByPrefix } from '@/lib/cacheService';

const RanchoEditar = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [quickBusy, setQuickBusy] = useState(false);

  const { data: rancho, isLoading, refetch } = useQuery({
    queryKey: ['rancho', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ranchos')
        .select(`
          *,
          rancho_imagens!rancho_imagens_rancho_id_fkey(*)
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const handleSuccess = () => {
    toast.success('Rancho atualizado com sucesso!');
    invalidateCacheByPrefix('ranchos');
    invalidateCacheByPrefix('rancho_');
    queryClient.invalidateQueries({ queryKey: ['rancho', id] });
    queryClient.invalidateQueries({ queryKey: ['ranchos'] });
    queryClient.invalidateQueries({ queryKey: ['admin-ranchos'] });
    navigate('/admin/ranchos');
  };

  const handleQuickPatch = async (
    patch: { disponivel?: boolean; destaque?: boolean },
    message: string
  ) => {
    if (!id) return;
    setQuickBusy(true);
    try {
      const { error } = await supabase.from('ranchos').update(patch).eq('id', id);
      if (error) throw error;
      invalidateCacheByPrefix('ranchos');
      invalidateCacheByPrefix('rancho_');
      queryClient.invalidateQueries({ queryKey: ['ranchos'] });
      queryClient.invalidateQueries({ queryKey: ['admin-ranchos'] });
      await refetch();
      toast.success(message);
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao atualizar rancho');
    } finally {
      setQuickBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!rancho) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Rancho não encontrado</p>
        <Button onClick={() => navigate('/admin/ranchos')} className="mt-4">
          Voltar para listagem
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin/ranchos')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-3xl font-bold text-foreground">Editar Rancho</h1>
              <Badge
                className={
                  rancho.disponivel
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }
              >
                {rancho.disponivel ? 'Ativo' : 'Pausado'}
              </Badge>
              {rancho.destaque && (
                <Badge className="bg-amber-500 text-white">Destaque</Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-1">
              {rancho.nome}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={rancho.disponivel ? 'outline' : 'default'}
            size="sm"
            disabled={quickBusy}
            onClick={() =>
              handleQuickPatch(
                { disponivel: !rancho.disponivel },
                rancho.disponivel ? 'Rancho pausado no site.' : 'Rancho reativado no site!'
              )
            }
          >
            {quickBusy ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : rancho.disponivel ? (
              <Pause className="w-4 h-4 mr-1.5 text-amber-600" />
            ) : (
              <Play className="w-4 h-4 mr-1.5" />
            )}
            {rancho.disponivel ? 'Pausar' : 'Reativar'}
          </Button>
          <Button
            type="button"
            variant={rancho.destaque ? 'default' : 'outline'}
            size="sm"
            disabled={quickBusy}
            className={rancho.destaque ? 'bg-amber-500 hover:bg-amber-600 text-white' : ''}
            onClick={() =>
              handleQuickPatch(
                { destaque: !rancho.destaque },
                rancho.destaque ? 'Destaque removido.' : 'Rancho marcado como Destaque!'
              )
            }
          >
            <Star
              className={`w-4 h-4 mr-1.5 ${
                rancho.destaque ? 'fill-white text-white' : 'text-amber-500'
              }`}
            />
            {rancho.destaque ? 'Destacado' : 'Destacar'}
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={`/rancho/${rancho.slug}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-4 h-4 mr-1.5" />
              Visualizar no site
            </a>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informações do Rancho</CardTitle>
          <CardDescription>
            Edite os campos desejados e salve as alterações
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RanchoForm rancho={rancho} onSuccess={handleSuccess} />
        </CardContent>
      </Card>
    </div>
  );
};

export default RanchoEditar;
