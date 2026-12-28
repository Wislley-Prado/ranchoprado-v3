import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { TTL } from "@/lib/cacheService";

const CONFIG_KEY = "faq_home_visivel";
const CONFIG_TIPO = "faq_config";

export async function fetchShowFaqOnHome(): Promise<boolean> {
  const { data, error } = await supabase
    .from("configuracoes")
    .select("valor")
    .eq("chave", CONFIG_KEY)
    .maybeSingle();

  if (error || !data?.valor) {
    return true;
  }

  return data.valor !== "false";
}

export async function saveShowFaqOnHome(visible: boolean): Promise<void> {
  const valor = visible ? "true" : "false";

  const { data: existing } = await supabase
    .from("configuracoes")
    .select("id")
    .eq("chave", CONFIG_KEY)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from("configuracoes")
      .update({
        valor,
        tipo: CONFIG_TIPO,
        descricao: "Controla se a seção de FAQs Globais aparece na página principal (Home)",
      })
      .eq("id", existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("configuracoes").insert({
      chave: CONFIG_KEY,
      valor,
      tipo: CONFIG_TIPO,
      descricao: "Controla se a seção de FAQs Globais aparece na página principal (Home)",
    });
    if (error) throw error;
  }
}

export function useShowFaqOnHome() {
  return useQuery(["faq-home-visible"], fetchShowFaqOnHome, {
    staleTime: 60 * 1000,
    cacheTime: TTL.STATIC,
    refetchOnWindowFocus: true,
    refetchOnMount: "always",
    placeholderData: true,
  });
}
