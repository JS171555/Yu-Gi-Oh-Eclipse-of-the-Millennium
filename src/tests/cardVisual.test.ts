import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CardView } from '../components/CardView';
import { db } from '../data';
import { CARD_STAT_ICON_PATHS, cardBadgeIconPath, cardMonsterTypeIconPath } from '../ui/labels';

describe('visual das cartas Magic e Equip', () => {
  it('renderiza as classes e os rótulos específicos de cada tipo', () => {
    const magic = db.cards.find((card) => card.kind === 'magic');
    const equip = db.cards.find((card) => card.kind === 'equip');
    const trap = db.cards.find((card) => card.kind === 'trap');
    const monster = db.cards.find((card) => card.kind === 'monster');

    expect(magic).toBeDefined();
    expect(equip).toBeDefined();
    expect(trap).toBeDefined();
    expect(monster).toBeDefined();

    const magicMarkup = renderToStaticMarkup(createElement(CardView, { cardId: magic!.id }));
    const equipMarkup = renderToStaticMarkup(createElement(CardView, { cardId: equip!.id }));
    const trapMarkup = renderToStaticMarkup(createElement(CardView, { cardId: trap!.id }));
    const normalMarkup = renderToStaticMarkup(createElement(CardView, { cardId: monster!.id }));
    const fusionMarkup = renderToStaticMarkup(createElement(CardView, { cardId: monster!.id, isFusionResult: true }));
    const ritual = db.cards.find((card) => card.kind === 'ritual');
    const ritualMarkup = ritual ? renderToStaticMarkup(createElement(CardView, { cardId: ritual.id })) : '';

    expect(magicMarkup).toContain('fm-card kind-magic');
    expect(magicMarkup).not.toContain('MAGIC</div>');
    expect(magicMarkup).toContain('data-texture="spell"');
    expect(magicMarkup).toContain('/card-icons/attributes/att_spell.png');
    expect(equipMarkup).toContain('fm-card kind-equip');
    expect(equipMarkup).toContain('EQUIP');
    expect(equipMarkup).not.toContain('fm-card-stats--label">EQUIP');
    expect(equipMarkup).toContain('/card-icons/attributes/att_spell.png');
    expect(equipMarkup).toContain('/card-icons/st-types/st_equip.png');
    expect(equipMarkup).toContain('data-texture="equip"');
    expect(trapMarkup).toContain('data-texture="trap"');
    expect(trapMarkup).toContain('/card-icons/attributes/att_trap.png');
    expect(normalMarkup).toContain('data-texture="normal"');
    expect(fusionMarkup).toContain('data-texture="fusion"');
    if (ritual) expect(ritualMarkup).toContain('data-texture="spell"');
    for (const texture of ['normal', 'fusion', 'spell', 'equip', 'trap']) {
      expect(existsSync(resolve(process.cwd(), `public/card-textures/${texture}.png`))).toBe(true);
    }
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

  it('mostra apenas o ícone central na prévia animada de Magic', () => {
    const magic = db.cards.find((card) => card.kind === 'magic');
    const equip = db.cards.find((card) => card.kind === 'equip');
    expect(magic).toBeDefined();
    expect(equip).toBeDefined();

    const previewMarkup = renderToStaticMarkup(createElement(CardView, { cardId: magic!.id, hideMagicMetadata: true }));
    const equipMarkup = renderToStaticMarkup(createElement(CardView, { cardId: equip!.id, hideMagicMetadata: true }));
    const spellIconCount = (previewMarkup.match(/src="\/card-icons\/attributes\/att_spell\.png"/g) ?? []).length;

    expect(previewMarkup).not.toContain('MAGIA');
    expect(previewMarkup).not.toContain('fm-card-meta');
    expect(previewMarkup).toContain('fm-card-stats--attribute');
    expect(spellIconCount).toBe(1);
    expect(equipMarkup).toContain('fm-card-meta');
    expect(equipMarkup).toContain('EQUIP');
  });

  it('mantém ícones de atributo no rodapé das cartas compactas e os amplia na prévia animada', () => {
    const attributes = db.cards.filter((card) => card.kind === 'magic' || card.kind === 'equip' || card.kind === 'trap');
    for (const card of attributes) {
      const compactMarkup = renderToStaticMarkup(createElement(CardView, { cardId: card.id, showIcons: false }));
      const footerIcon = card.kind === 'equip' ? '/card-icons/attributes/att_spell.png' : cardBadgeIconPath(card);
      expect(compactMarkup).toContain('fm-card-stats--attribute');
      expect(compactMarkup).toContain(`src="${footerIcon}"`);
    }

    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    const iconRule = css.match(/\.fm-card-attribute-icon\s*\{([^}]+)\}/)?.[1] ?? '';
    const previewRule = css.match(/\.card-preview-overlay \.fm-card-attribute-icon\s*\{([^}]+)\}/)?.[1] ?? '';
    expect(iconRule).toMatch(/width:\s*16cqw/);
    expect(previewRule).toMatch(/width:\s*24cqw/);
  });

  it('mantém nomes claros, centra MAGIC/EQUIP e clareia os textos internos da fusão', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    const nameRule = css.match(/\.fm-card-name\s*\{([^}]+)\}/)?.[1] ?? '';
    const labelRule = css.match(/\.fm-card-stats--label\s*\{([^}]+)\}/)?.[1] ?? '';

    expect(nameRule).toMatch(/color:\s*#fff4d6/i);
    expect(labelRule).toMatch(/justify-content:\s*center/);
    expect(css).toContain('.fm-card.texture-fusion .fm-card-name,');
    expect(css).toContain('.fm-card.texture-fusion .fm-card-meta,');
    expect(css).toContain('.fm-card.texture-fusion .fm-card-stats--label,');
    expect(css).toContain('.fm-card.texture-fusion .fm-card-stats .down,');
  });
});
