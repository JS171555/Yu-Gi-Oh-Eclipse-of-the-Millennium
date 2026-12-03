# Forbidden Memories — Duel Experience

Duelo contra IA inspirado em Yu-Gi-Oh! Forbidden Memories (PS1). **Etapa 1 (motor) concluída; interface visual = Etapa 2.**

```
npm install
npm run dev        # placeholder da Etapa 1
npm run build
npm run test
npm run data:build # regenera src/data/*.json a partir de data-source/
```

## Instalação como aplicativo (PWA)

O jogo pode ser instalado em navegadores compatíveis e abre em modo independente, com o emblema do Olho fornecido. No Android e no Chrome/Edge para desktop, use **Instalar app** no menu do navegador ou o ícone de instalação na barra de endereço. No iPhone/iPad, abra o site no Safari e use **Compartilhar → Adicionar à Tela de Início** (ative **Abrir como App** se essa opção aparecer).

A instalação exige que o site publicado use HTTPS; `localhost` também funciona durante o desenvolvimento. O app shell e os recursos essenciais ficam disponíveis offline depois da primeira carga, enquanto as imagens das cartas entram no cache à medida que são usadas, evitando baixar o acervo inteiro de uma vez.

## Fontes de dados
- **sg4e/YGOFM-gamedata** (MIT) — fonte principal, vendorizada em `data-source/ygofm-gamedata/`: 722 cartas, 25.146 fusões, equips, rituais, duelistas, pools de deck, RNG e embaralhamento originais.
- **rodrigoazlima/ygofm-app** (Apache-2.0) e **Eryux/ygofm-assist-ui** (LGPL-3): consultados; dados redundantes com a fonte principal. Suas imagens vêm de Yugipedia/Fandom (direitos da Konami) e **não são redistribuídas**.
- Regras de combate: Yugipedia (Forbidden Memories) e textos originais das cartas.

## Arquitetura
`engine/` regras puras (`applyAction(state, ação) → {state, events}`, sem mutação) · `ai/` IA determinística que só recebe uma `Observation` filtrada · `store/` Zustand · `data/` JSONs normalizados · `tests/`.

## Regras implementadas
8000 LP, decks de 40 gerados como no jogo (RNG LCG + 160 trocas), compra até completar a mão (jogador 5; IA = `handSize` do duelista), **uma jogada por turno** (carta única ou cadeia de fusão), fusão nas duas ordens, equips (+500 ATK/DEF por nível), rituais, mágicas (dano, cura, Raigeki, Dark Hole, destruição por tipo, Crush Card, Stop Defense, Swords of Revealing Light, Dark-piercing Light, Harpie's Feather Duster, Shadow Spell, Cursebreaker), terrenos (±500), estrelas guardiãs (+500 ao lado vantajoso na batalha), ataque/defesa/virada para baixo, dano de rebote em defesa, ataque direto, sem ataques no turno 1, 5 zonas de monstro e 5 de mágica, vitória por LP, deck vazio ao comprar ou Exodia na mão.

## Limitações conhecidas (não inventadas de propósito)
- **Não suportadas** (nunca entram em decks): armadilhas, Spellbinding Circle, Metalmorph, Bright Castle, Magical Labyrinth, Salamandra, Kunai with Chain, Elegant Egotist, e efeitos específicos de monstros.
- Valor de equips: padrão +500 (1 nível); só Megamorph = 2 níveis (texto original). Valores individuais por equip não confirmados em fonte primária.
- Eternal Rest atinge Zumbis dos dois lados (o texto não diz "opponent"). Crush Card usa o ATK atual (com equip/terreno).
- Fusão de monstro equipado perde os equips; fase de batalha após a jogada de cartas (decisão de design).
- O deck inicial do jogador é escolha do app (os dados originais não o definem).

## Etapa 2 — Interface do duelo

- **Telas:** inicial (`COMEÇAR BATALHA`) e arena (oponente em cima, jogador embaixo, painel de ações ao lado no desktop ou acima da mão no celular). O resultado (VITÓRIA/DERROTA + `JOGAR NOVAMENTE`) é um painel sobre a arena.
- **Jogada:** clique nas cartas da mão na ordem desejada; o painel mostra a prévia da fusão (cadeia, resultado, falha) antes do botão de confirmar. Magias, equipamentos e rituais têm o mesmo fluxo.
- **Batalha:** selecione um monstro seu → `Atacar` → alvos destacados com selo de resultado (monstros virados mostram `?`, sem revelar) ou `ATAQUE DIRETO` com o campo adversário vazio. Posição de ataque/defesa pelo painel.
- **Feedback:** ações inválidas mostram toast com o motivo vindo do engine; botões desabilitados exibem a razão. Turno da IA com indicador "Jogando", pausas entre passos, banner de turno e animações leves (respeitam `prefers-reduced-motion`).
- **Regras fora da UI:** os componentes só chamam `src/engine/queries.ts` e `applyAction`; nenhuma regra é duplicada.
- **Arte:** cartas são placeholders em texto/ícone. Para usar arte própria, defina `VITE_CARD_ART_BASE` (pasta em `public/` ou URL) com arquivos `<id>.jpg`; confirme a licença de qualquer arte antes de distribuir. Nenhuma arte da Konami é incluída.
- **Layout responsivo:** testado em 1280×900, 820×1180 e 390×844, sem rolagem horizontal.
- **Abertura:** antes da tela de título, Simon Muran entra pela esquerda e apresenta nove falas avançáveis; ao fim, a cena escurece e retorna à tela `COMEÇAR BATALHA`. A cena usa `src/components/SimonIntro.tsx`, as falas ficam em `src/data/simonIntro.ts` e os WebPs otimizados em `public/assets/intro/`.

## Validação recente

`npm run build` gerou o manifesto e o service worker do PWA; os ícones any, maskable e Apple Touch foram conferidos, e as imagens de cartas são armazenadas em cache conforme são acessadas. `npm test` passou com 110 testes.

Rode você mesmo: `npm install && npm run test && npm run build && npm run dev`.
