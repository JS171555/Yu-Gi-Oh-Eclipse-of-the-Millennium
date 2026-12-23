-- Evento de Natal do Dartz: registra as cartas dos drops do duelista 42 como dropáveis na Loja de Decks.
-- Idempotente: ids já existentes (drops de outros duelistas) são ignorados. Não altera saldos nem inventários.
insert into public.shop_drop_cards (card_id) values
  (60),
  (70),
  (71),
  (73),
  (193),
  (249),
  (251),
  (334),
  (430),
  (435),
  (440),
  (442),
  (443),
  (445),
  (447),
  (448),
  (449),
  (450),
  (459),
  (461),
  (474),
  (543),
  (546),
  (550)
on conflict (card_id) do nothing;
