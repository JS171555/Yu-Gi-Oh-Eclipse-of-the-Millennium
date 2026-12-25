/**
 * Trilha do menu: loop original (sintetizado e gravado em /assets/audio/menu-theme.mp3).
 * Toca via Web Audio para o loop não ter pausa. Navegadores só liberam áudio depois de um toque,
 * então a música começa no primeiro toque/tecla se ainda estiver bloqueada.
 */
const ARQUIVO = '/assets/audio/menu-theme.mp3';
const VOLUME = 0.55;
const ENTRADA_S = 2.2;
const SAIDA_S = 0.9;

let contexto: AudioContext | null = null;
let buffer: AudioBuffer | null = null;
let carregando: Promise<AudioBuffer | null> | null = null;
let fonte: AudioBufferSourceNode | null = null;
let ganho: GainNode | null = null;
let quer = false;
let ouvindoGesto = false;
let ouvindoVisibilidade = false;

function criarContexto(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (contexto) return contexto;
  const Construtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Construtor) return null;
  try {
    contexto = new Construtor();
  } catch {
    contexto = null;
  }
  return contexto;
}

function carregar(ctx: AudioContext): Promise<AudioBuffer | null> {
  if (buffer) return Promise.resolve(buffer);
  carregando ??= fetch(ARQUIVO)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((dados) => ctx.decodeAudioData(dados))
    .then((b) => { buffer = b; return b; })
    .catch(() => { carregando = null; return null; });
  return carregando;
}

function aoGesto(): void {
  window.removeEventListener('pointerdown', aoGesto, true);
  window.removeEventListener('keydown', aoGesto, true);
  ouvindoGesto = false;
  if (quer) void tocar();
}

function aoMudarVisibilidade(): void {
  if (!contexto) return;
  if (document.hidden) void contexto.suspend().catch(() => undefined);
  else if (quer) void contexto.resume().catch(() => undefined);
}

async function tocar(): Promise<void> {
  const ctx = criarContexto();
  if (!ctx || fonte) return;
  if (!ouvindoVisibilidade) {
    ouvindoVisibilidade = true;
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
  }
  try {
    if (ctx.state === 'suspended') await ctx.resume();
  } catch {
    // continua suspenso: espera o próximo gesto
  }
  if (ctx.state !== 'running') {
    if (!ouvindoGesto) {
      ouvindoGesto = true;
      window.addEventListener('pointerdown', aoGesto, true);
      window.addEventListener('keydown', aoGesto, true);
    }
    return;
  }
  const dados = await carregar(ctx);
  if (!dados || !quer || fonte) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(VOLUME, ctx.currentTime + ENTRADA_S);
  const f = ctx.createBufferSource();
  f.buffer = dados;
  f.loop = true;
  f.connect(g).connect(ctx.destination);
  f.start();
  fonte = f;
  ganho = g;
}

/** Começa a trilha do menu (com fade-in). Pode ser chamada várias vezes. */
export function iniciarMusicaMenu(): void {
  quer = true;
  void tocar();
}

/** Para a trilha com fade-out. */
export function pararMusicaMenu(): void {
  quer = false;
  const ctx = contexto;
  const f = fonte;
  const g = ganho;
  fonte = null;
  ganho = null;
  if (!ctx || !f || !g) return;
  try {
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + SAIDA_S);
    f.stop(t + SAIDA_S + 0.05);
  } catch {
    try { f.stop(); } catch { /* já parou */ }
  }
}
