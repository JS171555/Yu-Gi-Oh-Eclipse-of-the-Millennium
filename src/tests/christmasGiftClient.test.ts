import { existsSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ fetchChristmasGiftState: vi.fn(), claimChristmasGift: vi.fn() }));
vi.mock('../gift/christmasGiftApi', () => api);
vi.mock('../lib/supabase', () => ({ supabase: null, isSupabaseConfigured: true }));

const store = new Map<string, string>();
vi.stubGlobal('window', {
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  setTimeout: () => 1, clearTimeout: () => undefined,
});

import { db } from '../data';
import { SANTA_CLAWS_ID } from '../data/expansionCards';
import { isSupported } from '../engine/cardEffects';
import { validateDeck } from '../engine/deckManager';
import { useChristmasGiftStore } from '../gift/christmasGiftStore';
import { useAuthStore } from '../store/authStore';
import { defaultCollection, useCollectionStore, validateCollectionDeck } from '../store/collectionStore';
import { TitleScreen } from '../components/TitleScreen';
import { ChristmasGiftScreen } from '../components/ChristmasGiftScreen';
import { MillenniumChestAnimation } from '../ui/millennium-chest-animation.js';

const gift = () => useChristmasGiftStore.getState();
const owned723 = () => useCollectionStore.getState().owned[SANTA_CLAWS_ID] ?? 0;

beforeEach(() => {
  store.clear();
  vi.clearAllMocks();
  gift().reset();
  useCollectionStore.getState().replaceCollection(defaultCollection());
  vi.spyOn(useAuthStore.getState(), 'syncNow').mockResolvedValue(true);
});

describe('Santa Claws (#723): carta de expansão', () => {
  it('é registrada com os dados pedidos sem tocar no catálogo original de 722 cartas', () => {
    expect(db.cards).toHaveLength(722);
    expect(db.cards.some((c) => c.id === SANTA_CLAWS_ID)).toBe(false);
    expect(db.expansionCards.map((c) => c.id)).toEqual([723]);
    expect(db.getCard(723)).toMatchObject({ id: 723, name: 'Santa Claws', kind: 'monster', type: 'Fiend', attribute: 'Light', level: 6, atk: 1200, def: 2500, password: '46565218', description: 'An exclusive Christmas gift for players of Yu-Gi-Oh! Eclipse of the Millennium.' });
    expect(db.findCard(723)?.name).toBe('Santa Claws');
  });

  it('é um monstro normal comum: duas Estrelas Guardiãs válidas, suportado pelo motor e usável em deck', () => {
    const card = db.getCard(723);
    expect(card.stars).toHaveLength(2);
    const known = new Set(db.cards.flatMap((c) => c.stars ?? []));
    for (const star of card.stars!) expect(known.has(star)).toBe(true);
    expect(isSupported(card)).toBe(true);
    const deck = [723, ...db.starterDeck.cards.slice(0, 39)];
    expect(validateDeck(deck, { requireSupported: true })).toEqual([]);
    expect(validateCollectionDeck(deck, { ...defaultCollection().owned, 723: 1 })).toEqual([]);
    expect(validateCollectionDeck(deck, defaultCollection().owned).join(' ')).toContain('Santa Claws');
  });

  it('não cria fusões nem equips novos e fica fora da loja/pools de drop', () => {
    expect(db.fusionExact(723, 1)).toBeNull();
    expect(db.fusionExact(1, 723)).toBeNull();
    const dropsRaw = readFileSync('src/data/drops.json', 'utf8') + readFileSync('src/data/decks.json', 'utf8');
    expect(dropsRaw).not.toMatch(/\b723\b/);
    expect(readFileSync('src/data/fusions.json', 'utf8')).not.toMatch(/\b723\b/);
  });

  it('tem a arte fornecida como arte local da carta', () => {
    expect(existsSync('public/cards/723.jpg')).toBe(true);
    expect(existsSync('public/assets/intro/christmas-gift/santa-claws-card.webp')).toBe(true);
  });
});

describe('Presente de Natal — estado vindo do servidor', () => {
  it('conta Google sem resgate: presente disponível; nada é dado automaticamente', async () => {
    api.fetchChristmasGiftState.mockResolvedValue({ eligible: true, claimed: false, cardId: 723 });
    await gift().refresh('u1');
    expect(gift().status).toBe('available');
    expect(owned723()).toBe(0);
  });

  it('e-mail/senha: não elegível; o resgate não chega ao servidor', async () => {
    api.fetchChristmasGiftState.mockResolvedValue({ eligible: false, claimed: false, cardId: 723 });
    await gift().refresh('u1');
    expect(gift().status).toBe('ineligible');
    expect(await gift().claim()).toBe(false);
    expect(api.claimChristmasGift).not.toHaveBeenCalled();
  });

  it('convidado (sem usuário) nem consulta o servidor', async () => {
    await gift().refresh(null);
    expect(gift().status).toBe('unknown');
    expect(api.fetchChristmasGiftState).not.toHaveBeenCalled();
  });

  it('já resgatado (outro aparelho, novo login ou reinício): oculto e a carta está na coleção', async () => {
    api.fetchChristmasGiftState.mockResolvedValue({ eligible: true, claimed: true, cardId: 723 });
    await gift().refresh('u1');
    expect(gift().status).toBe('claimed');
    expect(owned723()).toBe(1);
    await gift().refresh('u1'); // refresh repetido nunca soma cópias
    expect(owned723()).toBe(1);
  });

  it('falha de rede ao consultar: não mostra o presente e tenta de novo depois', async () => {
    api.fetchChristmasGiftState.mockRejectedValueOnce(new Error('network'));
    await gift().refresh('u1');
    expect(gift().status).toBe('error');
    api.fetchChristmasGiftState.mockResolvedValueOnce({ eligible: true, claimed: false, cardId: 723 });
    await gift().refresh('u1');
    expect(gift().status).toBe('available');
  });

  it('resposta de conta anterior é descartada ao trocar de usuário', async () => {
    let release!: (v: unknown) => void;
    api.fetchChristmasGiftState.mockImplementationOnce(() => new Promise((r) => { release = r; }));
    const first = gift().refresh('a');
    api.fetchChristmasGiftState.mockResolvedValueOnce({ eligible: false, claimed: false, cardId: 723 });
    await gift().refresh('b');
    release({ eligible: true, claimed: false, cardId: 723 });
    await first;
    expect(gift().status).toBe('ineligible');
    expect(gift().userId).toBe('b');
  });
});

describe('Presente de Natal — resgate', () => {
  async function available() {
    api.fetchChristmasGiftState.mockResolvedValue({ eligible: true, claimed: false, cardId: 723 });
    await gift().refresh('u1');
  }

  it('só adiciona a carta e marca como resgatado depois da confirmação do servidor', async () => {
    await available();
    let confirm!: (v: unknown) => void;
    api.claimChristmasGift.mockImplementationOnce(() => new Promise((r) => { confirm = r; }));
    const pending = gift().claim();
    expect(owned723()).toBe(0);
    expect(gift().status).toBe('available');
    confirm('ok');
    expect(await pending).toBe(true);
    expect(owned723()).toBe(1);
    expect(gift().status).toBe('claimed');
  });

  it('cliques repetidos e requisições simultâneas viram uma única chamada e uma única cópia', async () => {
    await available();
    api.claimChristmasGift.mockResolvedValue('ok');
    const results = await Promise.all([gift().claim(), gift().claim(), gift().claim()]);
    expect(results).toEqual([true, true, true]);
    expect(api.claimChristmasGift).toHaveBeenCalledTimes(1);
    expect(owned723()).toBe(1);
    expect(await gift().claim()).toBe(false); // depois de resgatado não há novo envio
    expect(api.claimChristmasGift).toHaveBeenCalledTimes(1);
  });

  it('falha de rede no resgate: nada é marcado como recebido e dá para tentar de novo', async () => {
    await available();
    api.claimChristmasGift.mockRejectedValueOnce(new Error('network'));
    expect(await gift().claim()).toBe(false);
    expect(gift().status).toBe('available');
    expect(owned723()).toBe(0);
    api.claimChristmasGift.mockResolvedValueOnce('ok');
    expect(await gift().claim()).toBe(true);
    expect(owned723()).toBe(1);
  });

  it('servidor respondeu "already_claimed" (retry após queda de rede): conta como resgatado sem 2ª cópia', async () => {
    await available();
    api.claimChristmasGift.mockResolvedValue('already_claimed');
    expect(await gift().claim()).toBe(true);
    expect(owned723()).toBe(1);
  });
});

describe('Presente de Natal — interface', () => {
  const menu = (extra: Record<string, unknown> = {}) => renderToStaticMarkup(createElement(TitleScreen, { onStart: vi.fn(), onDeck: vi.fn(), onOpenFreeDuel: vi.fn(), onOpenSpecialEvents: vi.fn(), ...extra }));

  it('o baú só aparece no menu quando o app libera o presente e nunca na tela de login', () => {
    expect(menu()).not.toContain('menu-christmas-gift');
    expect(menu({ onOpenChristmasGift: vi.fn() })).toContain('data-testid="menu-christmas-gift"');
    expect(menu({ onOpenChristmasGift: vi.fn(), authContent: createElement('div') })).not.toContain('menu-christmas-gift');
  });

  it('a tela do presente reaproveita a animação do baú, com ações finais ocultas até a revelação', () => {
    const markup = renderToStaticMarkup(createElement(ChristmasGiftScreen, { onViewDeck: vi.fn(), onBack: vi.fn() }));
    expect(markup).toContain('data-testid="christmas-gift"');
    expect(markup).toContain('millennium-welcome__canvas');
    expect(markup).toContain('data-testid="menu-snow"'); // a neve do menu continua na tela do presente
    expect(markup).toContain('millennium-welcome__actions is-pending');
    expect(markup).not.toContain('data-testid="christmas-gift-actions"');

    expect(markup).toMatch(/<footer[^>]*aria-hidden="true"/);
  });

  it('a tela original da Caixa do Milênio continua sem presente e sem gate', () => {
    const welcome = readFileSync('src/components/MillenniumWelcomeScreen.tsx', 'utf8');
    expect(welcome).not.toMatch(/beforeBurst|christmas|santa/i);
    expect(welcome).toContain('deckSrc: `${CHEST_ASSETS}/deck.webp`');
  });
});

/** Instância mínima da animação (sem canvas) para exercitar o ciclo de tremor → explosão. */
function shaking(opt: Record<string, unknown>, gate: 'pending' | 'ok' | 'fail' | null) {
  const anim = Object.create(MillenniumChestAnimation.prototype) as Record<string, any>;
  Object.assign(anim, {
    opt: { shakeDuration: 1, ...opt }, L: { Wc: 100, cx: 0, cy: 0, bottom: 0, closedH: 10 }, state: 'shaking', stateT: 0, phase: 0,
    time: 0, shake: { rot: 0, ox: 0, oy: 0, glow: 0 }, sparkAcc: 0, particles: [], _gate: gate, _completeResolvers: [],
    _emit: vi.fn(), _setState(s: string) { this.state = s; }, _startBurst: vi.fn(), reset: vi.fn(),
  });
  return anim;
}

describe('animação do baú: gate opcional da revelação', () => {
  it('sem gate (fluxo original) explode ao fim do tremor, exatamente como antes', () => {
    const anim = shaking({}, null);
    anim._update(0.5); expect(anim._startBurst).not.toHaveBeenCalled();
    anim._update(0.6); expect(anim._startBurst).toHaveBeenCalledTimes(1);
  });

  it('com gate pendente continua tremendo; confirmado, explode', () => {
    const anim = shaking({ beforeBurst: vi.fn() }, 'pending');
    anim._update(3); expect(anim._startBurst).not.toHaveBeenCalled();
    anim._gate = 'ok';
    anim._update(0.1); expect(anim._startBurst).toHaveBeenCalledTimes(1);
  });

  it('gate recusado cancela na hora, volta ao início e avisa onAbort sem revelar a carta', () => {
    const onAbort = vi.fn();
    const anim = shaking({ beforeBurst: vi.fn(), onAbort }, 'fail');
    anim._update(0.1);
    expect(anim._startBurst).not.toHaveBeenCalled();
    expect(anim.reset).toHaveBeenCalled();
    expect(onAbort).toHaveBeenCalledTimes(1);
  });
});

describe('neve no diálogo do evento de Natal (Dartz)', () => {
  it('só a variante do Dartz tem neve; os demais diálogos continuam sem', async () => {
    const { SimonIntro } = await import('../components/SimonIntro');
    const dialogues = [{ speaker: 'DARTZ', text: 'x' }] as never;
    const render = (variant: 'dartz' | 'iona' | 'simon') => renderToStaticMarkup(createElement(SimonIntro, { onComplete: vi.fn(), dialogues, variant }));
    expect(render('dartz')).toContain('simon-intro__snow');
    expect(render('iona')).not.toContain('simon-intro__snow');
    expect(render('simon')).not.toContain('simon-intro__snow');
  });
});
