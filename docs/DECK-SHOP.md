# Deck Shop (Stars)

Loja integrada ao menu (**CARD SHOP**): compra de cartas com **Stars**, venda de drops elegíveis e painel de administração do catálogo. Tudo que envolve dinheiro ou posse é decidido no banco (Supabase); o frontend só mostra e pede.

## Arquitetura
| Parte | Arquivos |
|---|---|
| Migração | `supabase/migrations/20261221000000_deck_shop.sql` (aditiva; requer `player_saves` existente) |
| Regras puras (UX) | `src/shop/shopLogic.ts` |
| Cliente RPC | `src/shop/shopApi.ts` |
| Estado | `src/shop/shopStore.ts` (zustand; nada persistido no navegador) |
| Fila de drops | `src/shop/dropSync.ts` |
| Interface | `src/components/shop/*`, `src/shop.css` |
| Dados de referência | `scripts/generate-shop-seed.mjs` (gera o seed SQL a partir de `src/data`) |

## Modelo de dados
- `shop_wallets` — saldo por jogador (`stars >= 0` por CHECK).
- `shop_catalog` — `card_id`, `price`, `published`. Jogadores só leem itens publicados.
- `shop_card_ledger` — proveniência por (jogador, carta): `legacy_copies`, `drop_copies`, `purchased_copies`, `sold_copies`.
- `shop_transactions` — histórico; `UNIQUE (user_id, request_id)` é a chave de idempotência.
- `shop_admins` — allowlist de administradores (sem política RLS: invisível/imutável para clientes).
- `shop_cards_ref`, `shop_starter_cards`, `shop_drop_cards` — referência estática (tipo/nível das cartas, deck inicial, tabelas de drop).

## Segurança
- RLS ligada em todas as tabelas; clientes só têm `SELECT` das próprias linhas. Toda escrita passa por funções `SECURITY DEFINER` que usam `auth.uid()`.
- `shop_buy` / `shop_sell` / `shop_record_drop`: bloqueiam a carteira (`FOR UPDATE`), conferem idempotência, validam preço/elegibilidade **no banco** e alteram saldo, ledger e `player_saves.collection` na mesma transação.
- Venda: só `kind = 'monster'` com cópia de **drop** ainda não vendida; valor = `level` (não `stars`). Cartas iniciais, legadas e compradas nunca entram em `drop_copies`. Vender não pode deixar `deck`/`draftDeck` sem cópias (`card_in_deck`).
- Gatilho `shop_guard_collection` em `player_saves`: `collection.owned[carta]` é limitado a *deck inicial + legado + drops registrados + compras − vendas*. O cliente não consegue se dar cartas editando o save.
- Administração: `shop_admin_list/set_item/remove_item` revalidam `shop_is_admin()`. Nenhum e-mail ou flag no frontend. Para conceder acesso (SQL editor do Supabase):
  ```sql
  insert into public.shop_admins (user_id) select id from auth.users where email = 'admin@exemplo.com';
  ```
- Nenhuma chave `service_role` é usada pela loja.

## Drops e proveniência
Duelos são locais, então o servidor não prova que uma vitória aconteceu. Cada drop é registrado por `shop_record_drop` (apenas cartas das tabelas oficiais de drop, no máximo 1 a cada 10 s) **antes** de a coleção ser sincronizada (`syncUserData` esvazia a fila de `dropSync`). Falhas de rede/ritmo mantêm o item na fila (persistida) e há nova tentativa automática.

## Operação / deploy
1. Publique o frontend **antes** de aplicar a migração (versões antigas do app em cache não registram drops e teriam as cartas novas limitadas pelo gatilho).
2. Aplique a migração e conceda o(s) administrador(es).
3. Quando `cards.json`/`drops.json`/deck inicial mudarem, gere uma nova migração com `node scripts/generate-shop-seed.mjs` (os `INSERT` usam `ON CONFLICT`).
4. Stars só entram por venda de drops (carteiras começam com 0). Não há API para conceder Stars; use SQL administrativo se necessário.

## Testes
`src/tests/deckShopBackend.test.ts` (Postgres real via PGlite: RLS, RPCs, idempotência, concorrência, admin, backfill) e `src/tests/deckShopClient.test.ts` (regras, store, fila de drops, interface).

## Ordem das abas e migrações adicionais

Aplicar, nesta ordem: `20261221000000_deck_shop.sql`, `20261222000000_shop_featured.sql` (destaques) e
`20261223000000_shop_catalog_added_at.sql` (data de adição) e `20261224000000_shop_dartz_drops.sql`
(registra as cartas dos drops do Dartz como dropáveis; idempotente) e
`20261225000000_shop_dartz_drops_v2.sql` (ids dos drops do Dartz após o rebalanceamento do deck).

- **Loja:** destaques primeiro, depois as cartas adicionadas há menos tempo; empates seguem a ordem do catálogo.
  `shop_catalog.added_at` é definida pelo servidor (gatilho): nasce na inserção e só é renovada quando a carta passa de
  não publicada para publicada. Mudar preço ou destaque não altera a data, e o frontend não escreve nesse campo.
  Sem a migração, a ordem da Loja continua a do catálogo (o cliente trata `added_at` ausente como 0).
- **Vender:** cartas que podem ser vendidas agora ficam no topo; as bloqueadas por estarem no deck vão para o fim.
  É só ordenação no cliente: as regras de venda continuam sendo validadas no servidor.
