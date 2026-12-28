import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X } from "lucide-react";
import type { DestinationItem } from "./FAQDuplicateDialog";

interface FAQFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  destinationFilter: string;
  onDestinationChange: (value: string) => void;
  ranchos: DestinationItem[];
  pacotes: DestinationItem[];
}

export const FAQFilters = ({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  destinationFilter,
  onDestinationChange,
  ranchos,
  pacotes,
}: FAQFiltersProps) => {
  const hasFilters =
    Boolean(searchTerm.trim()) ||
    statusFilter !== "todos" ||
    destinationFilter !== "todos";

  const clearFilters = () => {
    onSearchChange("");
    onStatusChange("todos");
    onDestinationChange("todos");
  };

  return (
    <div className="flex flex-col lg:flex-row gap-3">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Buscar por pergunta, resposta, rancho ou pacote..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:flex lg:items-center">
        <Select value={destinationFilter} onValueChange={onDestinationChange}>
          <SelectTrigger className="w-full lg:w-[240px]">
            <SelectValue placeholder="Filtrar por destino" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Geral</SelectLabel>
              <SelectItem value="todos">Todos os destinos</SelectItem>
              <SelectItem value="global">🌍 Global (Home / Geral)</SelectItem>
              <SelectItem value="ranchos_all">🏡 Todos os Ranchos</SelectItem>
              <SelectItem value="pacotes_all">📦 Todos os Pacotes</SelectItem>
            </SelectGroup>

            {ranchos.length > 0 && (
              <SelectGroup>
                <SelectLabel>Ranchos / Pousadas</SelectLabel>
                {ranchos.map((r) => (
                  <SelectItem key={r.id} value={`rancho:${r.id}`}>
                    🏡 {r.nome}
                    {!r.active ? " (Pausado)" : ""}
                  </SelectItem>
                ))}
              </SelectGroup>
            )}

            {pacotes.length > 0 && (
              <SelectGroup>
                <SelectLabel>Pacotes</SelectLabel>
                {pacotes.map((p) => (
                  <SelectItem key={p.id} value={`pacote:${p.id}`}>
                    📦 {p.nome}
                    {!p.active ? " (Inativo)" : ""}
                  </SelectItem>
                ))}
              </SelectGroup>
            )}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={onStatusChange}>
          <SelectTrigger className="w-full lg:w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            <SelectItem value="ativo">Ativos</SelectItem>
            <SelectItem value="inativo">Inativos</SelectItem>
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
            <X className="h-4 w-4" />
            <span className="lg:hidden">Limpar</span>
          </Button>
        )}
      </div>
    </div>
  );
};
