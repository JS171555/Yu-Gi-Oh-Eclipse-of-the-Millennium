/**
 * Música de fundo do app. A trilha do menu (loop original em /assets/audio/menu-theme.mp3) continua tocando
 * nas telas de navegação, só mais baixa ("de fundo"), e volta ao volume normal ao retornar ao menu.
 * Shop, PvP online, Demo e Extra podem ter trilha própria: basta colocar o arquivo em `TRILHAS` abaixo.
 * Enquanto uma dessas telas não tem arquivo, ela usa a trilha do menu em volume de fundo.
 *
 * Toca via Web Audio (loop sem pausa). Navegadores só liberam áudio depois de um toque, então a música
 * começa no primeiro toque/tecla se ainda estiver bloqueada.
 */
export type Faixa = 'login' | 'menu' | 'duelo' | 'duelo-iona' | 'shop' | 'online' | 'demo' | 'extra';
export type Nivel = 'normal' | 'fundo';
export interface AlvoMusica { faixa: Faixa; nivel: Nivel }

/** Arquivo de cada faixa. Faixas ausentes caem na trilha do menu, em volume de fundo. */
export const TRILHAS: Partial<Record<Faixa, string>> = {
  login: '/assets/audio/login-theme.mp3', // mesma trilha do menu, só com pads e drone (sem instrumentos)
  menu: '/assets/audio/menu-theme.mp3',
  duelo: '/assets/audio/duelo-dartz.mp3', // trilha de duelo em loop (Duelo_Dartz)
  'duelo-iona': '/assets/audio/duelo-iona.mp3', // duelo contra a Iona (Duelo_Iona)
  shop: '/assets/audio/shop-theme.mp3', // Card Shop: trilha exclusiva
  // online: '/assets/audio/online-theme.mp3',
  // demo: '/assets/audio/demo-theme.mp3',
  extra: '/assets/audio/extra-theme.mp3', // tela Extra: flauta solo, triste
};

const VOLUME: Record<Nivel, number> = { normal: 0.55, fundo: 0.16 };
/** Fade-out ao fim do duelo, quando a tela de resultado aparece. */
export const SAIDA_DUELO_S = 2.2;
const ENTRADA_S = 2.2;
const TROCA_S = 0.9;

/**
 * Qual música cada tela pede. `null` = silêncio (aberturas e diálogos).
 * Em duelo, a trilha toca enquanto o duelo está rolando (`duelando`) e some quando ele acaba
 * ou durante a apresentação dos duelistas.
 */
export function musicaDaTela(tela: string, emDuelo: boolean, duelando = false, contraIona = false): AlvoMusica | null {
  if (emDuelo) return duelando ? { faixa: contraIona ? 'duelo-iona' : 'duelo', nivel: 'normal' } : null;
  switch (tela) {
    case 'auth':
      return { faixa: 'login', nivel: 'normal' };
    case 'menu':
      return { faixa: 'menu', nivel: 'normal' };
    case 'card-shop': return { faixa: 'shop', nivel: 'normal' };
    case 'online': return { faixa: 'online', nivel: 'normal' };
    case 'demo-finale': return { faixa: 'demo', nivel: 'normal' };
    case 'special-events': return { faixa: 'extra', nivel: 'normal' };
    case 'welcome':
    case 'settings':
    case 'profile':
    case 'friends':
    case 'public-profile':
    case 'deck':
    case 'free-duel':
    case 'christmas-gift':
      return { faixa: 'menu', nivel: 'fundo' };
    default:
      return null;
  }
}

/** Arquivo e volume realmente usados: faixa sem arquivo vira trilha do menu em volume de fundo. */
export function resolverAlvo(alvo: AlvoMusica): { arquivo: string; nivel: Nivel } {
  const proprio = TRILHAS[alvo.faixa];
  if (proprio) return { arquivo: proprio, nivel: alvo.nivel };
  return { arquivo: TRILHAS.menu as string, nivel: 'fundo' };
}

let contexto: AudioContext | null = null;
const buffers = new Map<string, AudioBuffer>();
const carregando = new Map<string, Promise<AudioBuffer | null>>();
let fonte: AudioBufferSourceNode | null = null;
let ganho: GainNode | null = null;
let arquivoAtual: string | null = null;
let pedido: { arquivo: string; nivel: Nivel } | null = null;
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

function carregar(ctx: AudioContext, arquivo: string): Promise<AudioBuffer | null> {
  const pronto = buffers.get(arquivo);
  if (pronto) return Promise.resolve(pronto);
  let p = carregando.get(arquivo);
  if (!p) {
    p = fetch(arquivo)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((dados) => ctx.decodeAudioData(dados))
      .then((b) => { buffers.set(arquivo, b); return b; })
      .catch(() => { carregando.delete(arquivo); return null; });
    carregando.set(arquivo, p);
  }
  return p;
}

function aoGesto(): void {
  window.removeEventListener('pointerdown', aoGesto, true);
  window.removeEventListener('keydown', aoGesto, true);
  ouvindoGesto = false;
  void aplicar();
}

function aoMudarVisibilidade(): void {
  if (!contexto) return;
  if (document.hidden) void contexto.suspend().catch(() => undefined);
  else if (pedido) void contexto.resume().catch(() => undefined);
}

function sumir(f: AudioBufferSourceNode, g: GainNode, ctx: AudioContext, segundos: number): void {
  try {
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + segundos);
    f.stop(t + segundos + 0.05);
  } catch {
    try { f.stop(); } catch { /* já parou */ }
  }
}

async function aplicar(): Promise<void> {
  const alvo = pedido;
  const ctx = criarContexto();
  if (!alvo || !ctx) return;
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
  // mesma trilha tocando: só ajusta o volume (de fundo ↔ normal)
  if (fonte && ganho && arquivoAtual === alvo.arquivo) {
    const t = ctx.currentTime;
    ganho.gain.cancelScheduledValues(t);
    ganho.gain.setValueAtTime(Math.max(ganho.gain.value, 0.0001), t);
    ganho.gain.exponentialRampToValueAtTime(VOLUME[alvo.nivel], t + TROCA_S);
    return;
  }
  const dados = await carregar(ctx, alvo.arquivo);
  if (!dados || pedido !== alvo) return;
  if (fonte && ganho) sumir(fonte, ganho, ctx, TROCA_S);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(VOLUME[alvo.nivel], ctx.currentTime + ENTRADA_S);
  const f = ctx.createBufferSource();
  f.buffer = dados;
  f.loop = true;
  f.connect(g).connect(ctx.destination);
  f.start();
  fonte = f;
  ganho = g;
  arquivoAtual = alvo.arquivo;
}

/** Define a música do momento (ou `null` para silêncio). Pode ser chamada a cada troca de tela. */
export function definirMusica(alvo: AlvoMusica | null, saidaS: number = TROCA_S): void {
  if (!alvo) {
    pedido = null;
    const ctx = contexto;
    const f = fonte;
    const g = ganho;
    fonte = null;
    ganho = null;
    arquivoAtual = null;
    if (ctx && f && g) sumir(f, g, ctx, saidaS);
    return;
  }
  pedido = resolverAlvo(alvo);
  void aplicar();
}
