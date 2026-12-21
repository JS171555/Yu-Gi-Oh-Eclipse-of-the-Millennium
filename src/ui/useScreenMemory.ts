import { useEffect, useLayoutEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { forgetScreen, recallScreenState, recallScroll, rememberScreenState, rememberScroll, type ScrollEntry } from './navigationHistory';

/** useState que sobrevive à desmontagem da tela: ao voltar, recomeça do último valor. */
export function useRememberedState<T>(screen: string, key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const saved = recallScreenState<T>(screen, key);
    if (saved !== undefined) return saved;
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });
  useEffect(() => { rememberScreenState(screen, key, value); }, [screen, key, value]);
  return [value, setValue];
}

function describe(element: Element): ScrollEntry['target'] & object {
  return { tag: element.tagName, className: typeof element.className === 'string' ? element.className : '', scrollKey: (element as HTMLElement).dataset?.scrollKey ?? '' };
}

function findElement(target: Exclude<ScrollEntry['target'], 'window'>): Element | null {
  if (target.scrollKey) return document.querySelector(`[data-scroll-key="${CSS.escape(target.scrollKey)}"]`);
  for (const candidate of Array.from(document.getElementsByTagName(target.tag))) {
    if (typeof candidate.className === 'string' && candidate.className === target.className) return candidate;
  }
  return null;
}

/**
 * Grava a posição de rolagem (página e contêineres) enquanto `screen` está ativa e a restaura
 * quando ela reaparece. `fresh` descarta a memória (entrada nova, não um "Voltar").
 */
export function useScrollMemory(screen: string | null): void {
  useLayoutEffect(() => {
    if (!screen) return;
    const restore = () => {
      for (const entry of recallScroll(screen)) {
        if (entry.target === 'window') window.scrollTo(entry.left, entry.top);
        else {
          const element = findElement(entry.target);
          if (element) { element.scrollTop = entry.top; element.scrollLeft = entry.left; }
        }
      }
    };
    restore();
    // Animações de entrada e imagens podem alterar a altura logo após a montagem.
    let second = 0;
    const first = requestAnimationFrame(() => { restore(); second = requestAnimationFrame(restore); });
    const onScroll = (event: Event) => {
      const node = event.target;
      if (node === document || node === document.documentElement || node === document.body) {
        rememberScroll(screen, 'window', { target: 'window', top: window.scrollY, left: window.scrollX });
        return;
      }
      if (!(node instanceof Element)) return;
      const target = describe(node) as Exclude<ScrollEntry['target'], 'window'>;
      rememberScroll(screen, `${target.tag}|${target.scrollKey}|${target.className}`, { target, top: node.scrollTop, left: node.scrollLeft });
    };
    document.addEventListener('scroll', onScroll, true);
    return () => {
      cancelAnimationFrame(first);
      if (second) cancelAnimationFrame(second);
      document.removeEventListener('scroll', onScroll, true);
    };
  }, [screen]);
}

export { forgetScreen };
