/**
 * Som do fogo da Fake Trap: toca uma vez, no instante em que o fogo começa a queimar a carta.
 * Usa só o arquivo enviado (/assets/audio/trap-burn.mp3), sem som sintético.
 */
import { obterContexto } from './menuSound';

const ARQUIVO = '/assets/audio/trap-burn.mp3';
const VOLUME = 0.9;

let som: AudioBuffer | null = null;
let carregando = false;

/** Baixa e decodifica o arquivo com antecedência (o fogo começa 1,65 s depois da carta aparecer). */
export function precarregarSomFogo(): void {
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

export function tocarSomFogo(): void {
  const ctx = obterContexto();
  if (!ctx) return;
  if (!som) {
    precarregarSomFogo();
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
