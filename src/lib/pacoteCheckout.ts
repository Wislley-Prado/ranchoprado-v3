import { supabase } from "@/integrations/supabase/client";

export interface PacoteCheckoutConfig {
  checkout_url: string | null;
  checkout_texto_botao: string | null;
  checkout_nova_aba: boolean;
  whatsapp_ativo: boolean;
  whatsapp_url: string | null;
  whatsapp_texto_botao: string | null;
  mensagem_whatsapp: string | null;
}

export const DEFAULT_PACOTE_CHECKOUT_CONFIG: PacoteCheckoutConfig = {
  checkout_url: null,
  checkout_texto_botao: "Garantir Minha Vaga",
  checkout_nova_aba: true,
  whatsapp_ativo: true,
  whatsapp_url: null,
  whatsapp_texto_botao: "Tirar Dúvidas no WhatsApp",
  mensagem_whatsapp: null,
};

export const PACOTE_WHATSAPP_MESSAGE_TEMPLATES = [
  {
    label: "Tirar dúvidas",
    text: 'Olá! Gostaria de saber mais informações sobre o pacote "{pacote}".',
  },
  {
    label: "Reservar agora",
    text: 'Olá! Quero garantir minha vaga no pacote "{pacote}". Quais datas estão disponíveis?',
  },
  {
    label: "Grupo personalizado",
    text: 'Olá! Gostaria de um orçamento para meu grupo no pacote "{pacote}".',
  },
  {
    label: "Formas de pagamento",
    text: 'Olá! Tenho interesse no pacote "{pacote}" e gostaria de saber as formas de pagamento.',
  },
];

const CONFIG_KEY_PREFIX = "pacote_checkout:";
const CONFIG_TIPO = "pacote_checkout";
const FALLBACK_WHATSAPP_NUMBER = "5538988320108";

export function normalizeOptionalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function isValidOptionalHttpUrl(raw?: string | null): boolean {
  if (!raw || !raw.trim()) return true;
  try {
    const candidate = normalizeOptionalUrl(raw);
    if (!candidate) return true;
    const parsed = new URL(candidate);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function formatWhatsAppPhone(
  pacotePhone?: string | null,
  sitePhone?: string | null
): string {
  const raw = pacotePhone?.trim() || sitePhone?.trim() || FALLBACK_WHATSAPP_NUMBER;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return FALLBACK_WHATSAPP_NUMBER;
  if (digits.startsWith("55") && digits.length >= 12) return digits;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export function buildPacoteWhatsAppLink(params: {
  pacoteNome: string;
  telefonePacote?: string | null;
  telefoneSite?: string | null;
  whatsappUrl?: string | null;
  mensagem?: string | null;
  intent?: "reserve" | "question";
}): string {
  const directUrl = normalizeOptionalUrl(params.whatsappUrl);
  if (directUrl) {
    return directUrl;
  }

  const phone = formatWhatsAppPhone(params.telefonePacote, params.telefoneSite);
  const nome = params.pacoteNome || "Pacote Rancho Prado";

  const rawMessage = params.mensagem?.trim()
    ? params.mensagem.trim().replace(/\{pacote\}/gi, nome)
    : params.intent === "reserve"
    ? `Olá! Quero garantir minha vaga no pacote "${nome}".`
    : `Olá! Gostaria de saber mais informações sobre o pacote "${nome}".`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(rawMessage)}`;
}

export function isMissingCheckoutColumnsError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string; details?: string; hint?: string };
  const combined = `${err.code || ""} ${err.message || ""} ${err.details || ""} ${err.hint || ""}`.toLowerCase();
  return (
    (combined.includes("checkout_url") ||
      combined.includes("checkout_texto_botao") ||
      combined.includes("checkout_nova_aba") ||
      combined.includes("whatsapp_ativo") ||
      combined.includes("whatsapp_url") ||
      combined.includes("whatsapp_texto_botao") ||
      combined.includes("mensagem_whatsapp")) &&
    (combined.includes("schema cache") ||
      combined.includes("does not exist") ||
      combined.includes("pgrst204") ||
      combined.includes("42703"))
  );
}

export async function savePacoteCheckoutFallback(
  pacoteId: string,
  config: PacoteCheckoutConfig
): Promise<void> {
  const chave = `${CONFIG_KEY_PREFIX}${pacoteId}`;
  const valor = JSON.stringify(config);

  const { data: existing } = await supabase
    .from("configuracoes")
    .select("id")
    .eq("chave", chave)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from("configuracoes")
      .update({
        valor,
        tipo: CONFIG_TIPO,
        descricao: "Configurações de Checkout e WhatsApp do pacote",
      })
      .eq("id", existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("configuracoes").insert({
      chave,
      valor,
      tipo: CONFIG_TIPO,
      descricao: "Configurações de Checkout e WhatsApp do pacote",
    });
    if (error) throw error;
  }
}

function parseCheckoutJson(raw?: string | null): Partial<PacoteCheckoutConfig> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as Partial<PacoteCheckoutConfig>;
  } catch {
    return null;
  }
}

export async function fetchPacoteCheckoutFallback(
  pacoteId: string
): Promise<Partial<PacoteCheckoutConfig> | null> {
  try {
    const { data, error } = await supabase
      .from("configuracoes")
      .select("valor")
      .eq("chave", `${CONFIG_KEY_PREFIX}${pacoteId}`)
      .maybeSingle();

    if (error || !data?.valor) return null;
    return parseCheckoutJson(data.valor);
  } catch {
    return null;
  }
}

export async function fetchPacoteCheckoutMap(): Promise<
  Record<string, Partial<PacoteCheckoutConfig>>
> {
  try {
    const { data, error } = await supabase
      .from("configuracoes")
      .select("chave, valor")
      .eq("tipo", CONFIG_TIPO);

    if (error || !Array.isArray(data)) return {};

    const map: Record<string, Partial<PacoteCheckoutConfig>> = {};
    for (const row of data) {
      if (row.chave?.startsWith(CONFIG_KEY_PREFIX)) {
        const parsed = parseCheckoutJson(row.valor);
        if (parsed) {
          map[row.chave.slice(CONFIG_KEY_PREFIX.length)] = parsed;
        }
      }
    }
    return map;
  } catch {
    return {};
  }
}

export function resolvePacoteCheckoutConfig(
  row: Record<string, any> | null | undefined,
  fallback?: Partial<PacoteCheckoutConfig> | null
): PacoteCheckoutConfig {
  const hasNative = (key: keyof PacoteCheckoutConfig) =>
    row != null && row[key] !== undefined && row[key] !== null && row[key] !== "";

  return {
    checkout_url: normalizeOptionalUrl(
      hasNative("checkout_url") ? row?.checkout_url : fallback?.checkout_url
    ),
    checkout_texto_botao:
      (hasNative("checkout_texto_botao")
        ? String(row?.checkout_texto_botao).trim()
        : fallback?.checkout_texto_botao?.trim()) ||
      DEFAULT_PACOTE_CHECKOUT_CONFIG.checkout_texto_botao,
    checkout_nova_aba:
      typeof row?.checkout_nova_aba === "boolean"
        ? row.checkout_nova_aba
        : typeof fallback?.checkout_nova_aba === "boolean"
        ? fallback.checkout_nova_aba
        : true,
    whatsapp_ativo:
      typeof row?.whatsapp_ativo === "boolean"
        ? row.whatsapp_ativo
        : typeof fallback?.whatsapp_ativo === "boolean"
        ? fallback.whatsapp_ativo
        : true,
    whatsapp_url: normalizeOptionalUrl(
      hasNative("whatsapp_url") ? row?.whatsapp_url : fallback?.whatsapp_url
    ),
    whatsapp_texto_botao:
      (hasNative("whatsapp_texto_botao")
        ? String(row?.whatsapp_texto_botao).trim()
        : fallback?.whatsapp_texto_botao?.trim()) ||
      DEFAULT_PACOTE_CHECKOUT_CONFIG.whatsapp_texto_botao,
    mensagem_whatsapp:
      (hasNative("mensagem_whatsapp")
        ? String(row?.mensagem_whatsapp).trim()
        : fallback?.mensagem_whatsapp?.trim()) || null,
  };
}
