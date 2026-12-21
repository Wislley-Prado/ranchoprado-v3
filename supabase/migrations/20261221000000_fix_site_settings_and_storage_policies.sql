-- Consolidar colunas de branding/banners em site_settings, garantir registro singleton e completar policies de Storage

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS favicon_url text,
  ADD COLUMN IF NOT EXISTS og_image_url text,
  ADD COLUMN IF NOT EXISTS pwa_icon_url text,
  ADD COLUMN IF NOT EXISTS banner_blog_url text,
  ADD COLUMN IF NOT EXISTS banner_ranchos_url text,
  ADD COLUMN IF NOT EXISTS banner_pacotes_url text;

INSERT INTO public.site_settings (id)
VALUES ('00000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;

DROP VIEW IF EXISTS public.site_settings_public;

CREATE VIEW public.site_settings_public AS
SELECT
  id, created_at, updated_at,
  autor_avatar_url, copyright_text, email_contato,
  facebook_url, favicon_url, instagram_url,
  reserva_button_link, reserva_button_text,
  telefone_contato, tiktok_url, twitter_url,
  whatsapp_horario, whatsapp_instrucao, whatsapp_mensagem_padrao,
  whatsapp_numero, whatsapp_opcoes, whatsapp_saudacao, whatsapp_titulo,
  youtube_institucional_url, youtube_live_url, youtube_url, youtube_video_url,
  og_image_url, pwa_icon_url, logo_url,
  banner_blog_url, banner_ranchos_url, banner_pacotes_url
FROM public.site_settings;

GRANT SELECT ON public.site_settings_public TO anon, authenticated;

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('ranchos', 'ranchos', true),
  ('pacotes', 'pacotes', true),
  ('blog', 'blog', true),
  ('configuracoes', 'configuracoes', true),
  ('avaliacoes', 'avaliacoes', true),
  ('produtos', 'produtos', true),
  ('propriedades-venda', 'propriedades-venda', true),
  ('generated-media', 'generated-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Admins update configuracoes" ON storage.objects;
CREATE POLICY "Admins update configuracoes"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'configuracoes' AND public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (bucket_id = 'configuracoes' AND public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Admins delete configuracoes" ON storage.objects;
CREATE POLICY "Admins delete configuracoes"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'configuracoes' AND public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Admins delete avaliacoes" ON storage.objects;
CREATE POLICY "Admins delete avaliacoes"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avaliacoes' AND public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Admins upload propriedades-venda" ON storage.objects;
CREATE POLICY "Admins upload propriedades-venda"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'propriedades-venda' AND public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Admins update propriedades-venda" ON storage.objects;
CREATE POLICY "Admins update propriedades-venda"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'propriedades-venda' AND public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (bucket_id = 'propriedades-venda' AND public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Admins delete propriedades-venda" ON storage.objects;
CREATE POLICY "Admins delete propriedades-venda"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'propriedades-venda' AND public.has_role(auth.uid(), 'admin'::public.app_role));

-- Permitir admins gerenciarem public.configuracoes + trigger de sincronizacao com public.site_settings
DROP POLICY IF EXISTS "Admins podem gerenciar configuracoes" ON public.configuracoes;
CREATE POLICY "Admins podem gerenciar configuracoes"
ON public.configuracoes
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.sync_brand_image_to_site_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings_id uuid := '00000000-0000-0000-0000-000000000001';
BEGIN
  IF NEW.chave IN (
    'logo_url',
    'favicon_url',
    'og_image_url',
    'pwa_icon_url',
    'banner_blog_url',
    'banner_ranchos_url',
    'banner_pacotes_url'
  ) THEN
    INSERT INTO public.site_settings (id)
    VALUES (v_settings_id)
    ON CONFLICT (id) DO NOTHING;

    EXECUTE format(
      'UPDATE public.site_settings SET %I = $1, updated_at = now() WHERE id = $2',
      NEW.chave
    ) USING NEW.valor, v_settings_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_brand_image_to_site_settings ON public.configuracoes;
CREATE TRIGGER trg_sync_brand_image_to_site_settings
AFTER INSERT OR UPDATE ON public.configuracoes
FOR EACH ROW
EXECUTE FUNCTION public.sync_brand_image_to_site_settings();
