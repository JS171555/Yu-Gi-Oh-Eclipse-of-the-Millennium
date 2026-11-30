import { Arena } from './components/Arena';
import { TitleScreen } from './components/TitleScreen';
import { useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';

/** Duas telas: inicial e duelo (o resultado é um painel sobre a arena). */
export function App() {
  const started = useGameStore((s) => s.game !== null);
  return started ? <Arena /> : <TitleScreen onStart={startNewDuel} />;
}
