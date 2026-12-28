import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Globe, Home, Package, Loader2, CheckSquare } from "lucide-react";
import { invalidateCacheByPrefix } from "@/lib/cacheService";
import { useQueryClient } from "@tanstack/react-query";

const formSchema = z.object({
  pergunta: z.string().min(10, "A pergunta deve ter pelo menos 10 caracteres"),
  resposta: z.string().min(20, "A resposta deve ter pelo menos 20 caracteres"),
  ordem: z.number().min(0, "A ordem deve ser um número positivo"),
  ativo: z.boolean().default(true),
  tipo: z.enum(["global", "pacote", "rancho"]).default("global"),
  pacote_id: z.string().optional().nullable(),
  rancho_id: z.string().optional().nullable(),
});

type FormData = z.infer<typeof formSchema>;
type TargetKey = "global" | `rancho:${string}` | `pacote:${string}`;

interface FAQFormProps {
  initialData?: {
    id: string;
    pergunta: string;
    resposta: string;
    ordem: number;
    ativo: boolean;
    pacote_id?: string | null;
    rancho_id?: string | null;
  };
}

export const FAQForm = ({ initialData }: FAQFormProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditing = !!initialData;

  const [pacotes, setPacotes] = useState<Array<{ id: string; nome: string; ativo: boolean }>>([]);
  const [ranchos, setRanchos] = useState<Array<{ id: string; nome: string; disponivel: boolean }>>(
    []
  );
  const [selectedTargets, setSelectedTargets] = useState<TargetKey[]>(["global"]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadDestinations = async () => {
      const [{ data: pacotesData }, { data: ranchosData }] = await Promise.all([
        supabase.from("pacotes").select("id, nome, ativo").order("nome"),
        supabase.from("ranchos").select("id, nome, disponivel").order("nome"),
      ]);
      setPacotes(pacotesData || []);
      setRanchos(ranchosData || []);
    };
    loadDestinations();
  }, []);

  const getTipo = () => {
    if (initialData?.pacote_id) return "pacote";
    if (initialData?.rancho_id) return "rancho";
    return "global";
  };

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: initialData
      ? {
          ...initialData,
          tipo: getTipo(),
        }
      : {
          pergunta: "",
          resposta: "",
          ordem: 0,
          ativo: true,
          tipo: "global",
          pacote_id: null,
          rancho_id: null,
        },
  });

  const toggleTarget = (key: TargetKey) => {
    setSelectedTargets((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      if (isEditing) {
        if (data.tipo === "pacote" && !data.pacote_id) {
          toast.error("Selecione o pacote de destino.");
          setIsSubmitting(false);
          return;
        }
        if (data.tipo === "rancho" && !data.rancho_id) {
          toast.error("Selecione o rancho de destino.");
          setIsSubmitting(false);
          return;
        }

        const faqData = {
          pergunta: data.pergunta.trim(),
          resposta: data.resposta.trim(),
          ordem: data.ordem,
          ativo: data.ativo,
          pacote_id: data.tipo === "pacote" ? data.pacote_id : null,
          rancho_id: data.tipo === "rancho" ? data.rancho_id : null,
        };

        const { error } = await supabase
          .from("faqs")
          .update(faqData)
          .eq("id", initialData.id);

        if (error) throw error;
        toast.success("FAQ atualizado com sucesso!");
      } else {
        if (selectedTargets.length === 0) {
          toast.error("Selecione pelo menos um local onde exibir este FAQ.");
          setIsSubmitting(false);
          return;
        }

        const rows = selectedTargets.map((target) => ({
          pergunta: data.pergunta.trim(),
          resposta: data.resposta.trim(),
          ordem: data.ordem,
          ativo: data.ativo,
          rancho_id: target.startsWith("rancho:") ? target.slice(7) : null,
          pacote_id: target.startsWith("pacote:") ? target.slice(7) : null,
        }));

        const { error } = await supabase.from("faqs").insert(rows);
        if (error) throw error;

        toast.success(
          rows.length === 1
            ? "FAQ criado com sucesso!"
            : `FAQ criado em ${rows.length} locais com sucesso!`
        );
      }

      invalidateCacheByPrefix("faqs");
      invalidateCacheByPrefix("faq_");
      queryClient.invalidateQueries({ queryKey: ["faqs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-faqs"] });
      queryClient.invalidateQueries({ queryKey: ["faq-estatisticas"] });
      navigate("/admin/faqs");
    } catch (error) {
      console.error("Erro ao salvar FAQ:", error);
      toast.error("Erro ao salvar FAQ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="pergunta"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Pergunta</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Digite a pergunta frequente" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="resposta"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Resposta</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Digite a resposta detalhada"
                  rows={5}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {isEditing ? (
          <>
            <FormField
              control={form.control}
              name="tipo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Onde Exibir</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="global">Global (Home / Geral)</SelectItem>
                      <SelectItem value="pacote">Pacote Específico</SelectItem>
                      <SelectItem value="rancho">Rancho / Pousada Específico</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Para replicar esta pergunta em vários locais ao mesmo tempo, use o botão{" "}
                    <strong>Duplicar</strong> na listagem de FAQs.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.watch("tipo") === "pacote" && (
              <FormField
                control={form.control}
                name="pacote_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Selecione o Pacote</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha um pacote" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {pacotes.map((pacote) => (
                          <SelectItem key={pacote.id} value={pacote.id}>
                            {pacote.nome}
                            {!pacote.ativo ? " (Inativo)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {form.watch("tipo") === "rancho" && (
              <FormField
                control={form.control}
                name="rancho_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Selecione o Rancho / Pousada</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha um rancho" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ranchos.map((rancho) => (
                          <SelectItem key={rancho.id} value={rancho.id}>
                            {rancho.nome}
                            {!rancho.disponivel ? " (Pausado)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </>
        ) : (
          <div className="rounded-xl border p-4 space-y-4 bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label className="text-base font-semibold">
                  Onde exibir este FAQ (1 ou vários locais)
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Marque quantos ranchos, pousadas, pacotes ou Global quiser — criamos todos de uma vez.
                </p>
              </div>
              <Badge variant="secondary">
                {selectedTargets.length}{" "}
                {selectedTargets.length === 1 ? "local selecionado" : "locais selecionados"}
              </Badge>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setSelectedTargets((prev) =>
                    Array.from(new Set([...prev, ...ranchos.map((r) => `rancho:${r.id}` as TargetKey)]))
                  )
                }
              >
                <Home className="w-3.5 h-3.5 mr-1.5" />
                Todos os Ranchos
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setSelectedTargets((prev) =>
                    Array.from(new Set([...prev, ...pacotes.map((p) => `pacote:${p.id}` as TargetKey)]))
                  )
                }
              >
                <Package className="w-3.5 h-3.5 mr-1.5" />
                Todos os Pacotes
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setSelectedTargets([
                    "global",
                    ...ranchos.map((r) => `rancho:${r.id}` as TargetKey),
                    ...pacotes.map((p) => `pacote:${p.id}` as TargetKey),
                  ])
                }
              >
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
                  Limpar
                </Button>
              )}
            </div>

            {/* Global */}
            <div className="space-y-1.5">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Geral
              </Label>
              <label
                className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                  selectedTargets.includes("global")
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background hover:bg-muted/40"
                }`}
              >
                <Checkbox
                  checked={selectedTargets.includes("global")}
                  onCheckedChange={() => toggleTarget("global")}
                />
                <span className="text-sm">
                  <strong>Global</strong> — Página inicial e fallback geral de ranchos
                </span>
              </label>
            </div>

            {/* Ranchos / Pousadas */}
            {ranchos.length > 0 && (
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5" />
                  Ranchos / Pousadas ({ranchos.length})
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ranchos.map((rancho) => {
                    const key: TargetKey = `rancho:${rancho.id}`;
                    const checked = selectedTargets.includes(key);
                    return (
                      <label
                        key={rancho.id}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? "border-primary bg-primary/5"
                            : "border-border bg-background hover:bg-muted/40"
                        }`}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleTarget(key)}
                        />
                        <span className="text-sm flex-1 truncate">{rancho.nome}</span>
                        {!rancho.disponivel && (
                          <Badge variant="secondary" className="text-[10px]">
                            pausado
                          </Badge>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pacotes */}
            {pacotes.length > 0 && (
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  Pacotes ({pacotes.length})
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pacotes.map((pacote) => {
                    const key: TargetKey = `pacote:${pacote.id}`;
                    const checked = selectedTargets.includes(key);
                    return (
                      <label
                        key={pacote.id}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? "border-primary bg-primary/5"
                            : "border-border bg-background hover:bg-muted/40"
                        }`}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleTarget(key)}
                        />
                        <span className="text-sm flex-1 truncate">{pacote.nome}</span>
                        {!pacote.ativo && (
                          <Badge variant="secondary" className="text-[10px]">
                            inativo
                          </Badge>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <FormField
          control={form.control}
          name="ordem"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ordem de Exibição</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  {...field}
                  onChange={(e) => field.onChange(parseInt(e.target.value, 10) || 0)}
                />
              </FormControl>
              <FormDescription>
                Ordem em que a pergunta aparecerá na lista (menor = primeiro)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="ativo"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <FormLabel className="text-base">Ativo</FormLabel>
                <FormDescription>
                  FAQ visível para os visitantes do site
                </FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <div className="flex gap-4">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : isEditing ? (
              "Atualizar FAQ"
            ) : selectedTargets.length > 1 ? (
              `Criar FAQ em ${selectedTargets.length} locais`
            ) : (
              "Criar FAQ"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => navigate("/admin/faqs")}
          >
            Cancelar
          </Button>
        </div>
      </form>
    </Form>
  );
};
