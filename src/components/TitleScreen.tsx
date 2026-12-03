import { db } from '../data';
import { Crown, Flame, Play, Sparkles } from '../ui/icons';

/** Tela inicial: nome do jogo, oponente e botão COMEÇAR BATALHA. */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  const simon = db.getDuelist(1);
  return (
    <main className="title-screen-enter bg-desert relative grid min-h-dvh place-items-center overflow-hidden px-4 py-8 text-center">
      {/* Composição temática: pirâmide, sol e brilho (sem artes protegidas) */}
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 w-full opacity-60" viewBox="0 0 800 300" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <defs>
          <linearGradient id="pyr" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d9b25a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#3a2a12" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <circle cx="400" cy="120" r="70" fill="#d9b25a" opacity="0.18" />
        <polygon points="400,40 560,300 240,300" fill="url(#pyr)" stroke="#d9b25a" strokeOpacity="0.5" />
        <polygon points="640,150 760,300 520,300" fill="url(#pyr)" opacity="0.6" />
        <polygon points="150,170 270,300 30,300" fill="url(#pyr)" opacity="0.6" />
        <rect x="0" y="290" width="800" height="10" fill="#d9b25a" opacity="0.25" />
      </svg>

      <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center gap-5">
        <Sparkles className="h-8 w-8 text-gold" aria-hidden />
        <h1 className="font-display text-4xl font-black leading-tight sm:text-6xl">
          <span className="gold-text block">FORBIDDEN</span>
          <span className="gold-text block">MEMORIES</span>
        </h1>
        <p className="font-display text-sm tracking-[0.35em] text-sand/80">DUEL EXPERIENCE</p>

        <section className="panel w-full p-4 text-left" aria-label="Seu primeiro desafio">
          <div className="flex items-center gap-3">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-gold bg-lapis text-gold">
              <Crown className="h-7 w-7" aria-hidden />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-gold-dim">Primeiro oponente</p>
              <h2 className="font-display text-2xl font-bold text-gold" data-testid="opponent-name">{simon.name}</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-sand/85">
            Um duelo completo de 8000 pontos de vida. Monte fusões, escolha a estrela guardiã certa e vença o
            deck original de {simon.name} antes que ele esgote o seu.
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-sand/70">
            <li><Flame className="mr-1 inline h-3 w-3" aria-hidden />Decks de 40 cartas</li>
            <li>Mão de 5 cartas</li>
            <li>Uma jogada por turno</li>
          </ul>
        </section>

        <button type="button" onClick={onStart} className="btn-gold flex items-center gap-2 px-8 py-3 text-lg" data-testid="start-battle">
          <Play className="h-5 w-5" aria-hidden /> COMEÇAR BATALHA
        </button>
      </div>
    </main>
  );
}
