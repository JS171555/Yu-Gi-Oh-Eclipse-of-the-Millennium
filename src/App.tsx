import { useCallback, useState } from 'react';
import { Arena } from './components/Arena';
import { DuelEntry } from './components/DuelEntry';
import { GameSplash } from './components/GameSplash';
import { SimonIntro } from './components/SimonIntro';
import { TitleScreen } from './components/TitleScreen';
import { useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';
import { useUiStore } from './ui/uiStore';

type EntryPhase = 'idle' | 'duelists' | 'field' | 'scene' | 'lp';

/** Fluxo inicial: logo Konami, menu, diálogo de Simon e então a entrada do duelo. */
export function App() {
  const game = useGameStore((s) => s.game);
  const [openingStep, setOpeningStep] = useState<'splash' | 'menu' | 'simon'>('splash');
  const [entryPhase, setEntryPhase] = useState<EntryPhase>('idle');
  const startDuel = useCallback(() => {
    setEntryPhase('duelists');
    startNewDuel();
  }, []);
  const enterSimonIntro = useCallback(() => setOpeningStep('simon'), []);
  const finishDuelistPresentation = useCallback(() => setEntryPhase('field'), []);
  const finishFieldEntry = useCallback(() => setEntryPhase('scene'), []);
  const finishSceneReveal = useCallback(() => {
    const initialHandCount = useGameStore.getState().game?.players.player.hand.length ?? 0;
    if (initialHandCount > 0) useUiStore.getState().setFreshDraw(initialHandCount);
    setEntryPhase('lp');
  }, []);
  const finishLpReveal = useCallback(() => setEntryPhase('idle'), []);

  if (game) {
    if (entryPhase === 'duelists') {
      return (
        <DuelEntry
          playerName={game.players.player.name}
          opponentName={game.players.opponent.name}
          onComplete={finishDuelistPresentation}
        />
      );
    }
    return (
      <Arena
        onRestart={startDuel}
        introActive={entryPhase === 'field'}
        onIntroComplete={finishFieldEntry}
        sceneRevealActive={entryPhase === 'scene'}
        onSceneRevealComplete={finishSceneReveal}
        lpRevealActive={entryPhase === 'lp'}
        onLpRevealComplete={finishLpReveal}
      />
    );
  }
  if (openingStep === 'splash') return <GameSplash onComplete={() => setOpeningStep('menu')} />;
  if (openingStep === 'menu') return <TitleScreen onStart={enterSimonIntro} />;
  return <SimonIntro onComplete={startDuel} />;
}
