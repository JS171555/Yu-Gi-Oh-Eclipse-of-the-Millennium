import { useCallback, useState } from 'react';
import { Arena } from './components/Arena';
import { DeckEditor } from './components/DeckEditor';
import { DuelEntry } from './components/DuelEntry';
import { GameSplash } from './components/GameSplash';
import { SimonIntro } from './components/SimonIntro';
import { TitleScreen } from './components/TitleScreen';
import { useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';
import { useUiStore } from './ui/uiStore';

type EntryPhase = 'idle' | 'duelists' | 'field' | 'scene' | 'lp';
type OpeningStep = 'splash' | 'menu' | 'deck' | 'simon';

/** Fluxo inicial: logo Konami, menu, diálogo de Simon e então a entrada do duelo. */
export function App() {
  const game = useGameStore((s) => s.game);
  const [openingStep, setOpeningStep] = useState<OpeningStep>('splash');
  const [menuIntroSeen, setMenuIntroSeen] = useState(false);
  const [entryPhase, setEntryPhase] = useState<EntryPhase>('idle');
  const startDuel = useCallback(() => {
    setEntryPhase('duelists');
    startNewDuel();
  }, []);
  const enterSimonIntro = useCallback(() => setOpeningStep('simon'), []);
  const enterDeckEditor = useCallback(() => {
    setMenuIntroSeen(true);
    setOpeningStep('deck');
  }, []);
  const backToMenu = useCallback(() => {
    setMenuIntroSeen(true);
    setOpeningStep('menu');
  }, []);
  const returnToMenu = useCallback(() => {
    useGameStore.getState().leaveGame();
    setEntryPhase('idle');
    setMenuIntroSeen(true);
    setOpeningStep('menu');
  }, []);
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
        onMenu={returnToMenu}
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
  if (openingStep === 'menu') {
    return <TitleScreen onStart={enterSimonIntro} onDeck={enterDeckEditor} skipIntro={menuIntroSeen} />;
  }
  if (openingStep === 'deck') return <DeckEditor onBack={backToMenu} />;
  return <SimonIntro onComplete={startDuel} />;
}
