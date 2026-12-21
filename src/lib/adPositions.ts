export type AdPosition =
  | 'topo'
  | 'meio'
  | 'rodape'
  | 'sidebar'
  | 'final_todas_paginas'
  | 'final_ranchos'
  | 'final_represa'
  | 'final_calendario_lunar'
  | 'final_previsao_tempo'
  | 'final_pacotes'
  | 'final_blog'
  | 'final_post_blog'
  | 'final_rancho_detalhes'
  | 'final_pacote_detalhes';

export interface AdPositionOption {
  value: AdPosition;
  label: string;
  group: 'Home e Geral' | 'Final de Cada Página';
}

export const AD_POSITIONS: AdPositionOption[] = [
  { value: 'topo', label: 'Home — Topo', group: 'Home e Geral' },
  { value: 'meio', label: 'Home — Meio', group: 'Home e Geral' },
  { value: 'rodape', label: 'Home — Final da Página (Rodapé)', group: 'Home e Geral' },
  { value: 'sidebar', label: 'Lateral (Sidebar)', group: 'Home e Geral' },
  { value: 'final_todas_paginas', label: 'Final de TODAS as Páginas (Global)', group: 'Final de Cada Página' },
  { value: 'final_ranchos', label: 'Final da página: Ranchos (/ranchos)', group: 'Final de Cada Página' },
  { value: 'final_represa', label: 'Final da página: Nível da Represa (/nivel-da-represa)', group: 'Final de Cada Página' },
  { value: 'final_calendario_lunar', label: 'Final da página: Calendário Lunar (/calendario-lunar)', group: 'Final de Cada Página' },
  { value: 'final_previsao_tempo', label: 'Final da página: Previsão do Tempo (/previsao-do-tempo)', group: 'Final de Cada Página' },
  { value: 'final_pacotes', label: 'Final da página: Pacotes (/pacotes)', group: 'Final de Cada Página' },
  { value: 'final_blog', label: 'Final da página: Blog (/blog)', group: 'Final de Cada Página' },
  { value: 'final_post_blog', label: 'Final da página: Post do Blog (/blog/:slug)', group: 'Final de Cada Página' },
  { value: 'final_rancho_detalhes', label: 'Final da página: Detalhes do Rancho', group: 'Final de Cada Página' },
  { value: 'final_pacote_detalhes', label: 'Final da página: Detalhes do Pacote', group: 'Final de Cada Página' },
];

export const AD_POSITION_LABELS: Record<string, string> = Object.fromEntries(
  AD_POSITIONS.map((p) => [p.value, p.label])
);

export const getAdPositionLabel = (posicao: string): string =>
  AD_POSITION_LABELS[posicao] || posicao;

export const PAGE_BOTTOM_POSITIONS = new Set<string>([
  'rodape',
  'final_ranchos',
  'final_represa',
  'final_calendario_lunar',
  'final_previsao_tempo',
  'final_pacotes',
  'final_blog',
  'final_post_blog',
  'final_rancho_detalhes',
  'final_pacote_detalhes',
]);
