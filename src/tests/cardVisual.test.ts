import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CardView } from '../components/CardView';
import { db } from '../data';

describe('visual das cartas Magic e Equip', () => {
  it('renderiza as classes e os rótulos específicos de cada tipo', () => {
    const magic = db.cards.find((card) => card.kind === 'magic');
    const equip = db.cards.find((card) => card.kind === 'equip');

    expect(magic).toBeDefined();
    expect(equip).toBeDefined();

    const magicMarkup = renderToStaticMarkup(createElement(CardView, { cardId: magic!.id }));
    const equipMarkup = renderToStaticMarkup(createElement(CardView, { cardId: equip!.id }));

    expect(magicMarkup).toContain('fm-card kind-magic');
    expect(magicMarkup).toContain('MAGIC');
    expect(equipMarkup).toContain('fm-card kind-equip');
    expect(equipMarkup).toContain('EQUIP');
  });
});
