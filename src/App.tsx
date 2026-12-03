import { useCallback, useState } from 'react';
import { Arena } from './components/Arena';
import { DuelEntry } from './components/DuelEntry';
import { GameSplash } from './components/GameSplash';
import { SimonIntro } from './components/SimonIntro';
import { TitleScreen } from './components/TitleScreen';
import { useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';

/** Fluxo inicial: logo Konami, menu, diálogo de Simon e então a entrada do duelo. */
export function App() {
  const game = useGameStore((s) => s.game);
  const [openingStep, setOpeningStep] = useState<'splash' | 'menu' | 'simon'>('splash');
  const [duelEntryActive, setDuelEntryActive] = useState(false);
  const startDuel = useCallback(() => {
    setDuelEntryActive(true);
    startNewDuel();
  }, []);
  const enterSimonIntro = useCallback(() => setOpeningStep('simon'), []);
  const finishDuelEntry = useCallback(() => setDuelEntryActive(false), []);

  if (game) {
    return (
      <>
        <Arena onRestart={startDuel} introActive={duelEntryActive} />
        {duelEntryActive ? (
          <DuelEntry
            playerName={game.players.player.name}
            opponentName={game.players.opponent.name}
            onComplete={finishDuelEntry}
          />
        ) : null}
      </>
    );
  }
  if (openingStep === 'splash') return <GameSplash onComplete={() => setOpeningStep('menu')} />;
  if (openingStep === 'menu') return <TitleScreen onStart={enterSimonIntro} />;
  return <SimonIntro onComplete={startDuel} />;
}
