/**
 * Som único de toque dos botões do menu: um "tic" curto de cristal com uma pontinha metálica,
 * sintetizado na hora (nenhum arquivo de áudio, nada para baixar). Soa igual em qualquer botão.
 */
type ContextoAudio = AudioContext;

let contexto: ContextoAudio | null = null;
let ultimoToque = 0;

export function obterContexto(): ContextoAudio | null {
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

/** Monta o som no grafo de áudio dado (também usado para renderizar a prévia offline). */
export function montarSomMenu(ctx: BaseAudioContext, destino: AudioNode, t: number): void {
    const saida = ctx.createGain();
    saida.gain.setValueAtTime(0.0001, t);
    saida.gain.exponentialRampToValueAtTime(0.32, t + 0.004);
    saida.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    saida.connect(destino);

    // corpo: dois tons que sobem rápido (o "tic" de pedra polida)
    const corpo = ctx.createOscillator();
    corpo.type = 'triangle';
    corpo.frequency.setValueAtTime(660, t);
    corpo.frequency.exponentialRampToValueAtTime(990, t + 0.05);
    const gCorpo = ctx.createGain();
    gCorpo.gain.setValueAtTime(0.9, t);
    gCorpo.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    corpo.connect(gCorpo).connect(saida);

    // brilho metálico: parcial alta e curta, levemente desafinada
    const brilho = ctx.createOscillator();
    brilho.type = 'sine';
    brilho.frequency.setValueAtTime(2373, t);
    const gBrilho = ctx.createGain();
    gBrilho.gain.setValueAtTime(0.35, t);
    gBrilho.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    brilho.connect(gBrilho).connect(saida);

    corpo.start(t);
    brilho.start(t);
    corpo.stop(t + 0.2);
    brilho.stop(t + 0.26);
}

/** Toca o som do menu. Silencioso se o navegador bloquear o áudio ou se for chamado em rajada. */
export function tocarSomMenu(): void {
  const ctx = obterContexto();
  if (!ctx) return;
  const agora = performance.now();
  if (agora - ultimoToque < 60) return; // evita sobreposição em toques duplos
  ultimoToque = agora;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    montarSomMenu(ctx, ctx.destination, ctx.currentTime);
  } catch {
    // áudio é só um acabamento: nunca pode atrapalhar o toque no botão
  }
}

/** Para ligar num contêiner: toca o som quando um botão habilitado dentro dele recebe o clique. */
export function aoTocarBotaoDoMenu(evento: { target: EventTarget | null }): void {
  const alvo = evento.target as Element | null;
  const botao = alvo && typeof alvo.closest === 'function' ? alvo.closest('button') : null;
  if (!botao || botao.disabled || botao.getAttribute('aria-disabled') === 'true') return;
  tocarSomMenu();
}

/** Som do botão de voltar: o mesmo timbre do toque, mas descendo (fecha em vez de abrir). */
export function montarSomVoltar(ctx: BaseAudioContext, destino: AudioNode, t: number): void {
  const saida = ctx.createGain();
  saida.gain.setValueAtTime(0.0001, t);
  saida.gain.exponentialRampToValueAtTime(0.3, t + 0.004);
  saida.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  saida.connect(destino);

  const corpo = ctx.createOscillator();
  corpo.type = 'triangle';
  corpo.frequency.setValueAtTime(880, t);
  corpo.frequency.exponentialRampToValueAtTime(494, t + 0.09);
  const gCorpo = ctx.createGain();
  gCorpo.gain.setValueAtTime(0.9, t);
  gCorpo.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  corpo.connect(gCorpo).connect(saida);

  const brilho = ctx.createOscillator();
  brilho.type = 'sine';
  brilho.frequency.setValueAtTime(1580, t);
  brilho.frequency.exponentialRampToValueAtTime(1180, t + 0.12);
  const gBrilho = ctx.createGain();
  gBrilho.gain.setValueAtTime(0.28, t);
  gBrilho.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  brilho.connect(gBrilho).connect(saida);

  corpo.start(t);
  brilho.start(t);
  corpo.stop(t + 0.24);
  brilho.stop(t + 0.3);
}

export function tocarSomVoltar(): void {
  const ctx = obterContexto();
  if (!ctx) return;
  const agora = performance.now();
  if (agora - ultimoToque < 60) return;
  ultimoToque = agora;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    montarSomVoltar(ctx, ctx.destination, ctx.currentTime);
  } catch {
    // áudio é só um acabamento
  }
}

const SELETOR_VOLTAR = '.screen-return, .btn-menu-return, .auth-back, .online-back, .shop-back, .settings-back, .special-events-screen__back';

/** Escuta o app inteiro: qualquer botão de voltar habilitado toca o som de voltar. Devolve a função que desliga. */
export function instalarSomVoltar(): () => void {
  if (typeof document === 'undefined') return () => undefined;
  const aoClicar = (evento: Event): void => {
    const alvo = evento.target as Element | null;
    const botao = alvo && typeof alvo.closest === 'function' ? alvo.closest(SELETOR_VOLTAR) : null;
    if (!botao) return;
    const b = botao as HTMLButtonElement;
    if (b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    tocarSomVoltar();
  };
  document.addEventListener('click', aoClicar, true);
  return () => document.removeEventListener('click', aoClicar, true);
}

/** Som de passar a fala: dois toques suaves de sino de pedra, o segundo uma terça acima ("ti-tim"). */
export function montarSomDialogo(ctx: BaseAudioContext, destino: AudioNode, t: number): void {
  const nota = (freq: number, inicio: number, ganhoNota: number): void => {
    const saida = ctx.createGain();
    saida.gain.setValueAtTime(0.0001, inicio);
    saida.gain.exponentialRampToValueAtTime(ganhoNota, inicio + 0.005);
    saida.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.22);
    saida.connect(destino);

    const corpo = ctx.createOscillator();
    corpo.type = 'triangle';
    corpo.frequency.setValueAtTime(freq, inicio);
    corpo.connect(saida);

    const harmonico = ctx.createOscillator();
    harmonico.type = 'sine';
    harmonico.frequency.setValueAtTime(freq * 2.76, inicio); // parcial de sino
    const gH = ctx.createGain();
    gH.gain.setValueAtTime(0.3, inicio);
    gH.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.12);
    harmonico.connect(gH).connect(saida);

    corpo.start(inicio);
    harmonico.start(inicio);
    corpo.stop(inicio + 0.24);
    harmonico.stop(inicio + 0.24);
  };
  nota(784, t, 0.2);
  nota(988, t + 0.075, 0.24);
}

export function tocarSomDialogo(): void {
  const ctx = obterContexto();
  if (!ctx) return;
  const agora = performance.now();
  if (agora - ultimoToque < 60) return;
  ultimoToque = agora;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    montarSomDialogo(ctx, ctx.destination, ctx.currentTime);
  } catch {
    // áudio é só um acabamento
  }
}
