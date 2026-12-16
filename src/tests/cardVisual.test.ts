import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CardView } from '../components/CardView';
import { db } from '../data';
import { CARD_STAT_ICON_PATHS, cardBadgeIconPath, cardMonsterTypeIconPath } from '../ui/labels';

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
    expect(magicMarkup).toContain('/card-icons/attributes/att_spell.png');
    expect(equipMarkup).toContain('fm-card kind-equip');
    expect(equipMarkup).toContain('EQUIP');
    expect(equipMarkup).toContain('/card-icons/st-types/st_equip.png');
    expect(magicMarkup).not.toContain('card-template');
    expect(equipMarkup).not.toContain('card-template');
  });

  it('mantém todos os tipos de carta com ícones existentes e sem templates alternativos', () => {
    const iconPathExists = (path: string) => existsSync(resolve(process.cwd(), 'public', path.replace(/^\//, '')));

    for (const card of db.cards) {
      expect(iconPathExists(cardBadgeIconPath(card))).toBe(true);
      if (card.kind === 'monster') expect(iconPathExists(cardMonsterTypeIconPath(card)!)).toBe(true);
      const markup = renderToStaticMarkup(createElement(CardView, { cardId: card.id }));
      expect(markup).not.toContain('card-template');
    }

    expect(iconPathExists(CARD_STAT_ICON_PATHS.atk)).toBe(true);
    expect(iconPathExists(CARD_STAT_ICON_PATHS.def)).toBe(true);
  });

  it('mantém ícones nas prévias por padrão e permite ocultá-los em cartas compactas', () => {
    const monster = db.cards.find((card) => card.kind === 'monster');
    expect(monster).toBeDefined();

    const previewMarkup = renderToStaticMarkup(createElement(CardView, { cardId: monster!.id, star: 'Sun' }));
    const compactMarkup = renderToStaticMarkup(createElement(CardView, { cardId: monster!.id, star: 'Sun', showIcons: false }));

    expect(previewMarkup).toContain(cardMonsterTypeIconPath(monster!));
    expect(previewMarkup).toContain(CARD_STAT_ICON_PATHS.atk);
    expect(previewMarkup).toContain('fm-card-star');
    expect(compactMarkup).not.toContain('/card-icons/');
    expect(compactMarkup).not.toContain('fm-card-star');
    expect(compactMarkup).toContain(String(monster!.atk));
    expect(compactMarkup).toContain(String(monster!.def));
  });
});
