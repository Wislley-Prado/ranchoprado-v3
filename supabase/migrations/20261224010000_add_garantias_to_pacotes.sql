-- Adiciona coluna editável para os dizeres/garantias exibidos abaixo do botão Reservar nos pacotes
ALTER TABLE public.pacotes
  ADD COLUMN IF NOT EXISTS garantias text[] DEFAULT ARRAY[
    'Atendimento direto com a equipe local',
    'Reserva garantida com suporte completo',
    'Pagamento 100% seguro'
  ];

NOTIFY pgrst, 'reload schema';
