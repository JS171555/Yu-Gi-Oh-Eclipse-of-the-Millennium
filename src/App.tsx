import { useCallback, useState } from 'react';
import { Arena } from './components/Arena';
import { DuelEntry } from './components/DuelEntry';
import { GameSplash } from './components/GameSplash';
import { SimonIntro } from './components/SimonIntro';
import { TitleScreen } from './components/TitleScreen';
import { useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';

/** O fluxo de entrada leva da tela da logo ao diálogo de Simon, ao menu e então ao duelo. */
export function App() {
  const game = useGameStore((s) => s.game);
  const [splashComplete, setSplashComplete] = useState(false);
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
  if (!splashComplete) return <GameSplash onComplete={() => setSplashComplete(true)} />;
  if (!introComplete) return <SimonIntro onComplete={() => setIntroComplete(true)} />;
  return <TitleScreen onStart={startDemo} />;
}
