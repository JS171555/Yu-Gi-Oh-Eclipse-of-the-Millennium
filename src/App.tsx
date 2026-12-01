import { useState } from 'react';
import { Arena } from './components/Arena';
import { SimonIntro } from './components/SimonIntro';
import { TitleScreen } from './components/TitleScreen';
import { useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';

/** A introdução antecede a tela inicial; o estado da batalha permanece inalterado. */
export function App() {
  const started = useGameStore((s) => s.game !== null);
  const [introComplete, setIntroComplete] = useState(false);

  if (started) return <Arena />;
  if (!introComplete) return <SimonIntro onComplete={() => setIntroComplete(true)} />;
  return <TitleScreen onStart={startNewDuel} />;
}
