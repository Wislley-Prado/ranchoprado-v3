-- Ensure child foreign keys cascade cleanly so admin deletions (ranchos, pacotes, blog_posts, faqs, produtos) succeed.

ALTER TABLE public.rancho_imagens
  DROP CONSTRAINT IF EXISTS rancho_imagens_rancho_id_fkey,
  ADD CONSTRAINT rancho_imagens_rancho_id_fkey
    FOREIGN KEY (rancho_id) REFERENCES public.ranchos(id) ON DELETE CASCADE;

ALTER TABLE public.rancho_analytics
  DROP CONSTRAINT IF EXISTS rancho_analytics_rancho_id_fkey,
  ADD CONSTRAINT rancho_analytics_rancho_id_fkey
    FOREIGN KEY (rancho_id) REFERENCES public.ranchos(id) ON DELETE CASCADE;

ALTER TABLE public.faqs
  DROP CONSTRAINT IF EXISTS faqs_rancho_id_fkey,
  ADD CONSTRAINT faqs_rancho_id_fkey
    FOREIGN KEY (rancho_id) REFERENCES public.ranchos(id) ON DELETE CASCADE;

ALTER TABLE public.avaliacoes
  DROP CONSTRAINT IF EXISTS avaliacoes_rancho_id_fkey,
  ADD CONSTRAINT avaliacoes_rancho_id_fkey
    FOREIGN KEY (rancho_id) REFERENCES public.ranchos(id) ON DELETE CASCADE;

ALTER TABLE public.pacote_imagens
  DROP CONSTRAINT IF EXISTS pacote_imagens_pacote_id_fkey,
  ADD CONSTRAINT pacote_imagens_pacote_id_fkey
    FOREIGN KEY (pacote_id) REFERENCES public.pacotes(id) ON DELETE CASCADE;

ALTER TABLE public.pacote_analytics
  DROP CONSTRAINT IF EXISTS pacote_analytics_pacote_id_fkey,
  ADD CONSTRAINT pacote_analytics_pacote_id_fkey
    FOREIGN KEY (pacote_id) REFERENCES public.pacotes(id) ON DELETE CASCADE;

ALTER TABLE public.faqs
  DROP CONSTRAINT IF EXISTS faqs_pacote_id_fkey,
  ADD CONSTRAINT faqs_pacote_id_fkey
    FOREIGN KEY (pacote_id) REFERENCES public.pacotes(id) ON DELETE CASCADE;

ALTER TABLE public.depoimentos
  DROP CONSTRAINT IF EXISTS depoimentos_pacote_id_fkey,
  ADD CONSTRAINT depoimentos_pacote_id_fkey
    FOREIGN KEY (pacote_id) REFERENCES public.pacotes(id) ON DELETE SET NULL;

ALTER TABLE public.blog_analytics
  DROP CONSTRAINT IF EXISTS blog_analytics_post_id_fkey,
  ADD CONSTRAINT blog_analytics_post_id_fkey
    FOREIGN KEY (post_id) REFERENCES public.blog_posts(id) ON DELETE CASCADE;

ALTER TABLE public.faq_votes
  DROP CONSTRAINT IF EXISTS faq_votes_faq_id_fkey,
  ADD CONSTRAINT faq_votes_faq_id_fkey
    FOREIGN KEY (faq_id) REFERENCES public.faqs(id) ON DELETE CASCADE;

ALTER TABLE public.produto_imagens
  DROP CONSTRAINT IF EXISTS produto_imagens_produto_id_fkey,
  ADD CONSTRAINT produto_imagens_produto_id_fkey
    FOREIGN KEY (produto_id) REFERENCES public.produtos(id) ON DELETE CASCADE;

ALTER TABLE public.produtos
  DROP CONSTRAINT IF EXISTS produtos_categoria_id_fkey,
  ADD CONSTRAINT produtos_categoria_id_fkey
    FOREIGN KEY (categoria_id) REFERENCES public.categorias(id) ON DELETE SET NULL;
