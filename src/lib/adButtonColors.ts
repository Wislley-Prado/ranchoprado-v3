import type { CSSProperties } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface AdCtaColorPreset {
  name: string;
  hex: string;
  badge: string;
  description: string;
}

/**
 * Paleta de cores de alta conversão para botões CTA de anúncios patrocinados.
 */
export const AD_CTA_COLOR_PRESETS: AdCtaColorPreset[] = [
  {
    name: 'Verde Conversão',
    hex: '#16A34A',
    badge: 'Alta conversão',
    description: 'Ideal para WhatsApp, ofertas e ações positivas',
  },
  {
    name: 'Laranja Ação',
    hex: '#EA580C',
    badge: 'Mais cliques',
    description: 'Alto destaque visual com senso de urgência equilibrado',
  },
  {
    name: 'Amarelo Ouro',
    hex: '#F59E0B',
    badge: 'Destaque',
    description: 'Chama atenção imediata sobre banners e fotos escuras',
  },
  {
    name: 'Vermelho Oferta',
    hex: '#DC2626',
    badge: 'Urgência',
    description: 'Excelente para promoções relâmpago e descontos limitados',
  },
  {
    name: 'Azul Confiança',
    hex: '#2563EB',
    badge: 'Confiança',
    description: 'Transmite credibilidade para serviços e links institucionais',
  },
  {
    name: 'Roxo Exclusivo',
    hex: '#7C3AED',
    badge: 'Lançamento',
    description: 'Destaca novidades, produtos exclusivos e eventos',
  },
  {
    name: 'Preto Premium',
    hex: '#111827',
    badge: 'Sofisticado',
    description: 'Alto contraste elegante para cards com fundo claro',
  },
];

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const CONFIG_KEY_PREFIX = 'anuncio_cor_botao:';
const CONFIG_TIPO = 'anuncio_cta';

export function isValidHexColor(value?: string | null): value is string {
  return typeof value === 'string' && HEX_COLOR_REGEX.test(value.trim());
}

export function normalizeHexColor(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return HEX_COLOR_REGEX.test(withHash) ? withHash.toUpperCase() : null;
}

/**
 * Calcula a cor de texto com melhor contraste WCAG (branco ou grafite escuro)
 * para servir de fallback estático quando contrast-color() não é suportado.
 */
export function getContrastingTextColor(hex: string): '#FFFFFF' | '#111827' {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return '#FFFFFF';

  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.17913 ? '#111827' : '#FFFFFF';
}

export function getAdCtaButtonStyle(corBotao?: string | null): CSSProperties | undefined {
  const normalized = normalizeHexColor(corBotao);
  if (!normalized) return undefined;

  return {
    ['--ad-cta-bg' as string]: normalized,
    ['--ad-cta-fg' as string]: getContrastingTextColor(normalized),
  };
}

/**
 * Detecta erro do PostgREST quando a coluna cor_botao ainda não foi criada na tabela anuncios.
 */
export function isMissingCorBotaoColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string; details?: string; hint?: string };
  const combined = `${err.code || ''} ${err.message || ''} ${err.details || ''} ${err.hint || ''}`.toLowerCase();
  return (
    combined.includes('cor_botao') &&
    (combined.includes('schema cache') ||
      combined.includes('does not exist') ||
      combined.includes('pgrst204') ||
      combined.includes('42703'))
  );
}

/**
 * Salva ou remove a cor personalizada na tabela configuracoes como fallback sem downtime
 * enquanto a coluna cor_botao não existir no banco.
 */
export async function saveAnuncioButtonColorFallback(
  anuncioId: string,
  corBotao: string | null
): Promise<void> {
  const chave = `${CONFIG_KEY_PREFIX}${anuncioId}`;
  const normalized = normalizeHexColor(corBotao);

  if (!normalized) {
    await supabase.from('configuracoes').delete().eq('chave', chave);
    return;
  }

  const { data: existing } = await supabase
    .from('configuracoes')
    .select('id')
    .eq('chave', chave)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from('configuracoes')
      .update({ valor: normalized, tipo: CONFIG_TIPO })
      .eq('id', existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('configuracoes').insert({
      chave,
      valor: normalized,
      tipo: CONFIG_TIPO,
      descricao: 'Cor personalizada do botão CTA do anúncio',
    });
    if (error) throw error;
  }
}

export async function deleteAnuncioButtonColorFallback(anuncioId: string): Promise<void> {
  try {
    await supabase
      .from('configuracoes')
      .delete()
      .eq('chave', `${CONFIG_KEY_PREFIX}${anuncioId}`);
  } catch {
    // Ignora falha silenciosamente na limpeza de fallback
  }
}

export async function fetchAnuncioButtonColorsMap(): Promise<Record<string, string>> {
  try {
    const { data, error } = await supabase
      .from('configuracoes')
      .select('chave, valor')
      .eq('tipo', CONFIG_TIPO);

    if (error || !Array.isArray(data)) return {};

    const map: Record<string, string> = {};
    for (const row of data) {
      if (row.chave?.startsWith(CONFIG_KEY_PREFIX) && isValidHexColor(row.valor)) {
        const anuncioId = row.chave.slice(CONFIG_KEY_PREFIX.length);
        map[anuncioId] = row.valor.toUpperCase();
      }
    }
    return map;
  } catch {
    return {};
  }
}

export async function fetchAnuncioButtonColorFallback(anuncioId: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('configuracoes')
      .select('valor')
      .eq('chave', `${CONFIG_KEY_PREFIX}${anuncioId}`)
      .maybeSingle();

    if (error || !data?.valor) return null;
    return normalizeHexColor(data.valor);
  } catch {
    return null;
  }
}
