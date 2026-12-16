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
    expect(magicMarkup).toContain('/card-templates/spell.png');
    expect(magicMarkup).toContain('/card-icons/attributes/att_spell.png');
    expect(equipMarkup).toContain('fm-card kind-equip');
    expect(equipMarkup).toContain('EQUIP');
    expect(equipMarkup).toContain('/card-templates/spell.png');
    expect(equipMarkup).toContain('/card-icons/st-types/st_equip.png');

    const monster = db.cards.find((card) => card.kind === 'monster');
    const trap = db.cards.find((card) => card.kind === 'trap');
    const fusion = db.cards.find((card) => card.kind === 'monster' && db.isFusionCard(card.id));
    expect(monster).toBeDefined();
    expect(trap).toBeDefined();
    expect(fusion).toBeDefined();
    expect(renderToStaticMarkup(createElement(CardView, { cardId: monster!.id }))).toContain('/card-templates/normal-monster.png');
    expect(renderToStaticMarkup(createElement(CardView, { cardId: trap!.id }))).toContain('/card-templates/trap.png');
    expect(renderToStaticMarkup(createElement(CardView, { cardId: fusion!.id }))).toContain('/card-templates/fusion.png');
  });
});
