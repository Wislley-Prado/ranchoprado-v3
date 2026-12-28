import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Copy, Edit, Eye, EyeOff, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  FAQDuplicateDialog,
  type DestinationItem,
  type FAQAdminRecord,
} from "./FAQDuplicateDialog";
import { invalidateCacheByPrefix } from "@/lib/cacheService";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

interface FAQTableProps {
  faqs: FAQAdminRecord[];
  allFaqs: FAQAdminRecord[];
  ranchos: DestinationItem[];
  pacotes: DestinationItem[];
  onUpdate: () => void;
}

export const FAQTable = ({
  faqs,
  allFaqs,
  ranchos,
  pacotes,
  onUpdate,
}: FAQTableProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [duplicateSources, setDuplicateSources] = useState<FAQAdminRecord[]>([]);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [bulkBusy, setBulkBusy] = useState(false);

  // Limpa IDs que não existem mais na lista filtrada
  useEffect(() => {
    const visibleSet = new Set(faqs.map((f) => f.id));
    setSelectedIds((prev) => prev.filter((id) => visibleSet.has(id)));
  }, [faqs]);

  const syncCaches = () => {
    invalidateCacheByPrefix("faqs");
    invalidateCacheByPrefix("faq_");
    queryClient.invalidateQueries({ queryKey: ["faqs"] });
    queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
    queryClient.invalidateQueries({ queryKey: ["faq-estatisticas"] });
    onUpdate();
  };

  const handleToggleAtivo = async (faq: FAQAdminRecord) => {
    const nextStatus = !faq.ativo;
    setBusyIds((prev) => ({ ...prev, [faq.id]: true }));
    try {
      const { error } = await supabase
        .from("faqs")
        .update({ ativo: nextStatus })
        .eq("id", faq.id);

      if (error) throw error;

      toast.success(nextStatus ? "FAQ ativado no site!" : "FAQ pausado (oculto do site).");
      syncCaches();
    } catch (error) {
      console.error("Erro ao alterar status do FAQ:", error);
      toast.error("Erro ao alterar status do FAQ");
    } finally {
      setBusyIds((prev) => ({ ...prev, [faq.id]: false }));
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const { error } = await supabase.from("faqs").delete().eq("id", deleteId);
      if (error) throw error;

      toast.success("FAQ excluído com sucesso!");
      syncCaches();
    } catch (error) {
      console.error("Erro ao excluir FAQ:", error);
      toast.error("Erro ao excluir FAQ");
    } finally {
      setDeleteId(null);
    }
  };

  const handleBulkToggle = async (ativo: boolean) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const { error } = await supabase
        .from("faqs")
        .update({ ativo })
        .in("id", selectedIds);
      if (error) throw error;

      toast.success(
        `${selectedIds.length} FAQ(s) ${ativo ? "ativado(s)" : "pausado(s)"} com sucesso!`
      );
      setSelectedIds([]);
      syncCaches();
    } catch (error) {
      console.error("Erro na ação em massa:", error);
      toast.error("Erro ao atualizar FAQs selecionados");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const { error } = await supabase.from("faqs").delete().in("id", selectedIds);
      if (error) throw error;

      toast.success(`${selectedIds.length} FAQ(s) excluído(s) com sucesso!`);
      setSelectedIds([]);
      syncCaches();
    } catch (error) {
      console.error("Erro ao excluir FAQs selecionados:", error);
      toast.error("Erro ao excluir FAQs selecionados");
    } finally {
      setBulkBusy(false);
      setConfirmBulkDelete(false);
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleSelected =
    faqs.length > 0 && faqs.every((f) => selectedIds.includes(f.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(faqs.map((f) => f.id));
    }
  };

  const openSingleDuplicate = (faq: FAQAdminRecord) => {
    setDuplicateSources([faq]);
    setDuplicateOpen(true);
  };

  const openBulkDuplicate = () => {
    const selected = faqs.filter((f) => selectedIds.includes(f.id));
    if (selected.length === 0) return;
    setDuplicateSources(selected);
    setDuplicateOpen(true);
  };

  const renderDestinationBadge = (faq: FAQAdminRecord) => {
    if (faq.pacote_id && faq.pacotes) {
      return <Badge variant="outline">📦 {faq.pacotes.nome}</Badge>;
    }
    if (faq.rancho_id && faq.ranchos) {
      return <Badge variant="outline">🏡 {faq.ranchos.nome}</Badge>;
    }
    return <Badge>🌍 Global</Badge>;
  };

  return (
    <>
      {/* Barra de ações em massa */}
      {selectedIds.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
          <div className="text-sm font-medium text-foreground">
            {selectedIds.length}{" "}
            {selectedIds.length === 1 ? "FAQ selecionado" : "FAQs selecionados"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={bulkBusy}
              onClick={openBulkDuplicate}
              className="gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Duplicar para outros locais
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => handleBulkToggle(true)}
            >
              <Eye className="w-3.5 h-3.5 mr-1.5" />
              Ativar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              onClick={() => handleBulkToggle(false)}
            >
              <EyeOff className="w-3.5 h-3.5 mr-1.5" />
              Pausar
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkBusy}
              className="text-destructive hover:text-destructive"
              onClick={() => setConfirmBulkDelete(true)}
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              Excluir
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={bulkBusy}
              onClick={() => setSelectedIds([])}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Layout Mobile */}
      <div className="space-y-3 md:hidden">
        {faqs.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground border rounded-xl">
            Nenhum FAQ encontrado
          </div>
        ) : (
          faqs.map((faq) => {
            const isSelected = selectedIds.includes(faq.id);
            const isBusy = Boolean(busyIds[faq.id]);

            return (
              <div
                key={faq.id}
                className={cn(
                  "rounded-xl border p-4 space-y-3 bg-card transition-all",
                  !faq.ativo && "opacity-70 bg-muted/30",
                  isSelected && "ring-2 ring-primary"
                )}
              >
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => toggleSelectRow(faq.id)}
                    aria-label={`Selecionar FAQ ${faq.pergunta}`}
                    className="mt-1"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">
                        #{faq.ordem}
                      </Badge>
                      {renderDestinationBadge(faq)}
                      <Badge variant={faq.ativo ? "default" : "secondary"}>
                        {faq.ativo ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    <p className="font-semibold text-sm leading-snug">{faq.pergunta}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {faq.resposta}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 text-xs"
                    onClick={() => openSingleDuplicate(faq)}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplicar
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      disabled={isBusy}
                      onClick={() => handleToggleAtivo(faq)}
                      title={faq.ativo ? "Pausar FAQ" : "Ativar FAQ"}
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : faq.ativo ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => navigate(`/admin/faqs/editar/${faq.id}`)}
                      title="Editar"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setDeleteId(faq.id)}
                      title="Excluir"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Layout Desktop */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Tabela de perguntas frequentes"
        className="hidden md:block rounded-xl border overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Table>
          <TableHeader className="bg-muted/40 sticky top-0 z-10">
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allVisibleSelected}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Selecionar todos os FAQs"
                />
              </TableHead>
              <TableHead className="w-[60px]">Ordem</TableHead>
              <TableHead>Pergunta</TableHead>
              <TableHead className="w-[180px]">Exibir em</TableHead>
              <TableHead className="w-[140px]">Avaliações</TableHead>
              <TableHead className="w-[100px]">Status</TableHead>
              <TableHead className="w-[210px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {faqs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  Nenhum FAQ encontrado
                </TableCell>
              </TableRow>
            ) : (
              faqs.map((faq) => {
                const isSelected = selectedIds.includes(faq.id);
                const isBusy = Boolean(busyIds[faq.id]);

                return (
                  <TableRow
                    key={faq.id}
                    className={cn(
                      !faq.ativo && "bg-muted/30 opacity-75",
                      isSelected && "bg-primary/5"
                    )}
                  >
                    <TableCell>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelectRow(faq.id)}
                        aria-label={`Selecionar FAQ ${faq.pergunta}`}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{faq.ordem}</TableCell>
                    <TableCell>
                      <div className="max-w-md lg:max-w-lg">
                        <p className="font-medium truncate">{faq.pergunta}</p>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {faq.resposta}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>{renderDestinationBadge(faq)}</TableCell>
                    <TableCell>
                      {faq.votos_stats && faq.votos_stats.total_votos > 0 ? (
                        <div className="flex flex-col gap-1">
                          <Badge
                            variant={faq.votos_stats.taxa_utilidade >= 70 ? "default" : "outline"}
                            className={
                              faq.votos_stats.taxa_utilidade >= 70 ? "bg-green-600 w-fit" : "w-fit"
                            }
                          >
                            {faq.votos_stats.taxa_utilidade.toFixed(0)}% útil
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {faq.votos_stats.votos_uteis} 👍 / {faq.votos_stats.votos_nao_uteis} 👎
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Sem votos</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={faq.ativo ? "default" : "secondary"}>
                        {faq.ativo ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 gap-1.5 text-xs"
                          onClick={() => openSingleDuplicate(faq)}
                          title="Duplicar este FAQ para outros ranchos, pacotes ou Global"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Duplicar
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={isBusy}
                          onClick={() => handleToggleAtivo(faq)}
                          title={faq.ativo ? "Pausar (ocultar do site)" : "Ativar no site"}
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : faq.ativo ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => navigate(`/admin/faqs/editar/${faq.id}`)}
                          title="Editar FAQ"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setDeleteId(faq.id)}
                          title="Excluir FAQ"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal de Duplicação (1 ou múltiplos FAQs) */}
      <FAQDuplicateDialog
        open={duplicateOpen}
        onOpenChange={setDuplicateOpen}
        sourceFaqs={duplicateSources}
        allFaqs={allFaqs}
        ranchos={ranchos}
        pacotes={pacotes}
        onSuccess={() => {
          setSelectedIds([]);
          syncCaches();
        }}
      />

      {/* Exclusão individual */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este FAQ? Esta ação não pode ser desfeita.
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

      {/* Exclusão em massa */}
      <AlertDialog open={confirmBulkDelete} onOpenChange={setConfirmBulkDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {selectedIds.length} FAQ(s)?</AlertDialogTitle>
            <AlertDialogDescription>
              Todos os {selectedIds.length} FAQs selecionados serão removidos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkBusy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={bulkBusy}
              className="bg-destructive"
            >
              {bulkBusy ? "Excluindo..." : "Excluir selecionados"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
