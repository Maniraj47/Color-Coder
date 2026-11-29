import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ColorId,
  DifficultyLevel,
  FeedbackType,
  GameMode,
  GuessRow,
  HintMode,
  MultiplayerRoomState,
  SavedGameSnapshot,
  SHELL_THEMES,
  ShellThemeId,
  TOTAL_GUESS_ROWS,
} from './types/game';
import {
  analyzeDeductionState,
  evaluateGuessRow,
  generateCampaignLevelCode,
  generateRandomSecretCode,
} from './utils/gameLogic';
import { hardwareAudio } from './utils/soundEngine';
import { CreateRoomSettings, PeerDuelManager } from './utils/peerMultiplayer';
import { StudioThreeBackdrop } from './components/StudioThreeBackdrop';
import { Console3D } from './components/Console3D';
import { StartMenuScreen } from './components/StartMenuScreen';
import { MultiplayerModal } from './components/MultiplayerModal';
import { SolverDrawer } from './components/SolverDrawer';
import {
  Palette,
  Users,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  X,
  RotateCcw,
  Volume2,
  VolumeX,
  Lock,
  Home,
} from 'lucide-react';

const SAVED_GAME_STORAGE_KEY = 'sd_saved_game_v2';

function createEmptyGuesses(): GuessRow[] {
  return Array.from({ length: TOTAL_GUESS_ROWS }, () => ({
    pegs: [null, null, null, null],
    feedback: ['NONE', 'NONE', 'NONE', 'NONE'],
    submitted: false,
  }));
}

export default function App() {
  // Screen State: TITLE_MENU (Start -> New Game / Load Game) vs CONSOLE_PLAY
  const [screenView, setScreenView] = useState<'TITLE_MENU' | 'CONSOLE_PLAY'>('TITLE_MENU');

  // Hardware Shell State
  const [shellTheme, setShellTheme] = useState<ShellThemeId>(() => {
    const saved = localStorage.getItem('sd_shell_theme') as ShellThemeId | null;
    return saved && SHELL_THEMES[saved] ? saved : 'CLASSIC_WHITE';
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('sd_sound_enabled');
    return saved !== null ? saved === 'true' : true;
  });
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  // Core Game Session State
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('MEDIUM');
  const [gameMode, setGameMode] = useState<GameMode>('SOLO_CAMPAIGN');
  const [currentLevel, setCurrentLevel] = useState<number>(() => {
    const saved = Number(localStorage.getItem('sd_current_level'));
    return saved >= 1 && saved <= 600 ? saved : 1;
  });
  const [allowDuplicates, setAllowDuplicates] = useState<boolean>(false);
  const [hintMode, setHintMode] = useState<HintMode>('INDIRECT');
  const [secretCode, setSecretCode] = useState<ColorId[]>(() =>
    generateCampaignLevelCode(1, false).secretCode
  );
  const [guesses, setGuesses] = useState<GuessRow[]>(() => createEmptyGuesses());
  const [activeRowIndex, setActiveRowIndex] = useState<number>(0);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [gameStatus, setGameStatus] = useState<'PLAYING' | 'VICTORY' | 'DEFEAT'>('PLAYING');
  const [timeRemaining, setTimeRemaining] = useState<number>(120);
  const [highlightedHintSlot, setHighlightedHintSlot] = useState<{
    row: number;
    slot: number;
  } | null>(null);

  // Saved Game Snapshot for "LOAD GAME"
  const [savedGameSnapshot, setSavedGameSnapshot] = useState<SavedGameSnapshot | null>(
    () => {
      try {
        const raw = localStorage.getItem(SAVED_GAME_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as SavedGameSnapshot;
        if (parsed && Array.isArray(parsed.guesses) && parsed.guesses.length === TOTAL_GUESS_ROWS) {
          return parsed;
        }
        return null;
      } catch {
        return null;
      }
    }
  );

  // Modals / Drawers State
  const [isSolverOpen, setIsSolverOpen] = useState<boolean>(false);
  const [isMultiplayerOpen, setIsMultiplayerOpen] = useState<boolean>(false);
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);

  // Serverless WebRTC P2P 2-Device Multiplayer State
  const [localPlayerId] = useState<string>(() => {
    const existing = sessionStorage.getItem('sd_player_id');
    if (existing) return existing;
    const created = `p_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem('sd_player_id', created);
    return created;
  });
  const [playerName, setPlayerName] = useState<string>(() => {
    return localStorage.getItem('sd_player_name') || 'Player 1';
  });
  const [multiplayerRoom, setMultiplayerRoom] = useState<MultiplayerRoomState | null>(null);
  const [p2pStatus, setP2pStatus] = useState<'IDLE' | 'CONNECTING' | 'CONNECTED'>('IDLE');
  const [multiplayerError, setMultiplayerError] = useState<string | null>(null);
  const peerManagerRef = useRef<PeerDuelManager | null>(null);

  // Sync audio state
  useEffect(() => {
    hardwareAudio.setEnabled(soundEnabled);
    localStorage.setItem('sd_sound_enabled', String(soundEnabled));
  }, [soundEnabled]);

  // Detect mobile viewport
  useEffect(() => {
    const handleResize = () => {
      setIsMobileViewport(window.innerWidth < 640);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Persist shell theme & level
  useEffect(() => {
    localStorage.setItem('sd_shell_theme', shellTheme);
  }, [shellTheme]);

  useEffect(() => {
    localStorage.setItem('sd_current_level', String(currentLevel));
  }, [currentLevel]);

  useEffect(() => {
    localStorage.setItem('sd_player_name', playerName);
    peerManagerRef.current?.setPlayerName(playerName);
  }, [playerName]);

  // Auto-save active single-player game progress so "LOAD GAME" always works
  useEffect(() => {
    if (
      screenView === 'CONSOLE_PLAY' &&
      (gameMode === 'SOLO_CAMPAIGN' || gameMode === 'TIME_ATTACK')
    ) {
      const snapshot: SavedGameSnapshot = {
        difficulty,
        gameMode,
        currentLevel,
        hintMode,
        allowDuplicates,
        secretCode,
        guesses,
        activeRowIndex,
        activeSlotIndex,
        gameStatus,
        timeRemaining,
        savedAt: Date.now(),
      };
      setSavedGameSnapshot(snapshot);
      localStorage.setItem(SAVED_GAME_STORAGE_KEY, JSON.stringify(snapshot));
    }
  }, [
    screenView,
    difficulty,
    gameMode,
    currentLevel,
    hintMode,
    allowDuplicates,
    secretCode,
    guesses,
    activeRowIndex,
    activeSlotIndex,
    gameStatus,
    timeRemaining,
  ]);

  // Ensure Solver/Hint drawer closes immediately if player enters 2P Multiplayer Mode
  useEffect(() => {
    if (gameMode === 'MULTIPLAYER_DUEL') {
      setIsSolverOpen(false);
      setHighlightedHintSlot(null);
    }
  }, [gameMode]);

  // Helper to configure difficulty parameters (EASY, MEDIUM, HARD)
  const getDifficultyConfig = (diff: DifficultyLevel) => {
    if (diff === 'EASY') {
      return { hintMode: 'DIRECT' as HintMode, allowDuplicates: false };
    }
    if (diff === 'MEDIUM') {
      return { hintMode: 'INDIRECT' as HintMode, allowDuplicates: false };
    }
    return { hintMode: 'INDIRECT' as HintMode, allowDuplicates: true };
  };

  // Initialize a fresh local game round
  const startLocalGame = useCallback(
    (
      mode: GameMode,
      level: number,
      diff: DifficultyLevel,
      overrideDuplicates?: boolean,
      overrideHintMode?: HintMode
    ) => {
      const cfg = getDifficultyConfig(diff);
      const nextDuplicates =
        overrideDuplicates !== undefined ? overrideDuplicates : cfg.allowDuplicates;
      const nextHintMode =
        overrideHintMode !== undefined ? overrideHintMode : cfg.hintMode;

      setDifficulty(diff);
      setAllowDuplicates(nextDuplicates);
      setHintMode(nextHintMode);
      setGuesses(createEmptyGuesses());
      setActiveRowIndex(0);
      setActiveSlotIndex(0);
      setGameStatus('PLAYING');
      setHighlightedHintSlot(null);

      if (mode === 'SOLO_CAMPAIGN') {
        const levelData = generateCampaignLevelCode(level, nextDuplicates);
        setSecretCode(levelData.secretCode);
      } else {
        setSecretCode(generateRandomSecretCode(nextDuplicates));
      }

      if (mode === 'TIME_ATTACK') {
        setTimeRemaining(120);
      }
    },
    []
  );

  // Handlers for StartMenuScreen (START -> NEW GAME / LOAD GAME)
  const handleStartNewGameFromMenu = (
    selectedDifficulty: DifficultyLevel,
    selectedMode: 'SOLO_CAMPAIGN' | 'TIME_ATTACK'
  ) => {
    hardwareAudio.playBootChime();
    setGameMode(selectedMode);
    startLocalGame(selectedMode, currentLevel, selectedDifficulty);
    setScreenView('CONSOLE_PLAY');
  };

  const handleLoadSavedGameFromMenu = () => {
    if (!savedGameSnapshot) return;
    hardwareAudio.playBootChime();
    setDifficulty(savedGameSnapshot.difficulty);
    setGameMode(savedGameSnapshot.gameMode);
    setCurrentLevel(savedGameSnapshot.currentLevel);
    setHintMode(savedGameSnapshot.hintMode);
    setAllowDuplicates(savedGameSnapshot.allowDuplicates);
    setSecretCode(savedGameSnapshot.secretCode);
    setGuesses(savedGameSnapshot.guesses);
    setActiveRowIndex(savedGameSnapshot.activeRowIndex);
    setActiveSlotIndex(savedGameSnapshot.activeSlotIndex);
    setGameStatus(savedGameSnapshot.gameStatus);
    setTimeRemaining(savedGameSnapshot.timeRemaining || 120);
    setScreenView('CONSOLE_PLAY');
  };

  const handleOpenMultiplayerFromMenu = (selectedDifficulty: DifficultyLevel) => {
    hardwareAudio.playSwitchClick(true);
    setDifficulty(selectedDifficulty);
    setGameMode('MULTIPLAYER_DUEL');
    setScreenView('CONSOLE_PLAY');
    setIsMultiplayerOpen(true);
  };

  // Time Attack Countdown Loop
  useEffect(() => {
    if (
      screenView !== 'CONSOLE_PLAY' ||
      gameMode !== 'TIME_ATTACK' ||
      gameStatus !== 'PLAYING'
    )
      return;

    const timer = window.setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          setGameStatus('DEFEAT');
          hardwareAudio.playDefeatBuzzer();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screenView, gameMode, gameStatus]);

  // Initialize Serverless WebRTC P2P Duel Manager
  useEffect(() => {
    const manager = new PeerDuelManager(localPlayerId, playerName, {
      onRoomUpdated: (room) => {
        setMultiplayerRoom(room);
        if (room) {
          setGameMode('MULTIPLAYER_DUEL');
          setDifficulty(room.difficulty);
          setHintMode(room.hintMode);
          setAllowDuplicates(room.allowDuplicates);
          setIsSolverOpen(false);
        }
      },
      onRoundStarted: (room) => {
        setMultiplayerError(null);
        setMultiplayerRoom(room);
        setGameMode('MULTIPLAYER_DUEL');
        setDifficulty(room.difficulty);
        setHintMode(room.hintMode);
        setAllowDuplicates(room.allowDuplicates);
        setGuesses(createEmptyGuesses());
        setActiveRowIndex(0);
        setActiveSlotIndex(0);
        setGameStatus('PLAYING');
        setScreenView('CONSOLE_PLAY');
        setIsMultiplayerOpen(false);
        setIsSolverOpen(false);
        hardwareAudio.playBootChime();
      },
      onGuessEvaluated: ({
        rowIndex,
        guess,
        feedback,
        solved,
        failed,
        secretCode: revealed,
      }) => {
        setGuesses((prev) => {
          const next = [...prev];
          next[rowIndex] = {
            pegs: guess,
            feedback,
            submitted: true,
          };
          return next;
        });

        hardwareAudio.playFeedbackReveal(feedback);

        if (revealed) {
          setSecretCode(revealed);
        }

        if (solved) {
          hardwareAudio.playVictoryFanfare();
          confetti({
            particleCount: 55,
            spread: 65,
            origin: { y: 0.55 },
          });
        } else if (failed) {
          setGameStatus('DEFEAT');
          hardwareAudio.playDefeatBuzzer();
        } else {
          setActiveRowIndex(rowIndex + 1);
          setActiveSlotIndex(0);
        }
      },
      onRoundFinished: (room) => {
        setMultiplayerRoom(room);
        if (room.secretCode) {
          setSecretCode(room.secretCode);
        }
        if (room.winnerId === localPlayerId) {
          setGameStatus('VICTORY');
          hardwareAudio.playVictoryFanfare();
        } else {
          setGameStatus('DEFEAT');
          hardwareAudio.playDefeatBuzzer();
        }
      },
      onError: (msg) => {
        setMultiplayerError(msg);
      },
      onConnectionStatusChange: (status) => {
        setP2pStatus(status);
      },
    });

    peerManagerRef.current = manager;

    // Auto-join room if URL contains ?room=XXXX
    const params = new URLSearchParams(window.location.search);
    const urlRoomCode = params.get('room');
    if (urlRoomCode && urlRoomCode.trim().length === 4) {
      setScreenView('CONSOLE_PLAY');
      setGameMode('MULTIPLAYER_DUEL');
      setIsMultiplayerOpen(true);
      manager.joinRoom(urlRoomCode.trim().toUpperCase());
      window.history.replaceState({}, '', window.location.pathname);
    }

    return () => {
      manager.cleanup();
    };
  }, [localPlayerId]);

  // Press one of the 7 physical 3D square color buttons
  const handlePressColorButton = useCallback(
    (colorId: ColorId) => {
      if (gameStatus !== 'PLAYING') return;
      if (gameMode === 'MULTIPLAYER_DUEL') {
        if (!multiplayerRoom || multiplayerRoom.status !== 'RACING') {
          setIsMultiplayerOpen(true);
          return;
        }
        const me = multiplayerRoom.players.find((p) => p.id === localPlayerId);
        if (me?.solved || me?.failed) return;
      }

      hardwareAudio.playColorButtonPress(colorId);
      setHighlightedHintSlot(null);

      setGuesses((prev) => {
        const next = [...prev];
        const currentRow = {
          ...next[activeRowIndex],
          pegs: [...next[activeRowIndex].pegs],
        };
        currentRow.pegs[activeSlotIndex] = colorId;
        next[activeRowIndex] = currentRow;

        let nextSlot = activeSlotIndex;
        for (let offset = 1; offset <= 4; offset++) {
          const candidateSlot = (activeSlotIndex + offset) % 4;
          if (currentRow.pegs[candidateSlot] === null) {
            nextSlot = candidateSlot;
            break;
          }
        }
        if (nextSlot === activeSlotIndex) {
          nextSlot = Math.min(3, activeSlotIndex + 1);
        }
        setActiveSlotIndex(nextSlot);

        return next;
      });
    },
    [activeRowIndex, activeSlotIndex, gameMode, gameStatus, localPlayerId, multiplayerRoom]
  );

  const handleSelectSlot = useCallback(
    (slotIndex: number) => {
      if (gameStatus !== 'PLAYING') return;
      hardwareAudio.playSwitchClick(true);
      setActiveSlotIndex(slotIndex);
    },
    [gameStatus]
  );

  const handleMoveSlot = useCallback(
    (delta: -1 | 1) => {
      if (gameStatus !== 'PLAYING') return;
      hardwareAudio.playSwitchClick(delta > 0);
      setActiveSlotIndex((prev) => (prev + delta + 4) % 4);
    },
    [gameStatus]
  );

  const handleClearActiveSlot = useCallback(() => {
    if (gameStatus !== 'PLAYING') return;
    hardwareAudio.playSwitchClick(false);

    setGuesses((prev) => {
      const next = [...prev];
      const currentRow = {
        ...next[activeRowIndex],
        pegs: [...next[activeRowIndex].pegs],
      };

      if (currentRow.pegs[activeSlotIndex] !== null) {
        currentRow.pegs[activeSlotIndex] = null;
      } else if (activeSlotIndex > 0) {
        currentRow.pegs[activeSlotIndex - 1] = null;
        setActiveSlotIndex(activeSlotIndex - 1);
      }

      next[activeRowIndex] = currentRow;
      return next;
    });
  }, [activeRowIndex, activeSlotIndex, gameStatus]);

  // Submit the active 4-color row
  const handleSubmitGuess = useCallback(() => {
    if (gameStatus !== 'PLAYING') return;
    const currentRow = guesses[activeRowIndex];
    if (!currentRow || currentRow.pegs.some((p) => p === null)) return;

    const guessColors = currentRow.pegs as ColorId[];

    // If in 2-Device Multiplayer Duel Mode, send via Serverless WebRTC P2P manager
    if (gameMode === 'MULTIPLAYER_DUEL' && multiplayerRoom) {
      if (multiplayerRoom.status !== 'RACING') {
        setIsMultiplayerOpen(true);
        return;
      }
      peerManagerRef.current?.submitGuess(guessColors);
      return;
    }

    // Local Solo / Quick Play / Time Attack evaluation
    const feedback: FeedbackType[] = evaluateGuessRow(secretCode, guessColors, hintMode);

    setGuesses((prev) => {
      const next = [...prev];
      next[activeRowIndex] = {
        ...next[activeRowIndex],
        feedback,
        submitted: true,
      };
      return next;
    });

    hardwareAudio.playFeedbackReveal(feedback);

    const isAllExact = feedback.every((f) => f === 'EXACT');
    if (isAllExact) {
      setGameStatus('VICTORY');
      hardwareAudio.playVictoryFanfare();
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.55 },
      });
    } else if (activeRowIndex >= TOTAL_GUESS_ROWS - 1) {
      setGameStatus('DEFEAT');
      hardwareAudio.playDefeatBuzzer();
    } else {
      setActiveRowIndex((prev) => prev + 1);
      setActiveSlotIndex(0);
    }
  }, [activeRowIndex, gameMode, gameStatus, guesses, hintMode, multiplayerRoom, secretCode]);

  // Keyboard shortcuts (1-7 for colors, ArrowLeft/Right, Backspace, Enter, H for Hint in Solo only)
  useEffect(() => {
    if (screenView !== 'CONSOLE_PLAY') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key >= '1' && e.key <= '7') {
        e.preventDefault();
        const colorId = (Number(e.key) - 1) as ColorId;
        handlePressColorButton(colorId);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleMoveSlot(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleMoveSlot(1);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handleClearActiveSlot();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (gameStatus === 'PLAYING') {
          handleSubmitGuess();
        }
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (gameMode !== 'MULTIPLAYER_DUEL') {
          setIsSolverOpen((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    screenView,
    gameMode,
    gameStatus,
    handleClearActiveSlot,
    handleMoveSlot,
    handlePressColorButton,
    handleSubmitGuess,
  ]);

  // Logical Solver Assistant Insight
  const deductionInsight = useMemo(() => {
    return analyzeDeductionState(guesses, hintMode, allowDuplicates);
  }, [guesses, hintMode, allowDuplicates]);

  const handleApplySuggestedGuess = (suggested: ColorId[]) => {
    if (gameStatus !== 'PLAYING' || gameMode === 'MULTIPLAYER_DUEL') return;
    hardwareAudio.playSwitchClick(true);
    setGuesses((prev) => {
      const next = [...prev];
      next[activeRowIndex] = {
        ...next[activeRowIndex],
        pegs: [...suggested],
      };
      return next;
    });
    setActiveSlotIndex(3);
  };

  const handleRevealSingleSecretSlot = () => {
    if (gameStatus !== 'PLAYING' || gameMode === 'MULTIPLAYER_DUEL') return;

    hardwareAudio.playBootChime();
    const currentRow = guesses[activeRowIndex];
    let targetSlot = activeSlotIndex;
    for (let i = 0; i < 4; i++) {
      if (currentRow.pegs[i] !== secretCode[i]) {
        targetSlot = i;
        break;
      }
    }

    setGuesses((prev) => {
      const next = [...prev];
      const updatedPegs = [...next[activeRowIndex].pegs];
      updatedPegs[targetSlot] = secretCode[targetSlot];
      next[activeRowIndex] = {
        ...next[activeRowIndex],
        pegs: updatedPegs,
      };
      return next;
    });
    setHighlightedHintSlot({ row: activeRowIndex, slot: targetSlot });
  };

  // Serverless WebRTC P2P Multiplayer Handlers
  const handleCreateMultiplayerRoom = (settings: CreateRoomSettings) => {
    peerManagerRef.current?.createRoom(settings);
  };

  const handleJoinMultiplayerRoom = (code: string) => {
    peerManagerRef.current?.joinRoom(code);
  };

  const handleStartNextMultiplayerRound = () => {
    peerManagerRef.current?.startNextRound();
  };

  const handleLeaveMultiplayerRoom = () => {
    peerManagerRef.current?.leaveRoom();
    setMultiplayerRoom(null);
    setGameMode('SOLO_CAMPAIGN');
    startLocalGame('SOLO_CAMPAIGN', currentLevel, difficulty);
  };

  const handleRestartOrNext = () => {
    hardwareAudio.playBootChime();
    if (gameMode === 'MULTIPLAYER_DUEL') {
      if (multiplayerRoom && multiplayerRoom.status === 'FINISHED') {
        handleStartNextMultiplayerRound();
      } else {
        setIsMultiplayerOpen(true);
      }
      return;
    }

    if (gameStatus === 'VICTORY' && gameMode === 'SOLO_CAMPAIGN') {
      const nextLvl = Math.min(600, currentLevel + 1);
      setCurrentLevel(nextLvl);
      startLocalGame('SOLO_CAMPAIGN', nextLvl, difficulty, allowDuplicates, hintMode);
    } else {
      startLocalGame(gameMode, currentLevel, difficulty, allowDuplicates, hintMode);
    }
  };

  const handleChangeLevel = (delta: number) => {
    hardwareAudio.playSwitchClick(delta > 0);
    const nextLvl = Math.max(1, Math.min(600, currentLevel + delta));
    setCurrentLevel(nextLvl);
    if (multiplayerRoom) {
      peerManagerRef.current?.leaveRoom();
      setMultiplayerRoom(null);
    }
    setGameMode('SOLO_CAMPAIGN');
    startLocalGame('SOLO_CAMPAIGN', nextLvl, difficulty, allowDuplicates, hintMode);
  };

  const handleChangeGameMode = (nextMode: GameMode) => {
    hardwareAudio.playSwitchClick(true);
    if (nextMode === 'MULTIPLAYER_DUEL') {
      setGameMode('MULTIPLAYER_DUEL');
      setIsSolverOpen(false);
      setIsMultiplayerOpen(true);
    } else {
      if (multiplayerRoom) {
        peerManagerRef.current?.leaveRoom();
        setMultiplayerRoom(null);
      }
      setGameMode(nextMode);
      startLocalGame(nextMode, currentLevel, difficulty, allowDuplicates, hintMode);
    }
  };

  const handleChangeDifficulty = (nextDiff: DifficultyLevel) => {
    if (gameMode === 'MULTIPLAYER_DUEL' && multiplayerRoom) return;
    hardwareAudio.playSwitchClick(true);
    startLocalGame(gameMode, currentLevel, nextDiff);
  };

  const handleToggleHintMode = () => {
    if (gameMode === 'MULTIPLAYER_DUEL' && multiplayerRoom) return;
    hardwareAudio.playSwitchClick(true);
    setHintMode((prev) => (prev === 'DIRECT' ? 'INDIRECT' : 'DIRECT'));
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      hardwareAudio.setEnabled(next);
      if (next) {
        hardwareAudio.playBootChime();
      }
      return next;
    });
  };

  // Completely static, steady 3D console posture
  const staticRotateX = isMobileViewport ? 2 : 5;
  const staticRotateY = 0;

  const activeThemeSpec = SHELL_THEMES[shellTheme];
  const isMultiplayerMode = gameMode === 'MULTIPLAYER_DUEL';

  return (
    <div
      className={`relative w-full h-[100dvh] overflow-hidden flex flex-col justify-between select-none transition-colors duration-300 ${activeThemeSpec.studioBgClass}`}
    >
      {/* Three.js Studio Pedestal & Soft Lighting Environment */}
      <StudioThreeBackdrop shellTheme={shellTheme} gameStatus={gameStatus} />

      {screenView === 'TITLE_MENU' ? (
        /* STARTING PAGE: "START" -> "NEW GAME" / "LOAD GAME" + EASY/MEDIUM/HARD */
        <StartMenuScreen
          shellTheme={shellTheme}
          onChangeShellTheme={(t) => {
            hardwareAudio.playSwitchClick(true);
            setShellTheme(t);
          }}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          savedGame={savedGameSnapshot}
          onStartNewGame={handleStartNewGameFromMenu}
          onLoadSavedGame={handleLoadSavedGameFromMenu}
          onOpenMultiplayerDuel={handleOpenMultiplayerFromMenu}
        />
      ) : (
        <>
          {/* Main Centered 3D Pixelated Handheld Console Stage */}
          <main className="relative z-10 flex-1 flex items-center justify-center w-full overflow-hidden">
            <Console3D
              shellTheme={shellTheme}
              gameMode={gameMode}
              difficulty={difficulty}
              hintMode={hintMode}
              currentLevel={currentLevel}
              secretCode={secretCode}
              guesses={guesses}
              activeRowIndex={activeRowIndex}
              activeSlotIndex={activeSlotIndex}
              gameStatus={gameStatus}
              timeRemaining={timeRemaining}
              soundEnabled={soundEnabled}
              rotateX={staticRotateX}
              rotateY={staticRotateY}
              multiplayerRoom={multiplayerRoom}
              localPlayerId={localPlayerId}
              highlightedHintSlot={highlightedHintSlot}
              onPressColorButton={handlePressColorButton}
              onSelectSlot={handleSelectSlot}
              onMoveSlot={handleMoveSlot}
              onClearActiveSlot={handleClearActiveSlot}
              onSubmitGuess={handleSubmitGuess}
              onToggleHintMode={handleToggleHintMode}
              onChangeGameMode={handleChangeGameMode}
              onChangeDifficulty={handleChangeDifficulty}
              onOpenSolver={() => {
                if (isMultiplayerMode) return;
                hardwareAudio.playSwitchClick(true);
                setIsSolverOpen(true);
              }}
              onOpenMultiplayer={() => {
                hardwareAudio.playSwitchClick(true);
                setGameMode('MULTIPLAYER_DUEL');
                setIsSolverOpen(false);
                setIsMultiplayerOpen(true);
              }}
              onOpenTitleMenu={() => {
                hardwareAudio.playSwitchClick(true);
                setScreenView('TITLE_MENU');
              }}
              onRestartOrNext={handleRestartOrNext}
              onToggleSound={handleToggleSound}
              onChangeLevel={handleChangeLevel}
            />
          </main>

          {/* Collapsible Bottom Studio Control Dock (Pixel Block Styled, No Symbols Toggle) */}
          <footer className="relative z-20 flex flex-col items-center pb-1.5 sm:pb-2 px-2 pointer-events-none">
            <div className="pointer-events-auto flex flex-col items-center max-w-full">
              {/* Collapse / Expand Toggle Tab */}
              <button
                type="button"
                onClick={() => {
                  hardwareAudio.playSwitchClick(true);
                  setDockCollapsed((prev) => !prev);
                }}
                className="mb-1 px-3 py-0.5 rounded-none bg-slate-900 text-slate-300 hover:text-white border-2 border-black text-[10px] font-display font-bold flex items-center gap-1 shadow-[0_2px_0_#000000] cursor-pointer"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="w-3 h-3" />
                    <span>SHOW CONTROLS</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3 h-3" />
                    <span>HIDE DOCK</span>
                  </>
                )}
              </button>

              {!dockCollapsed && (
                <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-none bg-slate-900 text-slate-100 border-2 border-black shadow-[0_6px_0_#000000] overflow-x-auto max-w-[96vw]">
                  {/* 0. Start Menu Screen Button */}
                  <button
                    type="button"
                    onClick={() => {
                      hardwareAudio.playSwitchClick(true);
                      setScreenView('TITLE_MENU');
                    }}
                    className="h-8 sm:h-9 px-2.5 rounded-none border-2 border-black bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">START MENU</span>
                  </button>

                  {/* 1. 2-Device Multiplayer Room Code Trigger */}
                  <button
                    type="button"
                    onClick={() => {
                      hardwareAudio.playSwitchClick(true);
                      setGameMode('MULTIPLAYER_DUEL');
                      setIsSolverOpen(false);
                      setIsMultiplayerOpen(true);
                    }}
                    className={`h-8 sm:h-9 px-3 rounded-none border-2 border-black text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      multiplayerRoom
                        ? 'bg-orange-500 text-white'
                        : 'bg-slate-800 hover:bg-slate-700 text-orange-400'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>
                      {multiplayerRoom ? `ROOM: ${multiplayerRoom.code}` : '2P CODE'}
                    </span>
                  </button>

                  {/* 2. Shell Finish Switcher (Retro Grey / Arcade Black / 8-Bit Teal) */}
                  <div className="flex items-center bg-slate-950 p-0.5 rounded-none border-2 border-black shrink-0">
                    <Palette className="w-3.5 h-3.5 text-slate-400 mx-1.5 hidden sm:inline" />
                    {(['CLASSIC_WHITE', 'MATTE_BLACK', 'RETRO_TEAL'] as ShellThemeId[]).map(
                      (tId) => (
                        <button
                          key={tId}
                          type="button"
                          onClick={() => {
                            hardwareAudio.playSwitchClick(true);
                            setShellTheme(tId);
                          }}
                          className={`px-2 py-1 rounded-none text-[10px] font-display font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                            shellTheme === tId
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {tId === 'CLASSIC_WHITE'
                            ? 'GREY'
                            : tId === 'MATTE_BLACK'
                            ? 'BLK'
                            : 'TEAL'}
                        </button>
                      )
                    )}
                  </div>

                  {/* 3. Audio Volume / Mute Switch */}
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    title={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
                    className={`h-8 sm:h-9 px-2.5 rounded-none border-2 border-black text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      soundEnabled
                        ? 'bg-slate-800 hover:bg-slate-700 text-emerald-400'
                        : 'bg-red-600 text-white'
                    }`}
                  >
                    {soundEnabled ? (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">VOL</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">MUTE</span>
                      </>
                    )}
                  </button>

                  {/* 4. Logical Deduction Solver Trigger (DISABLED IN 2P MODE) */}
                  <button
                    type="button"
                    disabled={isMultiplayerMode}
                    onClick={() => {
                      if (isMultiplayerMode) return;
                      hardwareAudio.playSwitchClick(true);
                      setIsSolverOpen(true);
                    }}
                    title={
                      isMultiplayerMode
                        ? 'Hints and Solver are locked for both players during 2P Mode'
                        : 'Open Logical Deduction Solver'
                    }
                    className={`h-8 sm:h-9 px-2.5 rounded-none border-2 border-black text-xs font-display font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      isMultiplayerMode
                        ? 'bg-slate-800/50 text-slate-500 cursor-not-allowed'
                        : 'bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer'
                    }`}
                  >
                    {isMultiplayerMode ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">LOCKED</span>
                      </>
                    ) : (
                      <>
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          HINT ({deductionInsight.totalCandidatesRemaining})
                        </span>
                      </>
                    )}
                  </button>

                  {/* 5. New Game / Reset & Rules */}
                  <button
                    type="button"
                    onClick={handleRestartOrNext}
                    title="Reset current board"
                    className="h-8 sm:h-9 px-2.5 rounded-none border-2 border-black bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      hardwareAudio.playSwitchClick(true);
                      setIsRulesOpen(true);
                    }}
                    title="How to Play & Console Controls"
                    className="h-8 sm:h-9 px-2.5 rounded-none border-2 border-black bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </footer>
        </>
      )}

      {/* 2-Device Multiplayer Room Code Modal */}
      <MultiplayerModal
        isOpen={isMultiplayerOpen}
        onClose={() => setIsMultiplayerOpen(false)}
        room={multiplayerRoom}
        localPlayerId={localPlayerId}
        playerName={playerName}
        onChangePlayerName={setPlayerName}
        connectionStatus={p2pStatus}
        errorMsg={multiplayerError}
        defaultDifficulty={difficulty}
        onCreateRoom={handleCreateMultiplayerRoom}
        onJoinRoom={handleJoinMultiplayerRoom}
        onStartNextRound={handleStartNextMultiplayerRound}
        onLeaveRoom={handleLeaveMultiplayerRoom}
      />

      {/* Step-by-Step Logical Solver Assistant Drawer (Only available outside 2P mode) */}
      <SolverDrawer
        isOpen={isSolverOpen && !isMultiplayerMode}
        onClose={() => setIsSolverOpen(false)}
        insight={deductionInsight}
        hintMode={hintMode}
        onApplySuggestedGuess={handleApplySuggestedGuess}
        onRevealSingleSecretSlot={handleRevealSingleSecretSlot}
      />

      {/* Quick Console Manual & Controls Modal */}
      {isRulesOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-none bg-slate-900 border-4 border-slate-700 text-slate-100 p-5 sm:p-6 shadow-[0_12px_0_#000000] max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-slate-800">
              <h2 className="font-display text-sm sm:text-base font-bold text-amber-300 uppercase">
                SUPER DECODER 8-BIT MANUAL
              </h2>
              <button
                type="button"
                onClick={() => setIsRulesOpen(false)}
                className="h-9 w-9 rounded-none bg-slate-800 hover:bg-slate-700 border-2 border-black flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3.5 text-xs font-mono-tabular text-slate-300">
              <div className="p-3.5 rounded-none bg-slate-950 border-2 border-slate-800">
                <div className="font-display font-bold text-white mb-1 uppercase">
                  1. DIFFICULTY MODES
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  • <strong className="text-emerald-400">EASY:</strong> 1-to-1 Direct Slot LEDs, 4 distinct colors.
                  <br />• <strong className="text-amber-300">MEDIUM:</strong> Mixed summary LEDs, 4 distinct colors.
                  <br />• <strong className="text-red-400">HARD:</strong> Mixed summary LEDs, duplicate colors allowed.
                </p>
              </div>

              <div className="p-3.5 rounded-none bg-slate-950 border-2 border-slate-800">
                <div className="font-display font-bold text-white mb-1.5 uppercase">
                  2. FEEDBACK PIXEL BLOCKS
                </div>
                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-none bg-emerald-400 border border-black shrink-0" />
                    <span>
                      <strong className="text-emerald-400">Green Block:</strong> Correct color in the exact right spot.
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-none bg-white border border-black shrink-0" />
                    <span>
                      <strong className="text-white">White Block:</strong> Correct color, wrong spot.
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-none bg-slate-950 border-2 border-slate-800">
                <div className="font-display font-bold text-white mb-1 uppercase">
                  3. 2-DEVICE DUEL & FAIR STEP RULE
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  In <strong className="text-orange-400">2P CODE</strong>, you can customize duplicates, LED modes, and choose <strong className="text-emerald-400">Fair Step Chance</strong>: if Player A finds the code in 5 steps, Player B still gets up to 5 steps to find it before or tie!
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
