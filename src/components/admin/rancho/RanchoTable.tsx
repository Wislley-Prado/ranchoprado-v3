import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Edit,
  Trash2,
  Star,
  Users,
  BedDouble,
  Pause,
  Play,
  ExternalLink,
  Copy,
  Loader2,
  Image as ImageIcon,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { DeleteRanchoDialog } from './DeleteRanchoDialog';
import { supabase } from '@/integrations/supabase/client';
import { invalidateCacheByPrefix } from '@/lib/cacheService';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export interface RanchoAdminImage {
  id?: string;
  url: string;
  principal: boolean;
  alt_text?: string | null;
  ordem?: number;
}

export interface RanchoAdminItem {
  id: string;
  nome: string;
  slug: string;
  descricao?: string | null;
  localizacao: string;
  capacidade: number;
  quartos: number;
  banheiros?: number;
  area?: number | null;
  preco: number;
  rating: number;
  disponivel: boolean;
  destaque: boolean;
  comodidades?: string[] | null;
  telefone_whatsapp?: string | null;
  mensagem_whatsapp?: string | null;
  video_youtube?: string | null;
  google_calendar_url?: string | null;
  tracking_code?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  endereco_completo?: string | null;
  created_at?: string;
  rancho_imagens: RanchoAdminImage[];
}

interface RanchoTableProps {
  ranchos: RanchoAdminItem[];
  isLoading: boolean;
  onUpdate: () => void;
}

export const RanchoTable = ({ ranchos, isLoading, onUpdate }: RanchoTableProps) => {
  const queryClient = useQueryClient();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRancho, setSelectedRancho] = useState<RanchoAdminItem | null>(null);
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  const syncCaches = () => {
    invalidateCacheByPrefix('ranchos');
    invalidateCacheByPrefix('rancho_');
    queryClient.invalidateQueries({ queryKey: ['ranchos'] });
    queryClient.invalidateQueries({ queryKey: ['admin-ranchos'] });
    onUpdate();
  };

  const setRowBusy = (id: string, busy: boolean) => {
    setBusyIds((prev) => ({ ...prev, [id]: busy }));
  };

  const handleToggleDisponivel = async (rancho: RanchoAdminItem) => {
    const novoStatus = !rancho.disponivel;
    setRowBusy(rancho.id, true);
    try {
      const { error } = await supabase
        .from('ranchos')
        .update({ disponivel: novoStatus })
        .eq('id', rancho.id);

      if (error) throw error;

      toast.success(
        novoStatus
          ? `"${rancho.nome}" reativado e visível no site!`
          : `"${rancho.nome}" pausado (oculto temporariamente do site).`
      );
      syncCaches();
    } catch (error: any) {
      console.error('Erro ao alterar status do rancho:', error);
      toast.error(error?.message || 'Erro ao alterar status do rancho');
    } finally {
      setRowBusy(rancho.id, false);
    }
  };

  const handleToggleDestaque = async (rancho: RanchoAdminItem) => {
    const novoDestaque = !rancho.destaque;
    setRowBusy(rancho.id, true);
    try {
      const { error } = await supabase
        .from('ranchos')
        .update({ destaque: novoDestaque })
        .eq('id', rancho.id);

      if (error) throw error;

      toast.success(
        novoDestaque
          ? `"${rancho.nome}" destacado! Aparecerá no topo com selo Destaque.`
          : `Destaque removido de "${rancho.nome}".`
      );
      syncCaches();
    } catch (error: any) {
      console.error('Erro ao destacar rancho:', error);
      toast.error(error?.message || 'Erro ao atualizar destaque');
    } finally {
      setRowBusy(rancho.id, false);
    }
  };

  const handleDuplicate = async (rancho: RanchoAdminItem) => {
    setRowBusy(rancho.id, true);
    try {
      const suffix = Date.now().toString(36).slice(-4);
      const copyPayload = {
        nome: `${rancho.nome} (Cópia)`,
        slug: `${rancho.slug}-copia-${suffix}`,
        descricao: rancho.descricao ?? null,
        localizacao: rancho.localizacao,
        capacidade: rancho.capacidade,
        quartos: rancho.quartos,
        banheiros: rancho.banheiros ?? 1,
        area: rancho.area ?? null,
        preco: rancho.preco,
        rating: rancho.rating,
        disponivel: false, // Cria pausado para revisão antes de publicar
        destaque: false,
        comodidades: rancho.comodidades ?? [],
        telefone_whatsapp: rancho.telefone_whatsapp ?? null,
        mensagem_whatsapp: rancho.mensagem_whatsapp ?? null,
        video_youtube: rancho.video_youtube ?? null,
        google_calendar_url: rancho.google_calendar_url ?? null,
        tracking_code: rancho.tracking_code ?? null,
        latitude: rancho.latitude ?? null,
        longitude: rancho.longitude ?? null,
        endereco_completo: rancho.endereco_completo ?? null,
      };

      const { data: created, error } = await supabase
        .from('ranchos')
        .insert(copyPayload)
        .select('id')
        .single();

      if (error) throw error;

      if (created?.id && rancho.rancho_imagens?.length > 0) {
        const imgs = rancho.rancho_imagens.map((img, idx) => ({
          rancho_id: created.id,
          url: img.url,
          principal: img.principal,
          alt_text: img.alt_text ?? null,
          ordem: img.ordem ?? idx,
        }));
        await supabase.from('rancho_imagens').insert(imgs);
      }

      toast.success(`Cópia de "${rancho.nome}" criada (pausada para edição).`);
      syncCaches();
    } catch (error: any) {
      console.error('Erro ao duplicar rancho:', error);
      toast.error(error?.message || 'Erro ao duplicar rancho');
    } finally {
      setRowBusy(rancho.id, false);
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleSelected =
    ranchos.length > 0 && ranchos.every((r) => selectedIds.includes(r.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(ranchos.map((r) => r.id));
    }
  };

  const handleBulkUpdate = async (
    patch: { disponivel?: boolean; destaque?: boolean },
    successMessage: string
  ) => {
    if (selectedIds.length === 0) return;
    setBulkLoading(true);
    try {
      const { error } = await supabase
        .from('ranchos')
        .update(patch)
        .in('id', selectedIds);

      if (error) throw error;

      toast.success(successMessage);
      setSelectedIds([]);
      syncCaches();
    } catch (error: any) {
      console.error('Erro na ação em massa:', error);
      toast.error(error?.message || 'Erro ao atualizar ranchos selecionados');
    } finally {
      setBulkLoading(false);
    }
  };

  const getMainImage = (rancho: RanchoAdminItem) => {
    const mainImage = rancho.rancho_imagens?.find((img) => img.principal);
    return mainImage?.url || rancho.rancho_imagens?.[0]?.url || '/placeholder.svg';
  };

  const formatPrice = (price: number) =>
    Number(price || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (ranchos.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground border rounded-lg bg-muted/20">
        <p className="text-lg font-medium mb-1">Nenhum rancho encontrado</p>
        <p className="text-sm">
          Ajuste os filtros ou cadastre um novo rancho
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Barra de ações em massa */}
      {selectedIds.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
          <div className="text-sm font-medium text-foreground">
            {selectedIds.length}{' '}
            {selectedIds.length === 1 ? 'rancho selecionado' : 'ranchos selecionados'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkLoading}
              onClick={() =>
                handleBulkUpdate(
                  { disponivel: true },
                  `${selectedIds.length} rancho(s) ativado(s) no site.`
                )
              }
            >
              <Play className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
              Ativar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkLoading}
              onClick={() =>
                handleBulkUpdate(
                  { disponivel: false },
                  `${selectedIds.length} rancho(s) pausado(s).`
                )
              }
            >
              <Pause className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
              Pausar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkLoading}
              onClick={() =>
                handleBulkUpdate(
                  { destaque: true },
                  `${selectedIds.length} rancho(s) marcado(s) como Destaque.`
                )
              }
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-500" />
              Destacar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkLoading}
              onClick={() =>
                handleBulkUpdate(
                  { destaque: false },
                  `Destaque removido de ${selectedIds.length} rancho(s).`
                )
              }
            >
              Remover destaque
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={bulkLoading}
              onClick={() => setSelectedIds([])}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Layout Mobile (Cards empilhados para telas pequenas) */}
      <div className="space-y-3 md:hidden">
        {ranchos.map((rancho) => {
          const isBusy = Boolean(busyIds[rancho.id]);
          const isSelected = selectedIds.includes(rancho.id);

          return (
            <div
              key={rancho.id}
              className={cn(
                'rounded-xl border p-4 space-y-3 bg-card transition-all',
                !rancho.disponivel && 'opacity-75 bg-muted/30',
                rancho.destaque && 'border-amber-400/70 ring-1 ring-amber-400/30',
                isSelected && 'ring-2 ring-primary'
              )}
            >
              <div className="flex items-start gap-3">
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleSelectRow(rancho.id)}
                  aria-label={`Selecionar ${rancho.nome}`}
                  className="mt-1"
                />
                <img
                  src={getMainImage(rancho)}
                  alt={rancho.nome}
                  className="w-16 h-14 rounded-lg object-cover border shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-semibold text-foreground leading-tight">
                      {rancho.nome}
                    </p>
                    {rancho.destaque && (
                      <Badge className="bg-amber-500 text-white hover:bg-amber-600 text-[10px] px-1.5 py-0">
                        Destaque
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {rancho.localizacao}
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {formatPrice(rancho.preco)}/dia
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> {rancho.capacidade}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      {Number(rancho.rating).toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={rancho.disponivel ? 'outline' : 'default'}
                    disabled={isBusy}
                    onClick={() => handleToggleDisponivel(rancho)}
                    className="h-8 text-xs gap-1.5"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : rancho.disponivel ? (
                      <>
                        <Pause className="w-3.5 h-3.5 text-amber-600" />
                        Pausar
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        Reativar
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant={rancho.destaque ? 'default' : 'outline'}
                    disabled={isBusy}
                    onClick={() => handleToggleDestaque(rancho)}
                    className={cn(
                      'h-8 text-xs gap-1.5',
                      rancho.destaque && 'bg-amber-500 hover:bg-amber-600 text-white'
                    )}
                  >
                    <Star
                      className={cn(
                        'w-3.5 h-3.5',
                        rancho.destaque ? 'fill-white text-white' : 'text-amber-500'
                      )}
                    />
                    {rancho.destaque ? 'Destacado' : 'Destacar'}
                  </Button>
                </div>

                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Ver no site">
                    <a href={`/rancho/${rancho.slug}`} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={isBusy}
                    onClick={() => handleDuplicate(rancho)}
                    title="Duplicar rancho"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Editar">
                    <Link to={`/admin/ranchos/editar/${rancho.id}`}>
                      <Edit className="w-4 h-4" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      setSelectedRancho(rancho);
                      setDeleteDialogOpen(true);
                    }}
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Layout Desktop (Tabela responsiva com região acessível e ações em 1 clique) */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Lista de ranchos cadastrados"
        className="hidden md:block border rounded-xl overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Table>
          <TableHeader className="bg-muted/40 sticky top-0 z-10">
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allVisibleSelected}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Selecionar todos os ranchos"
                />
              </TableHead>
              <TableHead>Rancho</TableHead>
              <TableHead>Detalhes</TableHead>
              <TableHead>Preço/Dia</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Destacar</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ranchos.map((rancho) => {
              const isBusy = Boolean(busyIds[rancho.id]);
              const isSelected = selectedIds.includes(rancho.id);
              const photoCount = rancho.rancho_imagens?.length || 0;

              return (
                <TableRow
                  key={rancho.id}
                  className={cn(
                    'transition-colors',
                    !rancho.disponivel && 'bg-muted/30 opacity-75',
                    rancho.destaque && rancho.disponivel && 'bg-amber-50/40 dark:bg-amber-950/10',
                    isSelected && 'bg-primary/5'
                  )}
                >
                  <TableCell>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSelectRow(rancho.id)}
                      aria-label={`Selecionar ${rancho.nome}`}
                    />
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-3 min-w-[220px]">
                      <div className="relative shrink-0">
                        <img
                          src={getMainImage(rancho)}
                          alt={rancho.nome}
                          className={cn(
                            'w-14 h-12 rounded-lg object-cover border',
                            !rancho.disponivel && 'grayscale'
                          )}
                        />
                        {photoCount > 0 && (
                          <span className="absolute -bottom-1 -right-1 inline-flex items-center gap-0.5 rounded bg-background/95 border px-1 py-0 text-[10px] font-medium text-muted-foreground shadow-sm">
                            <ImageIcon className="w-2.5 h-2.5" />
                            {photoCount}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/admin/ranchos/editar/${rancho.id}`}
                            className="font-semibold text-foreground hover:text-primary transition-colors truncate"
                          >
                            {rancho.nome}
                          </Link>
                          {rancho.destaque && (
                            <Badge className="bg-amber-500 hover:bg-amber-500 text-white text-[10px] px-1.5 py-0 shrink-0">
                              Destaque
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate max-w-[260px]">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {rancho.localizacao}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-col gap-1 text-xs text-muted-foreground whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {rancho.capacidade} pess.
                        </span>
                        <span className="flex items-center gap-1">
                          <BedDouble className="w-3.5 h-3.5" />
                          {rancho.quartos} qtos
                        </span>
                      </div>
                      <span className="flex items-center gap-1 text-foreground font-medium">
                        <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                        {Number(rancho.rating).toFixed(1)}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="font-semibold text-foreground whitespace-nowrap">
                    {formatPrice(rancho.preco)}
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={rancho.disponivel ? 'default' : 'secondary'}
                        className={cn(
                          'whitespace-nowrap',
                          rancho.disponivel
                            ? 'bg-emerald-600 hover:bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        )}
                      >
                        {rancho.disponivel ? 'Ativo' : 'Pausado'}
                      </Badge>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleToggleDisponivel(rancho)}
                        title={
                          rancho.disponivel
                            ? 'Pausar rancho (ocultar do site)'
                            : 'Reativar rancho no site'
                        }
                        className="h-7 px-2 text-xs gap-1"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : rancho.disponivel ? (
                          <>
                            <Pause className="w-3 h-3 text-amber-600" />
                            Pausar
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 text-emerald-600" />
                            Ativar
                          </>
                        )}
                      </Button>
                    </div>
                  </TableCell>

                  <TableCell className="text-center">
                    <Button
                      type="button"
                      variant={rancho.destaque ? 'default' : 'outline'}
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleToggleDestaque(rancho)}
                      title={
                        rancho.destaque
                          ? 'Remover destaque deste rancho'
                          : 'Destacar rancho no topo do site'
                      }
                      className={cn(
                        'h-8 px-2.5 text-xs gap-1.5',
                        rancho.destaque
                          ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500'
                          : 'hover:border-amber-400 hover:text-amber-600'
                      )}
                    >
                      <Star
                        className={cn(
                          'w-3.5 h-3.5',
                          rancho.destaque ? 'fill-white text-white' : 'text-amber-500'
                        )}
                      />
                      {rancho.destaque ? 'Destaque' : 'Destacar'}
                    </Button>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        asChild
                        title={
                          rancho.disponivel
                            ? 'Visualizar página do rancho no site'
                            : 'Abrir prévia do rancho (atualmente pausado na listagem)'
                        }
                      >
                        <a
                          href={`/rancho/${rancho.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        disabled={isBusy}
                        onClick={() => handleDuplicate(rancho)}
                        title="Duplicar rancho (cria cópia pausada)"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        asChild
                        title="Editar rancho"
                      >
                        <Link to={`/admin/ranchos/editar/${rancho.id}`}>
                          <Edit className="w-4 h-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setSelectedRancho(rancho);
                          setDeleteDialogOpen(true);
                        }}
                        title="Excluir rancho"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {selectedRancho && (
        <DeleteRanchoDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          rancho={selectedRancho}
          onSuccess={syncCaches}
        />
      )}
    </>
  );
};
