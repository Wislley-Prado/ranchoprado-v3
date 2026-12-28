import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X, ArrowUpDown } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type RanchoSortOption =
  | 'destaque'
  | 'recentes'
  | 'preco-asc'
  | 'preco-desc'
  | 'rating'
  | 'nome';

interface RanchoFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  filterDisponivel: boolean | null;
  onFilterDisponivelChange: (value: boolean | null) => void;
  filterDestaque: boolean | null;
  onFilterDestaqueChange: (value: boolean | null) => void;
  sortBy: RanchoSortOption;
  onSortByChange: (value: RanchoSortOption) => void;
}

export const RanchoFilters = ({
  searchTerm,
  onSearchChange,
  filterDisponivel,
  onFilterDisponivelChange,
  filterDestaque,
  onFilterDestaqueChange,
  sortBy,
  onSortByChange,
}: RanchoFiltersProps) => {
  const hasFilters =
    Boolean(searchTerm.trim()) ||
    filterDisponivel !== null ||
    filterDestaque !== null ||
    sortBy !== 'destaque';

  const clearFilters = () => {
    onSearchChange('');
    onFilterDisponivelChange(null);
    onFilterDestaqueChange(null);
    onSortByChange('destaque');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-3">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar rancho por nome, localização ou slug..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:flex lg:items-center">
        <Select
          value={filterDisponivel === null ? 'all' : filterDisponivel.toString()}
          onValueChange={(value) =>
            onFilterDisponivelChange(value === 'all' ? null : value === 'true')
          }
        >
          <SelectTrigger className="w-full lg:w-[165px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="true">Ativos no site</SelectItem>
            <SelectItem value="false">Pausados</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filterDestaque === null ? 'all' : filterDestaque.toString()}
          onValueChange={(value) =>
            onFilterDestaqueChange(value === 'all' ? null : value === 'true')
          }
        >
          <SelectTrigger className="w-full lg:w-[165px]">
            <SelectValue placeholder="Destaque" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os destaques</SelectItem>
            <SelectItem value="true">Em destaque</SelectItem>
            <SelectItem value="false">Sem destaque</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={(v) => onSortByChange(v as RanchoSortOption)}>
          <SelectTrigger className="w-full lg:w-[210px]">
            <ArrowUpDown className="w-3.5 h-3.5 mr-1.5 text-muted-foreground shrink-0" />
            <SelectValue placeholder="Ordenar por" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="destaque">Destaques primeiro</SelectItem>
            <SelectItem value="recentes">Mais recentes</SelectItem>
            <SelectItem value="preco-asc">Menor preço/dia</SelectItem>
            <SelectItem value="preco-desc">Maior preço/dia</SelectItem>
            <SelectItem value="rating">Melhor avaliação</SelectItem>
            <SelectItem value="nome">Nome (A–Z)</SelectItem>
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
            title="Limpar filtros"
          >
            <X className="w-4 h-4" />
            <span className="lg:hidden">Limpar</span>
          </Button>
        )}
      </div>
    </div>
  );
};
