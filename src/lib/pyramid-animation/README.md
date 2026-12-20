# Pirâmide animada — Yu-Gi-Oh! Eclipse do Milênio

Animação em TypeScript (Canvas 2D, **zero dependências**) para o nó "Pirâmide" do mapa.
Usa as duas artes geradas (pirâmide apagada e acesa). Os arquivos **não são alterados**: o fundo preto do JPG vira transparência apenas em memória.

## Uso (qualquer framework)

```ts
import { PyramidAnimation } from './pyramid-animation';

const pyramid = await PyramidAnimation.create({
  container: document.getElementById('mapa-piramide')!, // ocupa 100% da largura do elemento
  src: { off: '/assets/piramide-apagada.jpg', lit: '/assets/piramide-acesa.jpg' },
});

pyramid.setActive(true);   // toque/seleção → ignição + loop contínuo
pyramid.setActive(false);  // desselecionar → apaga em reverso
pyramid.hitTest(x, y);     // (clientX, clientY) está sobre a pirâmide? útil no mapa
pyramid.destroy();
```

Opções: `active`, `interactive` (+`onToggle`), `crossOrigin`, `reducedMotion` (`'auto'` por padrão), `maxDpr` (2).

## React

```tsx
import { PyramidNode } from './pyramid-animation/react';
<PyramidNode src={{ off: apagadaImg, lit: acesaImg }} active={selecionado === 'piramide'} onSelect={() => selecionar('piramide')} />
```

## Se o mapa já tem um game loop

Use o núcleo sem DOM: `new PyramidRenderer(buildLayers(img))`, depois `renderer.update(dt)` e
`renderer.draw(ctx, pxPorUnidade)` (o canvas deve medir `VIEW_W × VIEW_H` unidades). `renderer.idle` indica quando pode parar de chamar.

## Estrutura

| Arquivo | Papel |
|---|---|
| `config.ts` | âncoras (cristal, porta, estrelas), silhueta, paleta, tempos — ajuste aqui |
| `layers.ts` | prepara camadas apagada/acesa/máscara/contorno a partir das duas artes |
| `PyramidRenderer.ts` | sequência de ignição e composição dos efeitos |
| `crystal.ts` | cristal 3D facetado girando |
| `effects.ts`, `particles.ts` | brilhos, raios, ondas, porta, estrelas, partículas |
| `PyramidAnimation.ts` | canvas, loop, resize, visibilidade, qualidade adaptativa |
| `react.tsx` | wrapper opcional |

## Desempenho

Loop para sozinho quando apagada ou fora da tela; sem alocações por frame (pool de partículas);
camadas limitadas a 640 px; qualidade reduz sozinha se o aparelho engasgar; respeita `prefers-reduced-motion`.
Se a imagem vier de outra origem sem CORS, entra em modo simplificado (aviso no console).
