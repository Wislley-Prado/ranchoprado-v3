-- Adiciona campos dedicados de Checkout e WhatsApp por pacote
ALTER TABLE public.pacotes
  ADD COLUMN IF NOT EXISTS checkout_url text,
  ADD COLUMN IF NOT EXISTS checkout_texto_botao text,
  ADD COLUMN IF NOT EXISTS checkout_nova_aba boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS whatsapp_ativo boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS whatsapp_url text,
  ADD COLUMN IF NOT EXISTS whatsapp_texto_botao text,
  ADD COLUMN IF NOT EXISTS mensagem_whatsapp text;

NOTIFY pgrst, 'reload schema';
