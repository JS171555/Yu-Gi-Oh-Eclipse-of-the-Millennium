/**
 * Efeitos sonoros a partir de arquivos de áudio (os enviados pelo dono do jogo), tocados via Web Audio.
 * `precarregar` baixa e decodifica antes de precisar; `tocar` dispara na hora (ou com atraso, em segundos).
 */
import { obterContexto } from './menuSound';

export interface SomArquivo {
  precarregar: () => void;
  tocar: (atrasoS?: number) => void;
}

export function criarSomArquivo(url: string, volume = 0.9): SomArquivo {
  let buffer: AudioBuffer | null = null;
  let carregando = false;

  const precarregar = (): void => {
    if (buffer || carregando || typeof window === 'undefined') return;
    const ctx = obterContexto();
    if (!ctx) return;
    carregando = true;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((dados) => ctx.decodeAudioData(dados))
      .then((b) => { buffer = b; })
      .catch(() => undefined)
      .finally(() => { carregando = false; });
  };

  const tocar = (atrasoS = 0): void => {
    const ctx = obterContexto();
    if (!ctx) return;
    if (!buffer) {
      precarregar();
      return;
    }
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const fonte = ctx.createBufferSource();
      fonte.buffer = buffer;
      const ganho = ctx.createGain();
      ganho.gain.value = volume;
      fonte.connect(ganho).connect(ctx.destination);
      fonte.start(ctx.currentTime + Math.max(0, atrasoS));
    } catch {
      // áudio é só um acabamento: nunca pode atrapalhar o duelo
    }
  };

  return { precarregar, tocar };
}
