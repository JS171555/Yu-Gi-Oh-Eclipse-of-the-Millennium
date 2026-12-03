import { useCallback, useState } from 'react';
import { Arena } from './components/Arena';
import { DuelEntry } from './components/DuelEntry';
import { SimonIntro } from './components/SimonIntro';
import { TitleScreen } from './components/TitleScreen';
import { useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';

/** O fluxo de entrada leva do diálogo de Simon ao menu e então à abertura simétrica do duelo. */
export function App() {
  const game = useGameStore((s) => s.game);
  const [introComplete, setIntroComplete] = useState(false);
  const [duelEntryActive, setDuelEntryActive] = useState(false);
  const startDemo = useCallback(() => {
    setDuelEntryActive(true);
    startNewDuel();
  }, []);
  const finishDuelEntry = useCallback(() => setDuelEntryActive(false), []);

  if (game) {
    return (
      <>
        <Arena onRestart={startDemo} />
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
  if (!introComplete) return <SimonIntro onComplete={() => setIntroComplete(true)} />;
  return <TitleScreen onStart={startDemo} />;
}
