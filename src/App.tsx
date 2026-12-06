import { useCallback, useEffect, useRef, useState } from 'react';
import { Arena } from './components/Arena';
import { DeckEditor } from './components/DeckEditor';
import { DuelEntry } from './components/DuelEntry';
import { FreeDuelScreen } from './components/FreeDuelScreen';
import { GameSplash } from './components/GameSplash';
import { SimonIntro } from './components/SimonIntro';
import { TitleScreen } from './components/TitleScreen';
import { SIMON_POST_DUEL_DIALOGUES } from './data/simonIntro';
import { useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';
import { getSimonDefeatCount, hasDefeatedSimon, recordSimonVictory } from './ui/freeDuelProgress';
import { shouldShowSimonPostDuelDialogue, type DuelOrigin } from './ui/storyFlow';
import { useUiStore } from './ui/uiStore';

type EntryPhase = 'idle' | 'duelists' | 'field' | 'scene' | 'lp';
type OpeningStep = 'splash' | 'menu' | 'deck' | 'free-duel' | 'simon' | 'simon-post-duel';

/** Fluxo inicial e telas do menu; o Free Duel reutiliza o fluxo normal de duelo. */
export function App() {
  const game = useGameStore((s) => s.game);
  const [openingStep, setOpeningStep] = useState<OpeningStep>('splash');
  const [menuIntroSeen, setMenuIntroSeen] = useState(false);
  const [simonUnlocked, setSimonUnlocked] = useState(() => hasDefeatedSimon());
  const [simonDefeatCount, setSimonDefeatCount] = useState(() => getSimonDefeatCount());
  const victoryRecordedForCurrentGame = useRef(false);
  const duelOriginRef = useRef<DuelOrigin>(null);
  const [entryPhase, setEntryPhase] = useState<EntryPhase>('idle');

  useEffect(() => {
    if (!game?.winner) {
      victoryRecordedForCurrentGame.current = false;
      return;
    }
    if (victoryRecordedForCurrentGame.current) return;
    if (recordSimonVictory(game, 'Simon Muran')) {
      victoryRecordedForCurrentGame.current = true;
      setSimonUnlocked(true);
      setSimonDefeatCount((count) => Math.max(count + 1, getSimonDefeatCount()));
    }
  }, [game]);

  const startDuel = useCallback(() => {
    setEntryPhase('duelists');
    startNewDuel();
  }, []);
  const enterSimonIntro = useCallback(() => {
    duelOriginRef.current = 'demo';
    setOpeningStep('simon');
  }, []);
  const startFreeDuel = useCallback(() => {
    duelOriginRef.current = 'free-duel';
    startDuel();
  }, [startDuel]);
  const enterDeckEditor = useCallback(() => {
    duelOriginRef.current = null;
    setMenuIntroSeen(true);
    setOpeningStep('deck');
  }, []);
  const enterFreeDuel = useCallback(() => {
    duelOriginRef.current = null;
    setMenuIntroSeen(true);
    setOpeningStep('free-duel');
  }, []);
  const backToMenu = useCallback(() => {
    duelOriginRef.current = null;
    setMenuIntroSeen(true);
    setOpeningStep('menu');
  }, []);
  const returnToMenu = useCallback(() => {
    const currentGame = useGameStore.getState().game;
    const continueSimonStory = shouldShowSimonPostDuelDialogue(duelOriginRef.current, currentGame);
    duelOriginRef.current = null;
    useGameStore.getState().leaveGame();
    setEntryPhase('idle');
    setMenuIntroSeen(true);
    setOpeningStep(continueSimonStory ? 'simon-post-duel' : 'menu');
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
    return <TitleScreen onStart={enterSimonIntro} onDeck={enterDeckEditor} onOpenFreeDuel={enterFreeDuel} skipIntro={menuIntroSeen} />;
  }
  if (openingStep === 'deck') return <DeckEditor onBack={backToMenu} />;
  if (openingStep === 'free-duel') {
    return <FreeDuelScreen simonUnlocked={simonUnlocked} simonDefeatCount={simonDefeatCount} onBack={backToMenu} onSelectSimon={startFreeDuel} />;
  }
  if (openingStep === 'simon') return <SimonIntro onComplete={startDuel} />;
  return (
    <SimonIntro
      onComplete={backToMenu}
      dialogues={SIMON_POST_DUEL_DIALOGUES}
      sceneLabel="Diálogo após a vitória contra Simon Muran"
      dataTestId="simon-post-duel-dialogue"
      finalPrompt="TOQUE PARA VOLTAR AO MENU"
    />
  );
}
