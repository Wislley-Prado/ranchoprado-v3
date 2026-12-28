import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Plus,
  Pencil,
  Trash,
  Search,
  Eye,
  EyeOff,
  Star,
  BarChart,
  Copy,
  Loader2,
  CheckSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AD_POSITIONS, getAdPositionLabel, PAGE_BOTTOM_POSITIONS } from '@/lib/adPositions';
import {
  deleteAnuncioButtonColorFallback,
  fetchAnuncioButtonColorsMap,
  isMissingCorBotaoColumnError,
  normalizeHexColor,
  saveAnuncioButtonColorFallback,
} from '@/lib/adButtonColors';
import { invalidateCacheByPrefix } from '@/lib/cacheService';
import { useQueryClient } from '@tanstack/react-query';

interface Anuncio {
  id: string;
  titulo: string;
  subtitulo: string | null;
  descricao: string | null;
  imagem_url: string | null;
  link_url: string | null;
  texto_botao: string | null;
  cor_botao?: string | null;
  tipo: string;
  posicao: string;
  ativo: boolean;
  destaque: boolean;
  ordem: number;
  duracao_exibicao: number | null;
  visualizacoes: number;
  cliques: number;
  data_inicio: string | null;
  data_fim: string | null;
  imovel_preco: number | null;
  imovel_area: number | null;
  imovel_unidade_area: string | null;
  imovel_localizacao: string | null;
  created_at: string;
}

export default function Anuncios() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [anuncios, setAnuncios] = useState<Anuncio[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Estado do modal de duplicação rápida
  const [duplicateSource, setDuplicateSource] = useState<Anuncio | null>(null);
  const [duplicateTitle, setDuplicateTitle] = useState('');
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [duplicateActive, setDuplicateActive] = useState(true);
  const [isDuplicating, setIsDuplicating] = useState(false);

  useEffect(() => {
    fetchAnuncios();
  }, []);

  const fetchAnuncios = async () => {
    try {
      const [{ data, error }, fallbackColors] = await Promise.all([
        supabase
          .from('anuncios')
          .select('*')
          .order('created_at', { ascending: false }),
        fetchAnuncioButtonColorsMap(),
      ]);

      if (error) throw error;
      setAnuncios(
        ((data || []) as Anuncio[]).map((item) => ({
          ...item,
          cor_botao: normalizeHexColor(item.cor_botao) ?? fallbackColors[item.id] ?? null,
        }))
      );
    } catch (error) {
      console.error('Erro ao buscar anúncios:', error);
      toast.error('Erro ao carregar anúncios');
    } finally {
      setLoading(false);
    }
  };

  const openDuplicateModal = (anuncio: Anuncio) => {
    setDuplicateSource(anuncio);
    setDuplicateTitle(anuncio.titulo);
    setSelectedPositions([]);
    setDuplicateActive(true);
  };

  const togglePosition = (pos: string) => {
    setSelectedPositions((prev) =>
      prev.includes(pos) ? prev.filter((p) => p !== pos) : [...prev, pos]
    );
  };

  const handleDuplicate = async () => {
    if (!duplicateSource) return;
    if (selectedPositions.length === 0) {
      toast.error('Selecione pelo menos uma posição para duplicar o anúncio');
      return;
    }

    setIsDuplicating(true);
    try {
      const sourceColor = normalizeHexColor(duplicateSource.cor_botao);
      const baseRows = selectedPositions.map((posicao) => ({
        titulo: duplicateTitle.trim() || duplicateSource.titulo,
        subtitulo: duplicateSource.subtitulo,
        descricao: duplicateSource.descricao,
        imagem_url: duplicateSource.imagem_url,
        link_url: duplicateSource.link_url,
        texto_botao: duplicateSource.texto_botao,
        tipo: duplicateSource.tipo,
        posicao,
        ativo: duplicateActive,
        destaque: duplicateSource.destaque,
        ordem: duplicateSource.ordem ?? 0,
        duracao_exibicao: duplicateSource.duracao_exibicao ?? 8,
        visualizacoes: 0,
        cliques: 0,
        data_inicio: duplicateSource.data_inicio,
        data_fim: duplicateSource.data_fim,
        imovel_preco: duplicateSource.imovel_preco,
        imovel_area: duplicateSource.imovel_area,
        imovel_unidade_area: duplicateSource.imovel_unidade_area,
        imovel_localizacao: duplicateSource.imovel_localizacao,
      }));

      const rowsWithColor = baseRows.map((row) => ({ ...row, cor_botao: sourceColor }));
      const { data: insertedRows, error } = await supabase
        .from('anuncios')
        .insert(rowsWithColor as any)
        .select('id');

      if (error) {
        if (isMissingCorBotaoColumnError(error)) {
          const { data: fallbackRows, error: fallbackError } = await supabase
            .from('anuncios')
            .insert(baseRows as any)
            .select('id');
          if (fallbackError) throw fallbackError;
          if (sourceColor && Array.isArray(fallbackRows)) {
            await Promise.all(
              fallbackRows.map((r: any) => saveAnuncioButtonColorFallback(r.id, sourceColor))
            );
          }
        } else {
          throw error;
        }
      } else if (sourceColor && Array.isArray(insertedRows)) {
        await Promise.all(
          insertedRows.map((r: any) => saveAnuncioButtonColorFallback(r.id, sourceColor).catch(() => {}))
        );
      }

      invalidateCacheByPrefix('anuncios');
      queryClient.invalidateQueries(['anuncios']);
      toast.success(
        selectedPositions.length === 1
          ? 'Anúncio duplicado com sucesso!'
          : `Anúncio duplicado em ${selectedPositions.length} posições com sucesso!`
      );
      setDuplicateSource(null);
      fetchAnuncios();
    } catch (error: any) {
      console.error('Erro ao duplicar anúncio:', error);
      toast.error(error?.message || 'Erro ao duplicar anúncio');
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const { error } = await supabase.from('anuncios').delete().eq('id', deleteId);

      if (error) throw error;

      await deleteAnuncioButtonColorFallback(deleteId);
      invalidateCacheByPrefix('anuncios');
      queryClient.invalidateQueries(['anuncios']);
      toast.success('Anúncio excluído com sucesso');
      fetchAnuncios();
    } catch (error) {
      console.error('Erro ao deletar:', error);
      toast.error('Erro ao excluir anúncio');
    } finally {
      setDeleteId(null);
    }
  };

  const toggleAtivo = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('anuncios')
        .update({ ativo: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      invalidateCacheByPrefix('anuncios');
      queryClient.invalidateQueries(['anuncios']);
      toast.success(`Anúncio ${!currentStatus ? 'ativado' : 'desativado'} com sucesso`);
      fetchAnuncios();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar status');
    }
  };

  const getTipoLabel = (tipo: string) => {
    const tipos: Record<string, string> = {
      banner_principal: 'Banner Principal',
      card_secundario: 'Card Secundário',
      full_width: 'Largura Total',
    };
    return tipos[tipo] || tipo;
  };

  const getPosicaoLabel = (posicao: string) => getAdPositionLabel(posicao);

  const isAtivo = (anuncio: Anuncio) => {
    if (!anuncio.ativo) return false;
    const now = new Date();
    if (anuncio.data_inicio && new Date(anuncio.data_inicio) > now) return false;
    if (anuncio.data_fim && new Date(anuncio.data_fim) < now) return false;
    return true;
  };

  const filteredAnuncios = anuncios.filter((a) =>
    a.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getPosicaoLabel(a.posicao).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCliques = anuncios.reduce((acc, a) => acc + a.cliques, 0);
  const totalVisualizacoes = anuncios.reduce((acc, a) => acc + a.visualizacoes, 0);
  const ctr = totalVisualizacoes > 0 ? ((totalCliques / totalVisualizacoes) * 100).toFixed(2) : '0';

  const homePositions = AD_POSITIONS.filter((p) => p.group === 'Home e Geral');
  const bottomPositions = AD_POSITIONS.filter((p) => p.group === 'Final de Cada Página');

  if (loading) {
    return <div className="p-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Anúncios</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie banners, patrocinados e duplique rapidamente para qualquer página do site
          </p>
        </div>
        <Button onClick={() => navigate('/admin/anuncios/novo')}>
          <Plus className="w-4 h-4 mr-2" />
          Novo Anúncio
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total de Anúncios</CardDescription>
            <CardTitle className="text-3xl">{anuncios.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Ativos</CardDescription>
            <CardTitle className="text-3xl">
              {anuncios.filter((a) => isAtivo(a)).length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total de Cliques</CardDescription>
            <CardTitle className="text-3xl">{totalCliques}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>CTR Médio</CardDescription>
            <CardTitle className="text-3xl">{ctr}%</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Buscar Anúncios
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Buscar por título ou posição..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md"
          />
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Anúncios</CardTitle>
          <CardDescription>
            {filteredAnuncios.length} anúncio(s) encontrado(s) — clique no ícone de duplicar para replicar em outras páginas
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Posição</TableHead>
                <TableHead>Período</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAnuncios.map((anuncio) => (
                <TableRow key={anuncio.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      {anuncio.imagem_url && (
                        <img
                          src={anuncio.imagem_url}
                          alt={anuncio.titulo}
                          className="w-12 h-10 rounded object-cover border flex-shrink-0"
                        />
                      )}
                      <div>
                        <span>{anuncio.titulo}</span>
                        {anuncio.destaque && (
                          <Star className="w-4 h-4 inline ml-1.5 text-yellow-500 fill-yellow-500" />
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{getTipoLabel(anuncio.tipo)}</Badge>
                  </TableCell>
                  <TableCell>{getPosicaoLabel(anuncio.posicao)}</TableCell>
                  <TableCell>
                    <div className="text-xs">
                      {anuncio.data_inicio && (
                        <div>
                          Início: {format(new Date(anuncio.data_inicio), 'dd/MM/yyyy', { locale: ptBR })}
                        </div>
                      )}
                      {anuncio.data_fim && (
                        <div>
                          Fim: {format(new Date(anuncio.data_fim), 'dd/MM/yyyy', { locale: ptBR })}
                        </div>
                      )}
                      {!anuncio.data_inicio && !anuncio.data_fim && (
                        <span className="text-muted-foreground">Permanente</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs">
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {anuncio.visualizacoes}
                      </div>
                      <div className="flex items-center gap-1">
                        <BarChart className="w-3 h-3" />
                        {anuncio.cliques}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={isAtivo(anuncio) ? 'default' : 'secondary'}>
                      {isAtivo(anuncio) ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5"
                        onClick={() => openDuplicateModal(anuncio)}
                        title="Duplicar para outras posições do site"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Duplicar</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleAtivo(anuncio.id, anuncio.ativo)}
                        title={anuncio.ativo ? 'Desativar' : 'Ativar'}
                      >
                        {anuncio.ativo ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => navigate(`/admin/anuncios/editar/${anuncio.id}`)}
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(anuncio.id)}
                        title="Excluir"
                      >
                        <Trash className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredAnuncios.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum anúncio encontrado
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Duplicação para Múltiplas Posições */}
      <Dialog
        open={!!duplicateSource}
        onOpenChange={(open) => !open && !isDuplicating && setDuplicateSource(null)}
      >
        <DialogContent className="max-w-2xl max-h-[88vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Copy className="w-5 h-5 text-primary" />
              Duplicar Anúncio para Outras Posições
            </DialogTitle>
            <DialogDescription>
              Escolha em quais locais do site deseja copiar este anúncio (mantendo imagem, link, textos e período).
            </DialogDescription>
          </DialogHeader>

          {duplicateSource && (
            <div className="flex-1 overflow-y-auto space-y-5 pr-1 py-2">
              {/* Preview compacto do anúncio */}
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 border">
                {duplicateSource.imagem_url && (
                  <img
                    src={duplicateSource.imagem_url}
                    alt={duplicateSource.titulo}
                    className="w-16 h-12 rounded object-cover border flex-shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">
                    Original em: <strong>{getPosicaoLabel(duplicateSource.posicao)}</strong>
                  </p>
                  <p className="text-sm font-medium truncate">{duplicateSource.titulo}</p>
                </div>
              </div>

              {/* Título das cópias */}
              <div className="space-y-1.5">
                <Label htmlFor="dup-title">Título das cópias</Label>
                <Input
                  id="dup-title"
                  value={duplicateTitle}
                  onChange={(e) => setDuplicateTitle(e.target.value)}
                  placeholder="Título do anúncio duplicado"
                />
              </div>

              {/* Atalhos rápidos */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSelectedPositions(
                      Array.from(PAGE_BOTTOM_POSITIONS).filter((p) => p !== duplicateSource.posicao)
                    )
                  }
                >
                  <CheckSquare className="w-3.5 h-3.5 mr-1.5" />
                  Todos os finais de página
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSelectedPositions(['topo', 'meio', 'rodape'].filter((p) => p !== duplicateSource.posicao))
                  }
                >
                  Home (Topo / Meio / Rodapé)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedPositions([])}
                >
                  Limpar seleção
                </Button>
              </div>

              {/* Grupo: Home e Geral */}
              <div className="space-y-2.5">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Home e Geral
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {homePositions.map((pos) => {
                    const checked = selectedPositions.includes(pos.value);
                    const isCurrent = duplicateSource.posicao === pos.value;
                    return (
                      <label
                        key={pos.value}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:bg-muted/40'
                        }`}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => togglePosition(pos.value)}
                        />
                        <span className="text-sm flex-1 leading-snug">{pos.label}</span>
                        {isCurrent && (
                          <Badge variant="secondary" className="text-[10px]">
                            atual
                          </Badge>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Grupo: Final de Cada Página */}
              <div className="space-y-2.5">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Final de Cada Página
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {bottomPositions.map((pos) => {
                    const checked = selectedPositions.includes(pos.value);
                    const isCurrent = duplicateSource.posicao === pos.value;
                    return (
                      <label
                        key={pos.value}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:bg-muted/40'
                        }`}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => togglePosition(pos.value)}
                        />
                        <span className="text-sm flex-1 leading-snug">{pos.label}</span>
                        {isCurrent && (
                          <Badge variant="secondary" className="text-[10px]">
                            atual
                          </Badge>
                        )}
                      </label>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  Dica: se marcar <strong>Final de TODAS as Páginas (Global)</strong>, 1 único anúncio já aparece no rodapé de todo o site. Para medir cliques separados por página, marque as páginas específicas desejadas.
                </p>
              </div>

              {/* Criar já ativo */}
              <label className="flex items-center gap-2.5 pt-2 border-t cursor-pointer">
                <Checkbox
                  checked={duplicateActive}
                  onCheckedChange={(v) => setDuplicateActive(v === true)}
                />
                <span className="text-sm font-medium">Já criar ativo e visível no site</span>
              </label>
            </div>
          )}

          <DialogFooter className="border-t pt-4 gap-2">
            <Button
              variant="outline"
              disabled={isDuplicating}
              onClick={() => setDuplicateSource(null)}
            >
              Cancelar
            </Button>
            <Button
              disabled={isDuplicating || selectedPositions.length === 0}
              onClick={handleDuplicate}
            >
              {isDuplicating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Duplicando...
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 mr-2" />
                  Duplicar em {selectedPositions.length}{' '}
                  {selectedPositions.length === 1 ? 'posição' : 'posições'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este anúncio? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
