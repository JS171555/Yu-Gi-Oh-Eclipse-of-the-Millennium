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
  it('mostra o templo apagado atrás do texto da opção Demo, sem iniciar a entrada', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, menuProps()));

    expect(markup).toContain('class="main-menu__orb-temple"');
    expect(markup).not.toContain('is-launching');
    expect(markup).not.toContain('is-option-launching');
    expect(markup.indexOf('main-menu__orb-temple')).toBeLessThan(markup.indexOf('main-menu__orb-mark'));
  });

  it('anima a entrada do menu com a classe is-reveal e a respeita nas regras de movimento reduzido', async () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, { ...menuProps(), entering: true }));
    expect(markup).toContain('main-menu-screen is-entering is-reveal');
    expect(renderToStaticMarkup(createElement(TitleScreen, menuProps()))).not.toContain('is-reveal');
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/index.css', 'utf8');
    expect(css).toContain('.main-menu-screen.is-reveal .main-menu__circular-nav');
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.main-menu-screen\.is-reveal/);
    expect(css).toContain(":root[data-motion='reduced'] .main-menu-screen.is-reveal");
  });

  it('exibe a marca e a navegação circular com as nove opções na ordem correta', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, menuProps()));
    const buttons = [...markup.matchAll(/<button\b[^>]*>/g)].map(([button]) => button);
    const carousel = buttons.filter((button) => !button.includes('main-menu__utility') && !button.includes('main-menu__corner'));

    expect(carousel).toHaveLength(3);
    expect(carousel[0]).toContain('data-testid="menu-previous"');
    expect(carousel[1]).toContain('data-testid="menu-demo"');
    expect(carousel[2]).toContain('data-testid="menu-next"');
    expect(buttons.filter((button) => button.includes('main-menu__utility')).map((button) => /data-testid="menu-(\w+)"/.exec(button)?.[1])).toEqual(['deck', 'profile', 'friends', 'oracle', 'settings', 'logout']);
    expect(buttons.filter((button) => button.includes('main-menu__corner')).map((button) => /data-testid="menu-([\w-]+)"/.exec(button)?.[1])).toEqual(['card-shop', 'special-events']);
    expect(markup).toContain('data-testid="menu-special-events"');
    expect(markup).toContain('src="/assets/menu/duel-title-logo-christmas.webp"');
    expect(markup).toContain('alt="Yu-Gi-Oh Eclipse of the Millennium"');
    expect(markup).toContain('data-menu-order="demo,campaign,free-duel,online"');
    expect(markup).toContain('aria-label="Navegação principal"');
    expect(markup).toContain('<strong>DEMO</strong>');
    expect(markup).toContain('data-action="start-battle"');
    expect(markup).not.toContain('main-menu__option');
    expect(markup).toContain('main-menu__utilities');
    // Sem handler o botão fica inerte; com onOpenProfile ele abre o perfil.
    expect(/<button\b[^>]*data-testid="menu-profile"[^>]*>/.exec(markup)?.[0]).toContain('disabled');
    expect(/<button\b[^>]*data-testid="menu-profile"[^>]*>/.exec(renderToStaticMarkup(createElement(TitleScreen, { ...menuProps(), onOpenProfile: vi.fn() })))?.[0]).not.toContain('disabled');
    expect(markup).not.toContain('COMEÇAR BATALHA');
    expect(markup).toContain('aria-label="Seleção de modos de jogo"');
    expect(markup).not.toContain('SELECT A MODE TO CONTINUE');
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

  it('mantém Card Shop e Eventos Especiais como botões fixos nos cantos inferiores, fora do carrossel', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, menuProps()));
    expect(markup).toContain('special-events');
    expect(markup).toContain('data-menu-order="demo,campaign,free-duel,online"');
  });

  it('renderiza o acesso ao PvP com aviso de testes, fila e retorno ao menu', () => {
    vi.stubGlobal('localStorage', { getItem: vi.fn(() => 'Duelista'), setItem: vi.fn() });
    const markup = renderToStaticMarkup(createElement(OnlinePvpScreen, { onBack: vi.fn(), onOpenDeck: vi.fn() }));

    expect(markup).toContain('PvP Online em fase de testes');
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
