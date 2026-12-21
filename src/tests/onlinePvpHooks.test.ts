import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('OnlinePvpScreen', () => {
  it('não chama hooks depois do retorno antecipado da busca (causava tela preta ao procurar jogador)', () => {
    const source = readFileSync('src/components/OnlinePvpScreen.tsx', 'utf8');
    const early = source.indexOf('if (isSearching)');
    expect(early).toBeGreaterThan(0);
    expect(source.slice(early)).not.toMatch(/\buse(State|Effect|Memo|Ref|Callback|GameStore|AuthStore|CollectionStore|RankedStore)\(/);
  });
});
