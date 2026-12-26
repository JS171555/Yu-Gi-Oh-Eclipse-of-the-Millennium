/**
 * Som de pegar uma carta no editor de deck: toca uma vez, no instante em que a carta "desgruda" da tela
 * e passa a ser arrastada. Usa só o arquivo enviado (/assets/audio/deck-drag.mp3), sem som sintético.
 */
import { obterContexto } from './menuSound';
import { criarSomArquivo } from './sfxArquivo';

/** Soltar a carta arrastada no editor de deck. */
export const somSoltarCarta = criarSomArquivo('/assets/audio/deck-drop.mp3', 0.9);

const ARQUIVO = '/assets/audio/deck-drag.mp3';
const VOLUME = 0.9;

let som: AudioBuffer | null = null;
let carregando = false;

/** Baixa e decodifica o arquivo antes de precisar dele, para tocar sem atraso no momento certo. */
export function precarregarSomArrasto(): void {
  if (som || carregando || typeof window === 'undefined') return;
  const ctx = obterContexto();
  if (!ctx) return;
  carregando = true;
  fetch(ARQUIVO)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((dados) => ctx.decodeAudioData(dados))
    .then((b) => { som = b; })
    .catch(() => undefined)
    .finally(() => { carregando = false; });
}

export function tocarSomArrasto(): void {
  const ctx = obterContexto();
  if (!ctx) return;
  if (!som) {
    precarregarSomArrasto();
    return;
  }
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const fonte = ctx.createBufferSource();
    fonte.buffer = som;
    const ganho = ctx.createGain();
    ganho.gain.value = VOLUME;
    fonte.connect(ganho).connect(ctx.destination);
    fonte.start();
  } catch {
    // áudio é só um acabamento
  }
}
