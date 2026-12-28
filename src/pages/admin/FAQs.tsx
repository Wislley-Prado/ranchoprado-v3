import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { FAQTable } from "@/components/admin/faq/FAQTable";
import { FAQFilters } from "@/components/admin/faq/FAQFilters";
import { FAQStats } from "@/components/admin/faq/FAQStats";
import type { DestinationItem, FAQAdminRecord } from "@/components/admin/faq/FAQDuplicateDialog";
import { useFAQEstatisticas, useInvalidateCache } from "@/hooks/useOptimizedData";
import { toast } from "sonner";

export default function FAQs() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [destinationFilter, setDestinationFilter] = useState("todos");
  const { invalidateAdminStats } = useInvalidateCache();

  // Buscar FAQs
  const { data: faqsData, isLoading: loadingFaqs, refetch: refetchFaqs } = useQuery({
    queryKey: ["admin-faqs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faqs")
        .select(`
          *,
          pacotes:pacote_id (nome),
          ranchos:rancho_id (nome)
        `)
        .order("ordem", { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  // Buscar todos os ranchos (inclusive pausados) para filtros e duplicação
  const { data: ranchos = [] } = useQuery({
    queryKey: ["admin-faq-ranchos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ranchos")
        .select("id, nome, disponivel")
        .order("nome", { ascending: true });
      if (error) throw error;
      return (data || []).map((r) => ({
        id: r.id,
        nome: r.nome,
        active: Boolean(r.disponivel),
      })) as DestinationItem[];
    },
  });

  // Buscar todos os pacotes (inclusive inativos) para filtros e duplicação
  const { data: pacotes = [] } = useQuery({
    queryKey: ["admin-faq-pacotes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pacotes")
        .select("id, nome, ativo")
        .order("nome", { ascending: true });
      if (error) throw error;
      return (data || []).map((p) => ({
        id: p.id,
        nome: p.nome,
        active: Boolean(p.ativo),
      })) as DestinationItem[];
    },
  });

  // Buscar estatísticas com cache de 1 hora
  const {
    data: statsData,
    isLoading: loadingStats,
    refetch: refetchStats,
    isFetching,
  } = useFAQEstatisticas();

  // Combinar FAQs com estatísticas
  const faqs = useMemo(() => {
    if (!faqsData) return [];

    return faqsData.map((faq) => {
      const stats = statsData?.find((s) => s.id === faq.id);
      return {
        ...faq,
        votos_stats: stats
          ? {
              total_votos: stats.total_votos || 0,
              votos_uteis: stats.votos_uteis || 0,
              votos_nao_uteis: stats.votos_nao_uteis || 0,
              taxa_utilidade: stats.taxa_utilidade || 0,
            }
          : undefined,
      };
    }) as FAQAdminRecord[];
  }, [faqsData, statsData]);

  // Calcular stats gerais
  const stats = useMemo(() => {
    if (!statsData || !faqs.length) return null;

    const totalFaqs = faqs.length;
    const totalVotos = statsData.reduce((acc, curr) => acc + (curr.total_votos || 0), 0);
    const taxaUtilidade =
      statsData.length > 0
        ? statsData.reduce((acc, curr) => acc + (curr.taxa_utilidade || 0), 0) / statsData.length
        : 0;

    const maisUteis = statsData
      .filter((e) => e.total_votos >= 5)
      .sort((a, b) => b.taxa_utilidade - a.taxa_utilidade)
      .slice(0, 3);

    const menosUteis = statsData
      .filter((e) => e.total_votos >= 5 && e.taxa_utilidade < 70)
      .sort((a, b) => a.taxa_utilidade - b.taxa_utilidade)
      .slice(0, 3);

    return {
      totalFaqs,
      totalVotos,
      taxaUtilidade,
      maisUteis,
      menosUteis,
    };
  }, [statsData, faqs]);

  // Filtrar FAQs
  const filteredFaqs = useMemo(() => {
    let filtered = [...faqs];

    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      filtered = filtered.filter(
        (faq) =>
          faq.pergunta.toLowerCase().includes(q) ||
          faq.resposta.toLowerCase().includes(q) ||
          (faq.ranchos?.nome || "").toLowerCase().includes(q) ||
          (faq.pacotes?.nome || "").toLowerCase().includes(q)
      );
    }

    if (statusFilter !== "todos") {
      const isActive = statusFilter === "ativo";
      filtered = filtered.filter((faq) => faq.ativo === isActive);
    }

    if (destinationFilter !== "todos") {
      if (destinationFilter === "global") {
        filtered = filtered.filter((faq) => !faq.rancho_id && !faq.pacote_id);
      } else if (destinationFilter === "ranchos_all") {
        filtered = filtered.filter((faq) => Boolean(faq.rancho_id));
      } else if (destinationFilter === "pacotes_all") {
        filtered = filtered.filter((faq) => Boolean(faq.pacote_id));
      } else if (destinationFilter.startsWith("rancho:")) {
        const ranchoId = destinationFilter.slice(7);
        filtered = filtered.filter((faq) => faq.rancho_id === ranchoId);
      } else if (destinationFilter.startsWith("pacote:")) {
        const pacoteId = destinationFilter.slice(7);
        filtered = filtered.filter((faq) => faq.pacote_id === pacoteId);
      }
    }

    return filtered;
  }, [faqs, searchTerm, statusFilter, destinationFilter]);

  const handleRefresh = async () => {
    invalidateAdminStats();
    await Promise.all([refetchFaqs(), refetchStats()]);
    toast.success("Dados atualizados!");
  };

  const handleUpdate = () => {
    refetchFaqs();
    refetchStats();
  };

  if (loadingFaqs || loadingStats) {
    return <div className="p-8">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Perguntas Frequentes (FAQs)</h1>
          <p className="text-muted-foreground mt-1">
            Crie, filtre e duplique FAQs em massa para ranchos, pousadas, pacotes e página inicial
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefresh} disabled={isFetching}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
          <Button onClick={() => navigate("/admin/faqs/novo")}>
            <Plus className="mr-2 h-4 w-4" />
            Novo FAQ
          </Button>
        </div>
      </div>

      {stats && <FAQStats stats={stats} />}

      <Card>
        <CardHeader className="space-y-4">
          <div>
            <CardTitle>Lista de FAQs</CardTitle>
            <CardDescription>
              Exibindo {filteredFaqs.length} de {faqs.length} pergunta(s) — clique em{" "}
              <strong>Duplicar</strong> ou marque várias perguntas para replicar de uma vez em outros ranchos, pacotes ou Global
            </CardDescription>
          </div>

          <FAQFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            destinationFilter={destinationFilter}
            onDestinationChange={setDestinationFilter}
            ranchos={ranchos}
            pacotes={pacotes}
          />
        </CardHeader>
        <CardContent>
          <FAQTable
            faqs={filteredFaqs}
            allFaqs={faqs}
            ranchos={ranchos}
            pacotes={pacotes}
            onUpdate={handleUpdate}
          />
        </CardContent>
      </Card>
    </div>
  );
}
