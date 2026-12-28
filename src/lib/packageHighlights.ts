import {
  Fish,
  Users,
  MapPin,
  Star,
  Shield,
  Anchor,
  Fuel,
  Home,
  Utensils,
  Waves,
  CheckCircle2,
  Headphones,
  CreditCard,
  Sun,
  Heart,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { invalidateCacheByPrefix, TTL } from "@/lib/cacheService";
import { useQuery } from "@tanstack/react-query";

export type PackageHighlightIconKey =
  | "fish"
  | "users"
  | "map-pin"
  | "headphones"
  | "anchor"
  | "fuel"
  | "home"
  | "utensils"
  | "waves"
  | "check-circle"
  | "credit-card"
  | "sun"
  | "heart"
  | "shield"
  | "star"
  | "sparkles";

export type PackageHighlightColorKey =
  | "rio-blue"
  | "water-green"
  | "sunset-orange"
  | "slate"
  | "emerald"
  | "blue"
  | "amber"
  | "rose"
  | "purple";

export interface PackageHighlightItem {
  id: string;
  title: string;
  description: string;
  icon: PackageHighlightIconKey;
  color: PackageHighlightColorKey;
}

export interface PackageHighlightsConfig {
  sectionTitle: string;
  visible: boolean;
  showOnHome: boolean;
  showOnPacotes: boolean;
  items: PackageHighlightItem[];
}

export const PACKAGE_HIGHLIGHT_ICONS: Array<{
  key: PackageHighlightIconKey;
  label: string;
  Icon: LucideIcon;
}> = [
  { key: "fish", label: "Peixe / Pesca", Icon: Fish },
  { key: "users", label: "Guia / Grupo", Icon: Users },
  { key: "map-pin", label: "Localização", Icon: MapPin },
  { key: "headphones", label: "Suporte", Icon: Headphones },
  { key: "anchor", label: "Barco", Icon: Anchor },
  { key: "fuel", label: "Combustível", Icon: Fuel },
  { key: "home", label: "Hospedagem", Icon: Home },
  { key: "utensils", label: "Alimentação", Icon: Utensils },
  { key: "waves", label: "Rio / Iscas", Icon: Waves },
  { key: "check-circle", label: "Garantia", Icon: CheckCircle2 },
  { key: "credit-card", label: "Pagamento", Icon: CreditCard },
  { key: "sun", label: "Lazer / Sol", Icon: Sun },
  { key: "heart", label: "Família", Icon: Heart },
  { key: "shield", label: "Seguro", Icon: Shield },
  { key: "star", label: "Estrela", Icon: Star },
  { key: "sparkles", label: "Destaque", Icon: Sparkles },
];

export const PACKAGE_HIGHLIGHT_COLORS: Array<{
  key: PackageHighlightColorKey;
  label: string;
  bgClass: string;
  swatchHex: string;
}> = [
  { key: "rio-blue", label: "Azul Rio", bgClass: "bg-rio-blue", swatchHex: "#12344D" },
  { key: "water-green", label: "Verde Mata", bgClass: "bg-water-green", swatchHex: "#355E3B" },
  { key: "sunset-orange", label: "Dourado", bgClass: "bg-sunset-orange", swatchHex: "#D4A017" },
  { key: "slate", label: "Grafite", bgClass: "bg-slate-600", swatchHex: "#475569" },
  { key: "emerald", label: "Verde Conversão", bgClass: "bg-emerald-600", swatchHex: "#059669" },
  { key: "blue", label: "Azul Royal", bgClass: "bg-blue-600", swatchHex: "#2563EB" },
  { key: "amber", label: "Laranja Ação", bgClass: "bg-orange-600", swatchHex: "#EA580C" },
  { key: "rose", label: "Vermelho", bgClass: "bg-rose-600", swatchHex: "#E11D48" },
  { key: "purple", label: "Roxo", bgClass: "bg-purple-600", swatchHex: "#7C3AED" },
];

/**
 * Biblioteca de diferenciais prontos para 1 clique no painel admin.
 */
export const PACKAGE_HIGHLIGHT_PRESETS: PackageHighlightItem[] = [
  {
    id: "equipamentos",
    title: "Equipamentos",
    description: "Varas, molinetes e acessórios",
    icon: "fish",
    color: "rio-blue",
  },
  {
    id: "guia-especializado",
    title: "Guia Especializado",
    description: "Conhecimento local",
    icon: "users",
    color: "water-green",
  },
  {
    id: "melhores-pontos",
    title: "Melhores Pontos",
    description: "Locais exclusivos",
    icon: "map-pin",
    color: "sunset-orange",
  },
  {
    id: "atendimento-local",
    title: "Suporte Local",
    description: "Atendimento direto no WhatsApp",
    icon: "headphones",
    color: "slate",
  },
  {
    id: "barco-motor",
    title: "Barco e Motor",
    description: "Embarcação equipada e pronta",
    icon: "anchor",
    color: "rio-blue",
  },
  {
    id: "combustivel",
    title: "Combustível Incluso",
    description: "Navegação sem custos extras",
    icon: "fuel",
    color: "amber",
  },
  {
    id: "hospedagem",
    title: "Hospedagem Completa",
    description: "Conforto à beira do rio",
    icon: "home",
    color: "emerald",
  },
  {
    id: "alimentacao",
    title: "Alimentação Inclusa",
    description: "Café da manhã e refeições",
    icon: "utensils",
    color: "sunset-orange",
  },
  {
    id: "iscas",
    title: "Iscas Selecionadas",
    description: "Iscas ideais para a região",
    icon: "waves",
    color: "blue",
  },
  {
    id: "reserva-garantida",
    title: "Reserva Garantida",
    description: "Agendamento simples e direto",
    icon: "check-circle",
    color: "emerald",
  },
  {
    id: "pagamento-facilitado",
    title: "Pagamento Facilitado",
    description: "PIX, cartão e parcelamento",
    icon: "credit-card",
    color: "purple",
  },
  {
    id: "estrutura-familiar",
    title: "Lazer em Família",
    description: "Estrutura completa para grupos",
    icon: "heart",
    color: "rose",
  },
  {
    id: "experiencia-unica",
    title: "Experiência Única",
    description: "Pesca no Velho Chico",
    icon: "sun",
    color: "amber",
  },
  {
    id: "seguro-total",
    title: "Seguro Total",
    description: "Cobertura completa",
    icon: "shield",
    color: "slate",
  },
];

export const DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG: PackageHighlightsConfig = {
  sectionTitle: "Todos os pacotes incluem",
  visible: true,
  showOnHome: true,
  showOnPacotes: true,
  items: [
    PACKAGE_HIGHLIGHT_PRESETS[0], // Equipamentos
    PACKAGE_HIGHLIGHT_PRESETS[1], // Guia Especializado
    PACKAGE_HIGHLIGHT_PRESETS[2], // Melhores Pontos
    PACKAGE_HIGHLIGHT_PRESETS[3], // Suporte Local (substitui Seguro Total por padrão)
  ],
};

const CONFIG_KEY = "pacotes_beneficios_bloco";
const CONFIG_TIPO = "pacotes_features";
const CACHE_KEY = "package_highlights_config";

export function getHighlightIconComponent(icon: PackageHighlightIconKey): LucideIcon {
  return PACKAGE_HIGHLIGHT_ICONS.find((i) => i.key === icon)?.Icon || Star;
}

export function getHighlightColorBgClass(color: PackageHighlightColorKey): string {
  return PACKAGE_HIGHLIGHT_COLORS.find((c) => c.key === color)?.bgClass || "bg-rio-blue";
}

function parseConfig(raw: string | null | undefined): PackageHighlightsConfig {
  if (!raw) return DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) {
      return DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG;
    }
    const validIconKeys = new Set(PACKAGE_HIGHLIGHT_ICONS.map((i) => i.key));
    const validColorKeys = new Set(PACKAGE_HIGHLIGHT_COLORS.map((c) => c.key));

    const items: PackageHighlightItem[] = parsed.items
      .filter((item: any) => item && typeof item.title === "string" && item.title.trim())
      .map((item: any, index: number) => ({
        id: typeof item.id === "string" && item.id ? item.id : `item-${index}`,
        title: item.title.trim(),
        description: typeof item.description === "string" ? item.description.trim() : "",
        icon: validIconKeys.has(item.icon) ? item.icon : "star",
        color: validColorKeys.has(item.color) ? item.color : "rio-blue",
      }));

    const legacyVisible = typeof parsed.visible === "boolean" ? parsed.visible : true;
    const showOnHome =
      typeof parsed.showOnHome === "boolean" ? parsed.showOnHome : legacyVisible;
    const showOnPacotes =
      typeof parsed.showOnPacotes === "boolean" ? parsed.showOnPacotes : legacyVisible;

    return {
      sectionTitle:
        typeof parsed.sectionTitle === "string" && parsed.sectionTitle.trim()
          ? parsed.sectionTitle.trim()
          : DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG.sectionTitle,
      visible: showOnHome || showOnPacotes,
      showOnHome,
      showOnPacotes,
      items,
    };
  } catch {
    return DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG;
  }
}

export async function fetchPackageHighlightsConfig(): Promise<PackageHighlightsConfig> {
  const { data, error } = await supabase
    .from("configuracoes")
    .select("valor")
    .eq("chave", CONFIG_KEY)
    .maybeSingle();

  if (error || !data?.valor) {
    return DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG;
  }

  return parseConfig(data.valor);
}

export async function savePackageHighlightsConfig(
  config: PackageHighlightsConfig
): Promise<void> {
  const serialized = JSON.stringify(config);

  const { data: existing } = await supabase
    .from("configuracoes")
    .select("id")
    .eq("chave", CONFIG_KEY)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from("configuracoes")
      .update({
        valor: serialized,
        tipo: CONFIG_TIPO,
        descricao: "Itens exibidos no bloco 'Todos os pacotes incluem' da Home",
      })
      .eq("id", existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("configuracoes").insert({
      chave: CONFIG_KEY,
      valor: serialized,
      tipo: CONFIG_TIPO,
      descricao: "Itens exibidos no bloco 'Todos os pacotes incluem' da Home",
    });
    if (error) throw error;
  }

  invalidateCacheByPrefix(CACHE_KEY);
}

export function usePackageHighlights() {
  return useQuery(["package-highlights"], fetchPackageHighlightsConfig, {
    staleTime: 60 * 1000,
    cacheTime: TTL.STATIC,
    refetchOnWindowFocus: true,
    refetchOnMount: "always",
    placeholderData: DEFAULT_PACKAGE_HIGHLIGHTS_CONFIG,
  });
}
