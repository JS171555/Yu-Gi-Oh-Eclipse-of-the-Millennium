-- Evento de Natal do Dartz: registra as cartas dos drops do duelista 42 como dropáveis na Loja de Decks.
-- Idempotente: ids já existentes (drops de outros duelistas) são ignorados. Não altera saldos nem inventários.
insert into public.shop_drop_cards (card_id) values
  (60),
  (71),
  (73),
  (88),
  (304),
  (315),
  (334),
  (335),
  (348),
  (425),
  (440),
  (442),
  (443),
  (447),
  (448),
  (518),
  (657),
  (710)
on conflict (card_id) do nothing;
