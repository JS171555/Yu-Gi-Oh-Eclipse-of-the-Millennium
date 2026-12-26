/**
 * Som da apresentação dos duelistas (DuelEntry, 3,9 s): apenas o golpe de espada enviado
 * (/assets/audio/duel-entry-slice.mp3), sem nenhum som sintético por cima.
 * O pico do corte fica a ~0,35 s dentro do arquivo; ele começa 0,62 s depois da animação para cair
 * na chegada dos duelistas ao centro (~1,0 s).
 */
import { obterContexto } from './menuSound';

const ARQUIVO = '/assets/audio/duel-entry-slice.mp3';
const ATRASO_S = 0.62;
const VOLUME = 0.9;

let golpe: AudioBuffer | null = null;
let carregando = false;
let ultimaVez = 0;

/** Baixa e decodifica o arquivo antes de precisar dele (o som é sincronizado com a animação). */
export function precarregarSomApresentacao(): void {
  if (golpe || carregando || typeof window === 'undefined') return;
  const ctx = obterContexto();
  if (!ctx) return;
  carregando = true;
  fetch(ARQUIVO)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((dados) => ctx.decodeAudioData(dados))
    .then((b) => { golpe = b; })
    .catch(() => undefined)
    .finally(() => { carregando = false; });
}

export function tocarSomApresentacao(): void {
  const ctx = obterContexto();
  if (!ctx) return;
  const agora = performance.now();
  if (agora - ultimaVez < 1500) return; // StrictMode/remontagem não toca duas vezes
  ultimaVez = agora;
  if (!golpe) {
    precarregarSomApresentacao();
    return;
  }
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const fonte = ctx.createBufferSource();
    fonte.buffer = golpe;
    const ganho = ctx.createGain();
    ganho.gain.value = VOLUME;
    fonte.connect(ganho).connect(ctx.destination);
    fonte.start(ctx.currentTime + ATRASO_S);
  } catch {
    // áudio é só um acabamento
  }
}
