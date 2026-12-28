import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, RefreshCw } from 'lucide-react';
import { RanchoStats, type QuickStatFilter } from '@/components/admin/rancho/RanchoStats';
import { RanchoTable, type RanchoAdminItem } from '@/components/admin/rancho/RanchoTable';
import { RanchoFilters, type RanchoSortOption } from '@/components/admin/rancho/RanchoFilters';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';

const AdminRanchos = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDisponivel, setFilterDisponivel] = useState<boolean | null>(null);
  const [filterDestaque, setFilterDestaque] = useState<boolean | null>(null);
  const [sortBy, setSortBy] = useState<RanchoSortOption>('destaque');

  const { data: ranchos = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin-ranchos'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ranchos')
        .select(`
          *,
          rancho_imagens!rancho_imagens_rancho_id_fkey(*)
        `)
        .order('destaque', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as RanchoAdminItem[];
    },
  });

  const activeStatFilter: QuickStatFilter | undefined = useMemo(() => {
    if (filterDisponivel === null && filterDestaque === null) return 'all';
    if (filterDisponivel === true && filterDestaque === null) return 'active';
    if (filterDisponivel === false && filterDestaque === null) return 'paused';
    if (filterDisponivel === null && filterDestaque === true) return 'featured';
    return undefined;
  }, [filterDisponivel, filterDestaque]);

  const handleSelectStatFilter = (filter: QuickStatFilter) => {
    if (filter === 'all') {
      setFilterDisponivel(null);
      setFilterDestaque(null);
    } else if (filter === 'active') {
      setFilterDisponivel(true);
      setFilterDestaque(null);
    } else if (filter === 'paused') {
      setFilterDisponivel(false);
      setFilterDestaque(null);
    } else if (filter === 'featured') {
      setFilterDisponivel(null);
      setFilterDestaque(true);
    }
  };

  const filteredRanchos = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    const list = ranchos.filter((r) => {
      const matchesSearch =
        !query ||
        r.nome.toLowerCase().includes(query) ||
        r.localizacao.toLowerCase().includes(query) ||
        (r.slug || '').toLowerCase().includes(query);

      const matchesDisponivel =
        filterDisponivel === null || r.disponivel === filterDisponivel;

      const matchesDestaque =
        filterDestaque === null || r.destaque === filterDestaque;

      return matchesSearch && matchesDisponivel && matchesDestaque;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'destaque') {
        if (a.destaque !== b.destaque) return a.destaque ? -1 : 1;
        if (a.disponivel !== b.disponivel) return a.disponivel ? -1 : 1;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
      if (sortBy === 'recentes') {
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
      if (sortBy === 'preco-asc') return Number(a.preco) - Number(b.preco);
      if (sortBy === 'preco-desc') return Number(b.preco) - Number(a.preco);
      if (sortBy === 'rating') return Number(b.rating) - Number(a.rating);
      if (sortBy === 'nome') return a.nome.localeCompare(b.nome, 'pt-BR');
      return 0;
    });
  }, [ranchos, searchTerm, filterDisponivel, filterDestaque, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Ranchos</h1>
          <p className="text-muted-foreground mt-1">
            Pause, destaque, filtre e gerencie todos os ranchos com 1 clique
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          <Button asChild>
            <Link to="/admin/ranchos/novo">
              <Plus className="w-4 h-4 mr-2" />
              Novo Rancho
            </Link>
          </Button>
        </div>
      </div>

      <RanchoStats
        ranchos={ranchos}
        isLoading={isLoading}
        activeFilter={activeStatFilter}
        onSelectFilter={handleSelectStatFilter}
      />

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle>Lista de Ranchos</CardTitle>
              <CardDescription>
                Exibindo {filteredRanchos.length} de {ranchos.length}{' '}
                {ranchos.length === 1 ? 'rancho' : 'ranchos'} — clique em{' '}
                <strong>Pausar</strong> para ocultar temporariamente ou{' '}
                <strong>Destacar</strong> para fixar no topo do site
              </CardDescription>
            </div>
          </div>

          <RanchoFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            filterDisponivel={filterDisponivel}
            onFilterDisponivelChange={setFilterDisponivel}
            filterDestaque={filterDestaque}
            onFilterDestaqueChange={setFilterDestaque}
            sortBy={sortBy}
            onSortByChange={setSortBy}
          />
        </CardHeader>
        <CardContent>
          <RanchoTable
            ranchos={filteredRanchos}
            isLoading={isLoading}
            onUpdate={refetch}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminRanchos;
