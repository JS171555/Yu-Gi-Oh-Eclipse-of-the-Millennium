/**
 * Som da apresentação dos duelistas (DuelEntry, 3,9 s), sincronizado com a animação:
 *  0,27 s  os dois duelistas entram de lados opostos (whoosh em cada lado)
 *  0,3–1,3 s  o selo gira (pad sombrio crescendo) e o feixe de luz se abre (brilho subindo)
 *  ~1,0 s  os duelistas chegam ao centro (dois impactos graves e secos, um de cada lado)
 *  ~1,29 s  o emblema VS aparece (golpe enorme, crash metálico e sinos dissonantes)
 *  depois  cauda de brilho até a cena clarear.
 * Tudo sintetizado com Web Audio (sem arquivos), original.
 */
import { obterContexto } from './menuSound';

function ruido(ctx: BaseAudioContext, segundos: number): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * segundos);
  const b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0);
  let semente = 1234567;
  for (let i = 0; i < n; i++) {
    semente = (semente * 1664525 + 1013904223) >>> 0; // gerador fixo: o som é sempre o mesmo
    d[i] = (semente / 0xffffffff) * 2 - 1;
  }
  return b;
}

function curvaSaturacao(quantidade: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = ((1 + quantidade) * x) / (1 + quantidade * Math.abs(x));
  }
  return c;
}

function painel(ctx: BaseAudioContext, destino: AudioNode, pan: number): AudioNode {
  if (typeof ctx.createStereoPanner !== 'function') return destino;
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  p.connect(destino);
  return p;
}

function whoosh(ctx: BaseAudioContext, saida: AudioNode, t: number, pan: number): void {
  const fonte = ctx.createBufferSource();
  fonte.buffer = ruido(ctx, 1.2);
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.Q.value = 2.6;
  filtro.frequency.setValueAtTime(4600, t);
  filtro.frequency.exponentialRampToValueAtTime(180, t + 0.72);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.95, t + 0.34);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
  fonte.connect(filtro).connect(g).connect(painel(ctx, saida, pan));
  fonte.start(t);
  fonte.stop(t + 1.0);
}

function impacto(ctx: BaseAudioContext, saida: AudioNode, t: number, pan: number, f0: number, forca: number, dur: number): void {
  const alvo = painel(ctx, saida, pan);
  const corpo = ctx.createOscillator();
  corpo.type = 'sine';
  corpo.frequency.setValueAtTime(f0 * 3.2, t);
  corpo.frequency.exponentialRampToValueAtTime(f0, t + 0.12);
  const gc = ctx.createGain();
  gc.gain.setValueAtTime(0.0001, t);
  gc.gain.exponentialRampToValueAtTime(forca, t + 0.006);
  gc.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  corpo.connect(gc).connect(alvo);
  corpo.start(t);
  corpo.stop(t + dur + 0.05);

  const estalo = ctx.createBufferSource();
  estalo.buffer = ruido(ctx, 0.4);
  const fl = ctx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.setValueAtTime(7000, t);
  fl.frequency.exponentialRampToValueAtTime(260, t + 0.22);
  const ge = ctx.createGain();
  ge.gain.setValueAtTime(forca * 0.95, t);
  ge.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  estalo.connect(fl).connect(ge).connect(alvo);
  estalo.start(t);
  estalo.stop(t + 0.4);
}

function sino(ctx: BaseAudioContext, saida: AudioNode, t: number, freq: number, ganho: number, dur: number): void {
  for (const [razao, peso] of [[1, 1], [2.76, 0.5], [5.4, 0.28], [8.9, 0.14]] as const) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * razao, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(ganho * peso, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (0.6 + razao * 0.25));
    o.connect(g).connect(saida);
    o.start(t);
    o.stop(t + dur);
  }
}

/** Monta a apresentação inteira no grafo dado, começando em `t0` (também usado para renderizar a prévia offline). */
export function montarSomApresentacao(ctx: BaseAudioContext, destino: AudioNode, t0: number, golpe: AudioBuffer | null = null): void {
  const mestre = ctx.createGain();
  mestre.gain.value = 0.62;
  const satura = ctx.createWaveShaper();
  satura.curve = curvaSaturacao(5);
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -20;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.25;
  // limitador final: nada passa de ~-2 dB, nem a soma do golpe de espada com os impactos
  const limitador = ctx.createDynamicsCompressor();
  limitador.threshold.value = -6;
  limitador.knee.value = 0;
  limitador.ratio.value = 20;
  limitador.attack.value = 0.001;
  limitador.release.value = 0.12;
  const saida = ctx.createGain();
  saida.gain.value = 0.85;
  compressor.connect(limitador);
  limitador.connect(saida).connect(destino);
  mestre.connect(satura).connect(compressor);

  // 0 → 1,3 s: rumor grave que cresce até o emblema e some devagar
  const rumor = ctx.createOscillator();
  rumor.type = 'sine';
  rumor.frequency.setValueAtTime(38, t0);
  rumor.frequency.exponentialRampToValueAtTime(52, t0 + 1.3);
  const gr = ctx.createGain();
  gr.gain.setValueAtTime(0.0001, t0);
  gr.gain.exponentialRampToValueAtTime(0.9, t0 + 1.25);
  gr.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.0);
  rumor.connect(gr).connect(mestre);
  rumor.start(t0);
  rumor.stop(t0 + 3.1);

  // Golpe de espada (arquivo enviado): o pico do corte (~0,35 s no arquivo) cai na chegada dos duelistas, ~1,0 s.
  // Sem o arquivo carregado, cada lado ganha um whoosh sintético no lugar.
  if (golpe) {
    const corte = ctx.createBufferSource();
    corte.buffer = golpe;
    const gcorte = ctx.createGain();
    gcorte.gain.value = 0.7;
    corte.connect(gcorte).connect(compressor); // sem a saturação: o arquivo soa como foi enviado
    corte.start(t0 + 0.62);
  } else {
    whoosh(ctx, mestre, t0 + 0.27, -0.85);
    whoosh(ctx, mestre, t0 + 0.27, 0.85);
  }

  // 0,3 → 1,3 s: pad do selo (D menor, mesma tonalidade da trilha) crescendo
  const pad = ctx.createGain();
  pad.gain.setValueAtTime(0.0001, t0 + 0.3);
  pad.gain.exponentialRampToValueAtTime(0.3, t0 + 1.3);
  pad.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.5);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(380, t0 + 0.3);
  lp.frequency.exponentialRampToValueAtTime(2400, t0 + 1.3);
  lp.connect(pad).connect(mestre);
  for (const [f, d] of [[146.83, -6], [146.83, 7], [220, -5], [220, 6], [293.66, -7], [349.23, 5]] as const) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t0 + 0.3);
    o.detune.value = d;
    const gv = ctx.createGain();
    gv.gain.value = 0.22;
    o.connect(gv).connect(lp);
    o.start(t0 + 0.3);
    o.stop(t0 + 3.6);
  }

  // 0,5 → 1,64 s: brilho do feixe de luz abrindo (varredura aguda subindo)
  const feixe = ctx.createOscillator();
  feixe.type = 'sine';
  feixe.frequency.setValueAtTime(520, t0 + 0.5);
  feixe.frequency.exponentialRampToValueAtTime(3100, t0 + 1.64);
  const gf = ctx.createGain();
  gf.gain.setValueAtTime(0.0001, t0 + 0.5);
  gf.gain.exponentialRampToValueAtTime(0.07, t0 + 1.4);
  gf.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
  feixe.connect(gf).connect(mestre);
  feixe.start(t0 + 0.5);
  feixe.stop(t0 + 2.5);

  // ~1,0 s: os duelistas chegam ao centro
  impacto(ctx, mestre, t0 + 0.98, -0.6, 62, 1.0, 0.85);
  impacto(ctx, mestre, t0 + 1.02, 0.6, 68, 1.0, 0.85);

  // 1,29 s: emblema — golpe grande e sinos (D5 + A5), com cauda
  impacto(ctx, mestre, t0 + 1.29, 0, 42, 1.0, 1.9);
  impacto(ctx, mestre, t0 + 1.29, 0, 84, 0.8, 0.9);
  // crash metálico seco no emblema
  const crash = ctx.createBufferSource();
  crash.buffer = ruido(ctx, 1.4);
  const fc = ctx.createBiquadFilter();
  fc.type = 'highpass';
  fc.frequency.value = 2400;
  const gcr = ctx.createGain();
  gcr.gain.setValueAtTime(0.0001, t0 + 1.29);
  gcr.gain.exponentialRampToValueAtTime(0.55, t0 + 1.296);
  gcr.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
  crash.connect(fc).connect(gcr).connect(mestre);
  crash.start(t0 + 1.29);
  crash.stop(t0 + 2.7);
  sino(ctx, mestre, t0 + 1.29, 587.33, 0.12, 2.6);
  sino(ctx, mestre, t0 + 1.31, 622.25, 0.07, 2.4); // segunda menor: tensão
  sino(ctx, mestre, t0 + 1.33, 880, 0.08, 2.4);
}

const ARQUIVO_GOLPE = '/assets/audio/duel-entry-slice.mp3';
let golpe: AudioBuffer | null = null;
let carregandoGolpe = false;

/** Baixa e decodifica o golpe de espada antes de precisar dele (o som da apresentação é sincronizado ao milissegundo). */
export function precarregarSomApresentacao(): void {
  if (golpe || carregandoGolpe || typeof window === 'undefined') return;
  const ctx = obterContexto();
  if (!ctx) return;
  carregandoGolpe = true;
  fetch(ARQUIVO_GOLPE)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((dados) => ctx.decodeAudioData(dados))
    .then((b) => { golpe = b; })
    .catch(() => undefined)
    .finally(() => { carregandoGolpe = false; });
}

let ultimaVez = 0;

export function tocarSomApresentacao(): void {
  const ctx = obterContexto();
  if (!ctx) return;
  const agora = performance.now();
  if (agora - ultimaVez < 1500) return; // StrictMode/remontagem não toca duas vezes
  ultimaVez = agora;
  if (!golpe) precarregarSomApresentacao();
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    montarSomApresentacao(ctx, ctx.destination, ctx.currentTime + 0.02, golpe);
  } catch {
    // áudio é só um acabamento
  }
}
