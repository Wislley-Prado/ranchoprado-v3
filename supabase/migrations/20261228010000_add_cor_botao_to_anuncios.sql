-- Adiciona coluna opcional para cor personalizada do botão CTA em anúncios patrocinados
ALTER TABLE public.anuncios
  ADD COLUMN IF NOT EXISTS cor_botao text;

ALTER TABLE public.anuncios
  DROP CONSTRAINT IF EXISTS anuncios_cor_botao_hex_check;

ALTER TABLE public.anuncios
  ADD CONSTRAINT anuncios_cor_botao_hex_check
  CHECK (cor_botao IS NULL OR cor_botao ~ '^#[0-9A-Fa-f]{6}$');

NOTIFY pgrst, 'reload schema';
