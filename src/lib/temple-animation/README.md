# Templo animado — Yu-Gi-Oh! Eclipse do Milênio

Animação em TypeScript (Canvas 2D, **zero dependências**) para o nó "Templo" do mapa.
Usa a arte original **sem alterá-la**: a versão apagada, a remoção das chamas pintadas e o contorno são derivados em memória.

## Uso

```ts
import { TempleAnimation } from './temple-animation';

const templo = await TempleAnimation.create({
  container: document.getElementById('mapa-templo')!, // ocupa 100% da largura do elemento
  src: '/assets/templo.png',                          // arte original (PNG com transparência)
});

templo.setActive(true);   // selecionado → chamas acendem, contorno, porta abre, loop contínuo
templo.setActive(false);  // desselecionado → porta fecha, chamas morrem
templo.hitTest(x, y);     // (clientX, clientY) está sobre o templo? (pelo alfa da arte, sem palmeiras)
templo.destroy();
```

Opções: `active`, `interactive` (+`onToggle`), `crossOrigin`, `reducedMotion` (`'auto'`), `maxDpr` (2).

## React

```tsx
import { TempleNode } from './temple-animation/react';
<TempleNode src={temploImg} active={selecionado === 'templo'} onSelect={() => selecionar('templo')} />
```

## Sequência

1. Chamas nascem nos braseiros (esquerdo e depois direito) com clarão, brasas e luz cintilante nas pedras.
2. A fachada acende (apagada → original), contorno dourado sobe da base ao topo, emblema alado pulsa.
3. Friso de luz na porta, flash; as folhas giram em perspectiva e a luz sai da câmara (coluna de luz, raios, poeira)
   e escorre pelos degraus.
4. Loop: chamas com flicker, raios, varredura de brilho no relevo, cintilações, partículas, faixa de luz no contorno.

## Ajustes (`config.ts`)

`DOORWAY` (vão da porta), `TORCHES` (posição/tamanho/atraso das chamas), `FLAME_BOXES` (onde as chamas pintadas são removidas),
`EXCLUDE` (palmeiras fora do contorno/hit-test), `TIMING`.

## Estrutura

`config.ts` · `layers.ts` (camadas a partir da arte; folhas da porta geradas por código) · `TempleRenderer.ts` (sequência, sem DOM) ·
`door.ts` (folhas em perspectiva + câmara) · `fire.ts` (chamas procedurais) · `effects.ts`, `particles.ts` ·
`TempleAnimation.ts` (canvas, loop, resize, visibilidade, qualidade adaptativa) · `react.tsx`.

Se o mapa já tem game loop: `new TempleRenderer(buildLayers(img))`, `update(dt)`, `draw(ctx, pxPorUnidade)`
(canvas de `VIEW_W × VIEW_H` unidades); `renderer.idle` indica quando parar.
