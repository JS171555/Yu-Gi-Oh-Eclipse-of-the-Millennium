import { afterEach, describe, expect, it, vi } from 'vitest';
import { readPvpPlayerName, savePvpPlayerName } from '../ui/pvpStorage';
import { subscribeToMediaQuery } from '../ui/hooks';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('compatibilidade com armazenamento local indisponível', () => {
  it('usa um nome padrão e continua sem erro quando o acesso ao storage é negado', () => {
    const blockedWindow = Object.defineProperty({}, 'localStorage', {
      get() { throw new DOMException('Storage blocked', 'SecurityError'); },
    });
    vi.stubGlobal('window', blockedWindow);

    expect(readPvpPlayerName()).toBe('Duelista');
    expect(() => savePvpPlayerName('Atem')).not.toThrow();
  });

  it('usa o padrão em um ambiente sem window', () => {
    vi.stubGlobal('window', undefined);

    expect(readPvpPlayerName()).toBe('Duelista');
    expect(() => savePvpPlayerName('Atem')).not.toThrow();
  });
});

describe('compatibilidade de listeners de media query', () => {
  it('usa addEventListener quando disponível', () => {
    let listener: (() => void) | undefined;
    const mediaQuery = {
      matches: true,
      addEventListener: vi.fn((_event: string, callback: () => void) => { listener = callback; }),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList;
    const onChange = vi.fn();
    vi.stubGlobal('window', { matchMedia: vi.fn(() => mediaQuery) });

    const unsubscribe = subscribeToMediaQuery('(min-width: 768px)', onChange);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(mediaQuery.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    listener?.();
    unsubscribe();
    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('usa addListener em implementações legadas', () => {
    let listener: (() => void) | undefined;
    const mediaQuery = {
      matches: false,
      addListener: vi.fn((callback: () => void) => { listener = callback; }),
      removeListener: vi.fn(),
    } as unknown as MediaQueryList;
    const onChange = vi.fn();
    vi.stubGlobal('window', { matchMedia: vi.fn(() => mediaQuery) });

    const unsubscribe = subscribeToMediaQuery('(min-width: 768px)', onChange);
    expect(mediaQuery.addListener).toHaveBeenCalledWith(expect.any(Function));
    expect(onChange).toHaveBeenLastCalledWith(false);
    listener?.();
    unsubscribe();
    expect(mediaQuery.removeListener).toHaveBeenCalledWith(expect.any(Function));
  });

  it('não lança erro quando matchMedia está ausente', () => {
    vi.stubGlobal('window', {});

    expect(() => subscribeToMediaQuery('(min-width: 768px)', vi.fn())).not.toThrow();
  });
});
