-- Dartz: deck e drops rebalanceados (mais fracos). Garante que as cartas dos novos drops estejam registradas.
-- Idempotente; quem já aplicou 20261224000000 só precisa desta para os ids novos.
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
