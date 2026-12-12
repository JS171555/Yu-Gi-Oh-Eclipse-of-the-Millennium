import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DuelEntry } from '../components/DuelEntry';
import { ResultOverlay } from '../components/ResultOverlay';
import { TitleScreen } from '../components/TitleScreen';
import { OnlinePvpScreen } from '../components/OnlinePvpScreen';
import { SettingsScreen } from '../components/SettingsScreen';
import type { GameState } from '../types/game';

const menuProps = () => ({ onStart: vi.fn(), onDeck: vi.fn(), onOpenFreeDuel: vi.fn(), onOpenSpecialEvents: vi.fn(), onOpenOnline: vi.fn() });

describe('fluxo do menu principal e abertura do duelo', () => {
  it('exibe a marca do projeto, cinco modos, Free Duel, Deck e o acesso a Eventos Especiais', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, menuProps()));
    const buttons = [...markup.matchAll(/<button\b[^>]*>/g)].map(([button]) => button);

    expect(buttons).toHaveLength(7);
    expect(buttons[0]).toContain('data-testid="menu-demo"');
    expect(markup).toContain('src="/assets/menu/duel-title-logo.webp"');
    expect(markup).toContain('alt="Yu-Gi-Oh Eclipse of the Millennium"');
    for (const mode of ['campaign']) {
      const button = buttons.find((item) => item.includes(`data-testid="menu-${mode}"`));
      expect(button).toBeDefined();
      expect(button).toContain('aria-disabled="true"');
      expect(button).not.toContain('disabled=""');
    }
    const online = buttons.find((item) => item.includes('data-testid="menu-online-mode"'));
    expect(online).toBeDefined();
    expect(online).not.toContain('aria-disabled="true"');
    const freeDuel = buttons.find((item) => item.includes('data-testid="menu-free-duel"'));
    expect(freeDuel).toBeDefined();
    expect(freeDuel).not.toContain('aria-disabled="true"');
    expect(freeDuel).not.toContain('disabled=""');
    expect(freeDuel).toContain('is-free-duel');
    const deck = buttons.find((item) => item.includes('data-testid="menu-deck"'));
    expect(deck).toBeDefined();
    expect(deck).not.toContain('aria-disabled="true"');
    expect(deck).not.toContain('disabled=""');
    expect(deck).toContain('is-deck');
    expect(markup).not.toContain('MONTAR DECK');
    const demo = buttons.find((item) => item.includes('data-testid="menu-demo"'));
    expect(demo).toBeDefined();
    expect(demo).not.toContain('disabled=""');
    expect(markup).toContain('<strong>DEMO</strong>');
    expect(markup).not.toContain('COMEÇAR BATALHA');
    expect(markup).toContain('Online mode');
    expect(markup).toContain('aria-label="Seleção de modos de jogo"');
    expect(markup).toContain('class="main-menu__utilities"');
    expect(markup).toContain('aria-label="Utilidades do menu"');
    expect(markup).not.toContain('main-menu__option-icon');
    expect(markup).not.toContain('main-menu__option-index');
    for (const removedIndex of ['01', '02', '03', '04', '05']) {
      expect(markup).not.toContain(`>${removedIndex}<`);
    }
    expect(markup).not.toContain('EPISODE 01');
    expect(markup).not.toContain('ANCIENT DUELS');
    expect(markup).not.toContain('SELECT A MODE TO CONTINUE');
    expect(buttons.map((button) => button.match(/data-testid="menu-([a-z-]+)"/)?.[1]).filter((id) => id && id !== 'iona-gift'))
      .toEqual(['demo', 'campaign', 'free-duel', 'deck', 'online-mode', 'settings']);
    expect(buttons.find((button) => button.includes('data-testid="menu-iona-gift"'))).toContain('aria-label="Eventos especiais"');
    expect(buttons.find((button) => button.includes('data-testid="menu-settings"'))).toContain('aria-label="Abrir configurações"');
    for (const removedContent of ['Yi-Gi-Oh Project', 'Forbidden Memories — Duel Experience', 'FM Duel', 'FORBIDDEN', 'MEMORIES', 'PRIMEIRO OPONENTE', 'Simon Muran', 'Konami', 'MODO DE JOGO']) {
      expect(markup).not.toContain(removedContent);
    }
  });

  it('renderiza sem classes de animação de entrada ou saída', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, menuProps()));
    for (const animationClass of ['title-screen-enter', 'is-returning', 'is-leaving', 'is-deck-leaving', 'is-iona-leaving']) {
      expect(markup).not.toContain(animationClass);
    }
  });

  it('entra suavemente depois da logo, sem animar ao voltar de outras telas', () => {
    const entering = renderToStaticMarkup(createElement(TitleScreen, { ...menuProps(), entering: true }));
    const returning = renderToStaticMarkup(createElement(TitleScreen, menuProps()));
    expect(entering).toContain('main-menu-screen is-entering');
    expect(returning).toContain('class="main-menu-screen"');
    expect(returning).not.toContain('is-entering');
  });

  it('mantém o acesso a Eventos Especiais no menu após a vitória sobre Iona', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, menuProps()));
    expect(markup).toContain('data-testid="menu-iona-gift"');
    expect(markup).toContain('title="Eventos especiais"');
  });

  it('renderiza o acesso ao PvP com aviso de testes, fila e retorno ao menu', () => {
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => 'Duelista'), setItem: vi.fn() });
    const markup = renderToStaticMarkup(createElement(OnlinePvpScreen, { onBack: vi.fn(), onOpenDeck: vi.fn() }));

    expect(markup).toContain('Modo Online em fase de testes');
    expect(markup).toContain('data-testid="online-pvp-screen"');
    expect(markup).toContain('Entrar na fila PvP');
    expect(markup).toContain('aria-label="Voltar ao menu"');
    expect(markup).toContain('Deck ativo');
  });

  it('renderiza a tela minimalista de configurações com efeitos e movimento reduzido', () => {
    const markup = renderToStaticMarkup(createElement(SettingsScreen, { onBack: vi.fn() }));

    expect(markup).toContain('data-testid="settings-screen"');
    expect(markup).toContain('Efeitos visuais');
    expect(markup).toContain('Completo');
    expect(markup).toContain('Animações, efeitos e partículas.');
    expect(markup).toContain('Reduzido');
    expect(markup).toContain('Animações e efeitos, sem partículas.');
    expect(markup).toContain('Desativado');
    expect(markup).toContain('Somente animações.');
    expect(markup).toContain('Movimento reduzido');
    expect(markup).toContain('Restaurar padrão');
    expect(markup).toContain('settings-back btn-ghost btn-menu-return');
    expect(markup).toContain('Voltar ao menu');
  });

  it('apresenta os dois duelistas e usa retratos distintos na entrada da partida', () => {
    const markup = renderToStaticMarkup(createElement(DuelEntry, {
      playerName: 'Yugi',
      opponentName: 'Simon Muran',
      onComplete: vi.fn(),
    }));

    expect(markup).toContain('Yugi');
    expect(markup).toContain('Simon Muran');
    expect(markup).toContain('/assets/portraits/yugi-muto-centered.webp');
    expect(markup).toContain('/assets/portraits/simon-muran-centered.webp');
    expect(markup).toContain('data-testid="duel-entry-sigil"');
    expect(markup).toContain('<h1>VS</h1>');
    expect(markup).toContain('OPPONENT · CHALLENGER');
    expect(markup).toContain('PLAYER · DUELIST');
  });

  it('exibe YOU WIN com resumo da partida e ação para jogar novamente', () => {
    const game = {
      winner: 'player',
      winReason: 'life-points',
      turn: 9,
      players: { player: { lp: 8000 }, opponent: { name: 'Simon Muran', lp: 0 } },
    } as unknown as GameState;
    const markup = renderToStaticMarkup(createElement(ResultOverlay, { game, onRestart: vi.fn(), onMenu: vi.fn() }));

    expect(markup).toContain('YOU WIN');
    expect(markup).toContain('Os pontos de vida do oponente chegaram a zero.');
    expect(markup).not.toContain('TURNO');
    expect(markup).not.toContain('SEUS LP');
    expect(markup).not.toContain('Simon Muran · LP');
    expect(markup).not.toContain('result-card__stats');
    expect(markup).toContain('JOGAR NOVAMENTE');
    expect(markup).toContain('data-testid="result-menu"');
    expect(markup).toContain('Voltar ao menu');
    expect(markup).toContain('aria-label="Voltar ao menu"');
  });

  it('mantém a tela de resultado sem botões quando a continuação automática está ativa', () => {
    const game = {
      winner: 'player',
      winReason: 'life-points',
      turn: 9,
      players: { player: { lp: 8000 }, opponent: { name: 'Simon Muran', lp: 0 } },
    } as unknown as GameState;
    const markup = renderToStaticMarkup(createElement(ResultOverlay, {
      game,
      onRestart: vi.fn(),
      onMenu: vi.fn(),
      autoContinueAfterMs: 3000,
      onAutoContinue: vi.fn(),
    }));

    expect(markup).toContain('data-testid="result-overlay"');
    expect(markup).toContain('YOU WIN');
    expect(markup).not.toContain('JOGAR NOVAMENTE');
    expect(markup).not.toContain('data-testid="result-menu"');
    expect(markup).not.toContain('Voltar ao menu');
  });

  it('exibe YOU LOSE com o motivo correspondente quando o oponente vence', () => {
    const game = {
      winner: 'opponent',
      winReason: 'life-points',
      turn: 12,
      players: { player: { lp: 0 }, opponent: { name: 'Simon Muran', lp: 8000 } },
    } as unknown as GameState;
    const markup = renderToStaticMarkup(createElement(ResultOverlay, { game, onRestart: vi.fn(), onMenu: vi.fn() }));

    expect(markup).toContain('YOU LOSE');
    expect(markup).toContain('Seus pontos de vida chegaram a zero.');
    expect(markup).toContain('data-testid="play-again"');
  });
});
