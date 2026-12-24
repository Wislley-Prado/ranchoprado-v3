-- Adiciona campos completos de perfil SEO (E-E-A-T) do autor/editor do blog
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS autor_cargo text DEFAULT 'Especialista em Pesca Esportiva & Turismo em Três Marias/MG';
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS autor_bio text DEFAULT '';
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS autor_site_url text DEFAULT 'https://pradoaqui.com.br';

CREATE OR REPLACE VIEW public.site_settings_public AS
SELECT
  site_settings.id,
  site_settings.created_at,
  site_settings.updated_at,
  site_settings.autor_avatar_url,
  site_settings.copyright_text,
  site_settings.email_contato,
  site_settings.facebook_url,
  site_settings.favicon_url,
  site_settings.instagram_url,
  site_settings.reserva_button_link,
  site_settings.reserva_button_text,
  site_settings.telefone_contato,
  site_settings.tiktok_url,
  site_settings.twitter_url,
  site_settings.whatsapp_horario,
  site_settings.whatsapp_instrucao,
  site_settings.whatsapp_mensagem_padrao,
  site_settings.whatsapp_numero,
  site_settings.whatsapp_opcoes,
  site_settings.whatsapp_saudacao,
  site_settings.whatsapp_titulo,
  site_settings.youtube_institucional_url,
  site_settings.youtube_live_url,
  site_settings.youtube_url,
  site_settings.youtube_video_url,
  site_settings.og_image_url,
  site_settings.pwa_icon_url,
  site_settings.logo_url,
  site_settings.banner_blog_url,
  site_settings.banner_ranchos_url,
  site_settings.banner_pacotes_url,
  site_settings.autor_nome,
  site_settings.autor_cargo,
  site_settings.autor_bio,
  site_settings.autor_site_url
FROM public.site_settings;

GRANT SELECT ON public.site_settings_public TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
