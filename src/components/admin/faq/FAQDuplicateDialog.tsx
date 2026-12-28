import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Copy, Globe, Home, Package, Loader2, CheckSquare } from "lucide-react";
import { toast } from "sonner";
import { invalidateCacheByPrefix } from "@/lib/cacheService";
import { useQueryClient } from "@tanstack/react-query";

export interface FAQAdminRecord {
  id: string;
  pergunta: string;
  resposta: string;
  ordem: number;
  ativo: boolean;
  created_at: string;
  pacote_id?: string | null;
  rancho_id?: string | null;
  pacotes?: { nome: string } | null;
  ranchos?: { nome: string } | null;
  votos_stats?: {
    total_votos: number;
    votos_uteis: number;
    votos_nao_uteis: number;
    taxa_utilidade: number;
  };
}

export interface DestinationItem {
  id: string;
  nome: string;
  active: boolean;
}

type TargetKey = "global" | `rancho:${string}` | `pacote:${string}`;

interface FAQDuplicateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceFaqs: FAQAdminRecord[];
  allFaqs: FAQAdminRecord[];
  ranchos: DestinationItem[];
  pacotes: DestinationItem[];
  onSuccess: () => void;
}

function getFaqTargetKey(faq: { rancho_id?: string | null; pacote_id?: string | null }): TargetKey {
  if (faq.pacote_id) return `pacote:${faq.pacote_id}`;
  if (faq.rancho_id) return `rancho:${faq.rancho_id}`;
  return "global";
}

function getFaqTargetLabel(faq: FAQAdminRecord): string {
  if (faq.pacote_id && faq.pacotes?.nome) return `Pacote: ${faq.pacotes.nome}`;
  if (faq.rancho_id && faq.ranchos?.nome) return `Rancho: ${faq.ranchos.nome}`;
  return "Global (Home / Geral)";
}

export const FAQDuplicateDialog = ({
  open,
  onOpenChange,
  sourceFaqs,
  allFaqs,
  ranchos,
  pacotes,
  onSuccess,
}: FAQDuplicateDialogProps) => {
  const queryClient = useQueryClient();
  const isSingle = sourceFaqs.length === 1;
  const singleFaq = isSingle ? sourceFaqs[0] : null;

  const [selectedTargets, setSelectedTargets] = useState<TargetKey[]>([]);
  const [customPergunta, setCustomPergunta] = useState("");
  const [customResposta, setCustomResposta] = useState("");
  const [createActive, setCreateActive] = useState(true);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [isDuplicating, setIsDuplicating] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedTargets([]);
      setCreateActive(true);
      setSkipDuplicates(true);
      if (singleFaq) {
        setCustomPergunta(singleFaq.pergunta);
        setCustomResposta(singleFaq.resposta);
      } else {
        setCustomPergunta("");
        setCustomResposta("");
      }
    }
  }, [open, singleFaq]);

  // Mapa de perguntas já existentes por destino (normalizadas) para evitar duplicidade acidental
  const existingQuestionsByTarget = useMemo(() => {
    const map = new Map<TargetKey, Set<string>>();
    for (const faq of allFaqs) {
      const key = getFaqTargetKey(faq);
      const set = map.get(key) || new Set<string>();
      set.add(faq.pergunta.trim().toLowerCase());
      map.set(key, set);
    }
    return map;
  }, [allFaqs]);

  const singleTargetKey = singleFaq ? getFaqTargetKey(singleFaq) : null;

  const targetAlreadyHasSingleFaq = (target: TargetKey) => {
    if (!isSingle) return false;
    const perguntaNorm = (customPergunta || singleFaq?.pergunta || "").trim().toLowerCase();
    if (!perguntaNorm) return false;
    return existingQuestionsByTarget.get(target)?.has(perguntaNorm) ?? false;
  };

  const toggleTarget = (key: TargetKey) => {
    setSelectedTargets((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const selectAllRanchos = () => {
    const keys = ranchos
      .map((r) => `rancho:${r.id}` as TargetKey)
      .filter((k) => k !== singleTargetKey);
    setSelectedTargets((prev) => Array.from(new Set([...prev, ...keys])));
  };

  const selectAllPacotes = () => {
    const keys = pacotes
      .map((p) => `pacote:${p.id}` as TargetKey)
      .filter((k) => k !== singleTargetKey);
    setSelectedTargets((prev) => Array.from(new Set([...prev, ...keys])));
  };

  const selectEverything = () => {
    const allKeys: TargetKey[] = [
      "global",
      ...ranchos.map((r) => `rancho:${r.id}` as TargetKey),
      ...pacotes.map((p) => `pacote:${p.id}` as TargetKey),
    ];
    setSelectedTargets(allKeys.filter((k) => k !== singleTargetKey));
  };

  const plannedSummary = useMemo(() => {
    let toCreate = 0;
    let skipped = 0;

    for (const target of selectedTargets) {
      const existingSet = existingQuestionsByTarget.get(target);
      for (const faq of sourceFaqs) {
        const perguntaFinal = (isSingle ? customPergunta : faq.pergunta).trim();
        const exists = existingSet?.has(perguntaFinal.toLowerCase()) ?? false;
        if (skipDuplicates && exists) {
          skipped += 1;
        } else {
          toCreate += 1;
        }
      }
    }

    return { toCreate, skipped };
  }, [selectedTargets, sourceFaqs, isSingle, customPergunta, skipDuplicates, existingQuestionsByTarget]);

  const handleDuplicate = async () => {
    if (selectedTargets.length === 0) {
      toast.error("Selecione pelo menos um destino (Global, Rancho ou Pacote).");
      return;
    }

    if (isSingle && (!customPergunta.trim() || !customResposta.trim())) {
      toast.error("Pergunta e resposta não podem ficar vazias.");
      return;
    }

    const rows: Array<{
      pergunta: string;
      resposta: string;
      ordem: number;
      ativo: boolean;
      rancho_id: string | null;
      pacote_id: string | null;
    }> = [];

    let skippedCount = 0;

    for (const target of selectedTargets) {
      const existingSet = existingQuestionsByTarget.get(target);
      const rancho_id = target.startsWith("rancho:") ? target.slice(7) : null;
      const pacote_id = target.startsWith("pacote:") ? target.slice(7) : null;

      for (const faq of sourceFaqs) {
        const perguntaFinal = (isSingle ? customPergunta : faq.pergunta).trim();
        const respostaFinal = (isSingle ? customResposta : faq.resposta).trim();

        if (skipDuplicates && existingSet?.has(perguntaFinal.toLowerCase())) {
          skippedCount += 1;
          continue;
        }

        rows.push({
          pergunta: perguntaFinal,
          resposta: respostaFinal,
          ordem: faq.ordem ?? 0,
          ativo: createActive,
          rancho_id,
          pacote_id,
        });
      }
    }

    if (rows.length === 0) {
      toast.info("Todos os destinos selecionados já possuem essas mesmas perguntas.");
      return;
    }

    setIsDuplicating(true);
    try {
      const { error } = await supabase.from("faqs").insert(rows);
      if (error) throw error;

      invalidateCacheByPrefix("faqs");
      invalidateCacheByPrefix("faq_");
      queryClient.invalidateQueries({ queryKey: ["faqs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
      queryClient.invalidateQueries({ queryKey: ["faq-estatisticas"] });

      const skippedMsg =
        skippedCount > 0
          ? ` (${skippedCount} já ${skippedCount === 1 ? "existia" : "existiam"} e ${
              skippedCount === 1 ? "foi ignorada" : "foram ignoradas"
            })`
          : "";

      toast.success(
        `${rows.length} ${rows.length === 1 ? "FAQ duplicado" : "FAQs duplicados"} com sucesso!${skippedMsg}`
      );
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Erro ao duplicar FAQs:", error);
      toast.error(error?.message || "Erro ao duplicar FAQs");
    } finally {
      setIsDuplicating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isDuplicating && onOpenChange(next)}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Copy className="w-5 h-5 text-primary" />
            {isSingle
              ? "Duplicar FAQ para Outros Locais"
              : `Duplicar ${sourceFaqs.length} FAQs Selecionados`}
          </DialogTitle>
          <DialogDescription>
            Replique rapidamente para outros ranchos, pousadas, pacotes ou página global em um único clique.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-5 pr-1 py-2">
          {/* Origem / Edição opcional da cópia */}
          {isSingle && singleFaq ? (
            <div className="space-y-3 rounded-xl border bg-muted/30 p-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-medium text-muted-foreground">
                  Origem: <strong className="text-foreground">{getFaqTargetLabel(singleFaq)}</strong>
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Você pode ajustar o texto abaixo só para as cópias
                </span>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dup-faq-pergunta" className="text-xs">
                  Pergunta das cópias
                </Label>
                <Input
                  id="dup-faq-pergunta"
                  value={customPergunta}
                  onChange={(e) => setCustomPergunta(e.target.value)}
                  placeholder="Pergunta do FAQ"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dup-faq-resposta" className="text-xs">
                  Resposta das cópias
                </Label>
                <Textarea
                  id="dup-faq-resposta"
                  value={customResposta}
                  onChange={(e) => setCustomResposta(e.target.value)}
                  rows={3}
                  placeholder="Resposta do FAQ"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border bg-muted/30 p-3.5 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {sourceFaqs.length} perguntas selecionadas para duplicação
              </p>
              <ul className="space-y-1 max-h-28 overflow-y-auto text-sm">
                {sourceFaqs.map((faq) => (
                  <li key={faq.id} className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium">• {faq.pergunta}</span>
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      {getFaqTargetLabel(faq)}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Atalhos rápidos */}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={selectAllRanchos}>
              <Home className="w-3.5 h-3.5 mr-1.5" />
              Todos os Ranchos ({ranchos.length})
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={selectAllPacotes}>
              <Package className="w-3.5 h-3.5 mr-1.5" />
              Todos os Pacotes ({pacotes.length})
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={selectEverything}>
              <CheckSquare className="w-3.5 h-3.5 mr-1.5" />
              Selecionar tudo
            </Button>
            {selectedTargets.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setSelectedTargets([])}
              >
                Limpar ({selectedTargets.length})
              </Button>
            )}
          </div>

          {/* Destino Global */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              Página Inicial e Geral
            </Label>
            <label
              className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                selectedTargets.includes("global")
                  ? "border-primary bg-primary/5"
                  : "border-border hover:bg-muted/40"
              }`}
            >
              <Checkbox
                checked={selectedTargets.includes("global")}
                onCheckedChange={() => toggleTarget("global")}
              />
              <span className="text-sm flex-1">
                <strong>Global</strong> — Home e fallback geral de ranchos
              </span>
              {singleTargetKey === "global" && (
                <Badge variant="secondary" className="text-[10px]">
                  origem
                </Badge>
              )}
              {singleTargetKey !== "global" && targetAlreadyHasSingleFaq("global") && (
                <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-400">
                  já existe
                </Badge>
              )}
            </label>
          </div>

          {/* Destinos: Ranchos / Pousadas */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Home className="w-3.5 h-3.5" />
              Ranchos / Pousadas ({ranchos.length})
            </Label>
            {ranchos.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum rancho cadastrado.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ranchos.map((rancho) => {
                  const key: TargetKey = `rancho:${rancho.id}`;
                  const checked = selectedTargets.includes(key);
                  const isOrigin = singleTargetKey === key;
                  const alreadyExists = !isOrigin && targetAlreadyHasSingleFaq(key);

                  return (
                    <label
                      key={rancho.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        checked
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/40"
                      }`}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleTarget(key)}
                      />
                      <span className="text-sm flex-1 leading-snug truncate">
                        {rancho.nome}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {!rancho.active && (
                          <Badge variant="secondary" className="text-[10px]">
                            pausado
                          </Badge>
                        )}
                        {isOrigin && (
                          <Badge variant="secondary" className="text-[10px]">
                            origem
                          </Badge>
                        )}
                        {alreadyExists && (
                          <Badge
                            variant="outline"
                            className="text-[10px] text-amber-600 border-amber-400"
                          >
                            já existe
                          </Badge>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Destinos: Pacotes */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5" />
              Pacotes ({pacotes.length})
            </Label>
            {pacotes.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum pacote cadastrado.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pacotes.map((pacote) => {
                  const key: TargetKey = `pacote:${pacote.id}`;
                  const checked = selectedTargets.includes(key);
                  const isOrigin = singleTargetKey === key;
                  const alreadyExists = !isOrigin && targetAlreadyHasSingleFaq(key);

                  return (
                    <label
                      key={pacote.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        checked
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/40"
                      }`}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleTarget(key)}
                      />
                      <span className="text-sm flex-1 leading-snug truncate">
                        {pacote.nome}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {!pacote.active && (
                          <Badge variant="secondary" className="text-[10px]">
                            inativo
                          </Badge>
                        )}
                        {isOrigin && (
                          <Badge variant="secondary" className="text-[10px]">
                            origem
                          </Badge>
                        )}
                        {alreadyExists && (
                          <Badge
                            variant="outline"
                            className="text-[10px] text-amber-600 border-amber-400"
                          >
                            já existe
                          </Badge>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Opções de duplicação */}
          <div className="space-y-2.5 pt-2 border-t">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <Checkbox
                checked={skipDuplicates}
                onCheckedChange={(v) => setSkipDuplicates(v === true)}
              />
              <span className="text-sm">
                Pular automaticamente destinos que já tenham esta mesma pergunta
              </span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <Checkbox
                checked={createActive}
                onCheckedChange={(v) => setCreateActive(v === true)}
              />
              <span className="text-sm font-medium">
                Já criar cópias ativas e visíveis no site
              </span>
            </label>
          </div>
        </div>

        <DialogFooter className="border-t pt-4 gap-2 sm:justify-between">
          <div className="text-xs text-muted-foreground self-center">
            {selectedTargets.length > 0 ? (
              <>
                Serão criadas <strong>{plannedSummary.toCreate}</strong>{" "}
                {plannedSummary.toCreate === 1 ? "cópia" : "cópias"}
                {plannedSummary.skipped > 0 && ` (${plannedSummary.skipped} ignorada(s))`}
              </>
            ) : (
              "Escolha os destinos acima para duplicar"
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDuplicating}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={isDuplicating || selectedTargets.length === 0 || plannedSummary.toCreate === 0}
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
                  Duplicar ({plannedSummary.toCreate})
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
