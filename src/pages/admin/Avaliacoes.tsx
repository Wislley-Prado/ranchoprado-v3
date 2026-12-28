import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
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
import { Star, Check, X, MessageSquare, Pencil, Trash2, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function Avaliacoes() {
  const queryClient = useQueryClient();
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [editingResponseId, setEditingResponseId] = useState<Record<string, boolean>>({});
  const [deleteReplyId, setDeleteReplyId] = useState<string | null>(null);

  const { data: avaliacoes, isLoading } = useQuery({
    queryKey: ["admin-avaliacoes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("avaliacoes")
        .select(`
          *,
          ranchos!inner (nome)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as any[];
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Record<string, any>;
      successMessage?: string;
    }) => {
      const { error } = await supabase
        .from("avaliacoes")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-avaliacoes"] });
      queryClient.invalidateQueries({ queryKey: ["avaliacoes"] });
      toast.success(variables.successMessage || "Avaliação atualizada com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao atualizar avaliação");
    },
  });

  const handleVerificar = (id: string) => {
    updateMutation.mutate({
      id,
      updates: { verificado: true },
      successMessage: "Avaliação aprovada com sucesso!",
    });
  };

  const handleRejeitar = (id: string) => {
    if (confirm("Deseja realmente rejeitar esta avaliação?")) {
      updateMutation.mutate({
        id,
        updates: { verificado: false },
        successMessage: "Avaliação marcada como pendente/rejeitada.",
      });
    }
  };

  const openResponseEditor = (id: string, currentReply?: string | null) => {
    setRespostas((prev) => ({ ...prev, [id]: currentReply || "" }));
    setEditingResponseId((prev) => ({ ...prev, [id]: true }));
  };

  const closeResponseEditor = (id: string) => {
    setEditingResponseId((prev) => ({ ...prev, [id]: false }));
  };

  const handleSalvarResposta = (id: string, isEdit: boolean) => {
    const resposta = respostas[id]?.trim();
    if (!resposta) {
      toast.error("Digite uma resposta antes de salvar");
      return;
    }

    updateMutation.mutate(
      {
        id,
        updates: { resposta_admin: resposta },
        successMessage: isEdit
          ? "Resposta atualizada com sucesso!"
          : "Resposta enviada com sucesso!",
      },
      {
        onSuccess: () => {
          setRespostas((prev) => ({ ...prev, [id]: "" }));
          setEditingResponseId((prev) => ({ ...prev, [id]: false }));
        },
      }
    );
  };

  const handleConfirmDeleteReply = () => {
    if (!deleteReplyId) return;
    const targetId = deleteReplyId;
    setDeleteReplyId(null);

    updateMutation.mutate(
      {
        id: targetId,
        updates: { resposta_admin: null },
        successMessage: "Resposta removida com sucesso!",
      },
      {
        onSuccess: () => {
          setRespostas((prev) => ({ ...prev, [targetId]: "" }));
          setEditingResponseId((prev) => ({ ...prev, [targetId]: false }));
        },
      }
    );
  };

  if (isLoading) {
    return <div>Carregando...</div>;
  }

  const pendentes = avaliacoes?.filter((a) => !a.verificado) || [];
  const verificadas = avaliacoes?.filter((a) => a.verificado) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Avaliações</h1>
        <p className="text-muted-foreground">
          Gerencie, aprove, responda e edite suas respostas nas avaliações dos ranchos
        </p>
      </div>

      {pendentes.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Pendentes de aprovação</h2>
          {pendentes.map((avaliacao) => (
            <Card key={avaliacao.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{avaliacao.nome_usuario}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {avaliacao.ranchos?.nome}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(avaliacao.created_at), {
                        addSuffix: true,
                        locale: ptBR,
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < avaliacao.nota
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-muted"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm whitespace-pre-line">{avaliacao.comentario}</p>
                <p className="text-xs text-muted-foreground">Email: {avaliacao.email}</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleVerificar(avaliacao.id)}
                    disabled={updateMutation.isLoading}
                  >
                    <Check className="h-4 w-4 mr-1" />
                    Aprovar
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleRejeitar(avaliacao.id)}
                    disabled={updateMutation.isLoading}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Rejeitar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Avaliações aprovadas</h2>
        {verificadas.length === 0 ? (
          <p className="text-muted-foreground">Nenhuma avaliação aprovada ainda.</p>
        ) : (
          verificadas.map((avaliacao) => {
            const isEditing = Boolean(editingResponseId[avaliacao.id]);
            const hasReply = Boolean(avaliacao.resposta_admin);

            return (
              <Card key={avaliacao.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-lg">{avaliacao.nome_usuario}</CardTitle>
                        <Badge variant="secondary">Aprovada</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {avaliacao.ranchos?.nome}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(avaliacao.created_at), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < avaliacao.nota
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm whitespace-pre-line">{avaliacao.comentario}</p>

                  {isEditing ? (
                    <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                      <p className="text-xs font-semibold text-muted-foreground">
                        {hasReply ? "Editar sua resposta" : "Nova resposta"}
                      </p>
                      <Textarea
                        placeholder="Digite sua resposta..."
                        value={respostas[avaliacao.id] ?? ""}
                        onChange={(e) =>
                          setRespostas((prev) => ({
                            ...prev,
                            [avaliacao.id]: e.target.value,
                          }))
                        }
                        className="min-h-[96px] bg-background"
                        autoFocus
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleSalvarResposta(avaliacao.id, hasReply)}
                          disabled={updateMutation.isLoading}
                        >
                          {updateMutation.isLoading ? (
                            <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4 mr-1.5" />
                          )}
                          {hasReply ? "Salvar alteração" : "Enviar resposta"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={updateMutation.isLoading}
                          onClick={() => closeResponseEditor(avaliacao.id)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  ) : hasReply ? (
                    <div className="bg-muted p-3 rounded-lg space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-muted-foreground">
                          Sua resposta
                        </p>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs gap-1"
                            disabled={updateMutation.isLoading}
                            onClick={() =>
                              openResponseEditor(avaliacao.id, avaliacao.resposta_admin)
                            }
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs gap-1 text-destructive hover:text-destructive"
                            disabled={updateMutation.isLoading}
                            onClick={() => setDeleteReplyId(avaliacao.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remover
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm whitespace-pre-line">
                        {avaliacao.resposta_admin}
                      </p>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openResponseEditor(avaliacao.id, "")}
                    >
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Responder
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <AlertDialog
        open={Boolean(deleteReplyId)}
        onOpenChange={(open) => !open && setDeleteReplyId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover resposta?</AlertDialogTitle>
            <AlertDialogDescription>
              A resposta do administrador será removida desta avaliação. Você poderá
              escrever uma nova resposta depois se quiser.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteReply}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover resposta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
