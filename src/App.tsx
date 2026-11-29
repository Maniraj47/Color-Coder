import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ColorId,
  FeedbackType,
  GameMode,
  GuessRow,
  HintMode,
  MultiplayerRoomState,
  SHELL_THEMES,
  ShellThemeId,
} from './types/game';
import {
  analyzeDeductionState,
  evaluateGuessRow,
  generateCampaignLevelCode,
  generateRandomSecretCode,
} from './utils/gameLogic';
import { hardwareAudio } from './utils/soundEngine';
import { StudioThreeBackdrop } from './components/StudioThreeBackdrop';
import { Console3D } from './components/Console3D';
import { MultiplayerModal } from './components/MultiplayerModal';
import { SolverDrawer } from './components/SolverDrawer';
import {
  Palette,
  Camera,
  Eye,
  Users,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  X,
  RotateCcw,
} from 'lucide-react';

function createEmptyGuesses(): GuessRow[] {
  return Array.from({ length: 7 }, () => ({
    pegs: [null, null, null, null],
    feedback: ['NONE', 'NONE', 'NONE', 'NONE'],
    submitted: false,
  }));
}

export default function App() {
  // Hardware Shell & Studio Camera State
  const [shellTheme, setShellTheme] = useState<ShellThemeId>(() => {
    const saved = localStorage.getItem('sd_shell_theme') as ShellThemeId | null;
    return saved && SHELL_THEMES[saved] ? saved : 'CLASSIC_WHITE';
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [colorBlindSymbols, setColorBlindSymbols] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<'STUDIO_TILT' | 'FLAT_HANDHELD'>('STUDIO_TILT');
  const [pointerTilt, setPointerTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  // Core Game Session State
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
  const [timeRemaining, setTimeRemaining] = useState<number>(90);
  const [highlightedHintSlot, setHighlightedHintSlot] = useState<{
    row: number;
    slot: number;
  } | null>(null);

  // Modals / Drawers State
  const [isSolverOpen, setIsSolverOpen] = useState<boolean>(false);
  const [isMultiplayerOpen, setIsMultiplayerOpen] = useState<boolean>(false);
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);

  // Live 2-Device Multiplayer State (WebSocket)
  const [localPlayerId] = useState<string>(() => {
    const existing = sessionStorage.getItem('sd_player_id');
    if (existing) return existing;
    const created = `p_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem('sd_player_id', created);
    return created;
  });
  const [playerName, setPlayerName] = useState<string>(() => {
    return localStorage.getItem('sd_player_name') || 'Decoder 1';
  });
  const [multiplayerRoom, setMultiplayerRoom] = useState<MultiplayerRoomState | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [multiplayerError, setMultiplayerError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Detect mobile viewport for clean front-tilted handheld scaling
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
  }, [playerName]);

  // Initialize a fresh local game round
  const startLocalGame = useCallback(
    (mode: GameMode, level: number, duplicates: boolean) => {
      setGuesses(createEmptyGuesses());
      setActiveRowIndex(0);
      setActiveSlotIndex(0);
      setGameStatus('PLAYING');
      setHighlightedHintSlot(null);

      if (mode === 'SOLO_CAMPAIGN') {
        const levelData = generateCampaignLevelCode(level, duplicates);
        setSecretCode(levelData.secretCode);
        setHintMode(levelData.recommendedHintMode);
      } else {
        setSecretCode(generateRandomSecretCode(duplicates));
      }

      if (mode === 'TIME_ATTACK') {
        setTimeRemaining(90);
      }
    },
    []
  );

  // Initial level boot setup
  useEffect(() => {
    startLocalGame('SOLO_CAMPAIGN', currentLevel, allowDuplicates);
  }, []);

  // Time Attack Countdown Loop
  useEffect(() => {
    if (gameMode !== 'TIME_ATTACK' || gameStatus !== 'PLAYING') return;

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
  }, [gameMode, gameStatus]);

  // Connect to Express WebSocket Multiplayer Engine
  useEffect(() => {
    let reconnectTimer: number | null = null;
    let isUnmounted = false;

    const connectWs = () => {
      if (isUnmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (isUnmounted) return;
        setWsConnected(true);
        setMultiplayerError(null);

        // Auto-join room if URL contains ?room=XXXX
        const params = new URLSearchParams(window.location.search);
        const urlRoomCode = params.get('room');
        if (urlRoomCode && urlRoomCode.trim().length === 4) {
          setGameMode('MULTIPLAYER_DUEL');
          setIsMultiplayerOpen(true);
          ws.send(
            JSON.stringify({
              type: 'room:join',
              roomCode: urlRoomCode.trim().toUpperCase(),
              playerId: localPlayerId,
              playerName,
            })
          );
          // Clean URL query param without reloading
          window.history.replaceState({}, '', window.location.pathname);
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'room:error') {
            setMultiplayerError(data.message);
            return;
          }

          if (data.type === 'room:joined') {
            setMultiplayerError(null);
            setMultiplayerRoom(data.room);
            setGameMode('MULTIPLAYER_DUEL');
            setHintMode(data.room.hintMode);
            return;
          }

          if (data.type === 'round:started') {
            setMultiplayerError(null);
            setMultiplayerRoom(data.room);
            setGameMode('MULTIPLAYER_DUEL');
            setHintMode(data.room.hintMode);
            setGuesses(createEmptyGuesses());
            setActiveRowIndex(0);
            setActiveSlotIndex(0);
            setGameStatus('PLAYING');
            setIsMultiplayerOpen(false);
            hardwareAudio.playBootChime();
            return;
          }

          if (data.type === 'game:guess_result') {
            const { rowIndex, guess, feedback, solved, failed, secretCode: revealed } = data;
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
              setGameStatus('VICTORY');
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
            return;
          }

          if (data.type === 'round:finished') {
            const room: MultiplayerRoomState = data.room;
            setMultiplayerRoom(room);
            if (room.secretCode) {
              setSecretCode(room.secretCode);
            }
            if (room.winnerId === localPlayerId) {
              setGameStatus('VICTORY');
            } else {
              setGameStatus('DEFEAT');
              hardwareAudio.playDefeatBuzzer();
            }
            return;
          }

          if (data.type === 'room:state') {
            setMultiplayerRoom(data.room);
            return;
          }
        } catch (err) {
          console.error('WS parse error:', err);
        }
      };

      ws.onclose = () => {
        if (isUnmounted) return;
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connectWs, 2500);
      };
    };

    connectWs();

    return () => {
      isUnmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [localPlayerId]);

  // Press one of the 7 physical 3D circular color buttons
  const handlePressColorButton = useCallback(
    (colorId: ColorId) => {
      if (gameStatus !== 'PLAYING') return;
      if (
        gameMode === 'MULTIPLAYER_DUEL' &&
        multiplayerRoom &&
        multiplayerRoom.status !== 'RACING'
      ) {
        setIsMultiplayerOpen(true);
        return;
      }

      hardwareAudio.playColorButtonPress(colorId);
      setHighlightedHintSlot(null);

      setGuesses((prev) => {
        const next = [...prev];
        const currentRow = { ...next[activeRowIndex], pegs: [...next[activeRowIndex].pegs] };
        currentRow.pegs[activeSlotIndex] = colorId;
        next[activeRowIndex] = currentRow;

        // Auto-advance cursor to the next empty slot (or next sequential slot)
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
    [activeRowIndex, activeSlotIndex, gameMode, gameStatus, multiplayerRoom]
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
      const currentRow = { ...next[activeRowIndex], pegs: [...next[activeRowIndex].pegs] };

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

    // If in 2-Device Multiplayer Duel Mode, send to authoritative WebSocket server
    if (gameMode === 'MULTIPLAYER_DUEL' && multiplayerRoom) {
      if (multiplayerRoom.status !== 'RACING') {
        setIsMultiplayerOpen(true);
        return;
      }
      wsRef.current?.send(
        JSON.stringify({
          type: 'game:submit_guess',
          guess: guessColors,
        })
      );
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
    } else if (activeRowIndex >= 6) {
      setGameStatus('DEFEAT');
      hardwareAudio.playDefeatBuzzer();
    } else {
      setActiveRowIndex((prev) => prev + 1);
      setActiveSlotIndex(0);
    }
  }, [activeRowIndex, gameMode, gameStatus, guesses, hintMode, multiplayerRoom, secretCode]);

  // Keyboard shortcuts (1-7 for colors, ArrowLeft/Right, Backspace, Enter, H for Hint)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not intercept typing when inside an input field (e.g. room code / player name)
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
        setIsSolverOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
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
    if (gameStatus !== 'PLAYING') return;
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
    if (gameStatus !== 'PLAYING') return;
    if (gameMode === 'MULTIPLAYER_DUEL') {
      // In live multiplayer duel, fill from the solver's best candidate instead of cheating server secret
      const candidate = deductionInsight.suggestedGuess;
      const targetSlot = activeSlotIndex;
      handlePressColorButton(candidate[targetSlot]);
      setHighlightedHintSlot({ row: activeRowIndex, slot: targetSlot });
      return;
    }

    hardwareAudio.playBootChime();
    const currentRow = guesses[activeRowIndex];
    // Find first slot that doesn't already match secretCode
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

  // Multiplayer WebSocket Handlers
  const handleCreateMultiplayerRoom = (selectedHint: HintMode) => {
    setMultiplayerError(null);
    wsRef.current?.send(
      JSON.stringify({
        type: 'room:create',
        playerId: localPlayerId,
        playerName,
        hintMode: selectedHint,
        allowDuplicates,
      })
    );
  };

  const handleJoinMultiplayerRoom = (code: string) => {
    setMultiplayerError(null);
    wsRef.current?.send(
      JSON.stringify({
        type: 'room:join',
        roomCode: code,
        playerId: localPlayerId,
        playerName,
      })
    );
  };

  const handleStartNextMultiplayerRound = () => {
    wsRef.current?.send(
      JSON.stringify({
        type: 'room:start_next_round',
        hintMode,
      })
    );
  };

  const handleLeaveMultiplayerRoom = () => {
    wsRef.current?.send(JSON.stringify({ type: 'room:leave' }));
    setMultiplayerRoom(null);
    setGameMode('SOLO_CAMPAIGN');
    startLocalGame('SOLO_CAMPAIGN', currentLevel, allowDuplicates);
  };

  const handleRestartOrNext = () => {
    hardwareAudio.playBootChime();
    if (gameMode === 'MULTIPLAYER_DUEL' && multiplayerRoom) {
      if (multiplayerRoom.status === 'FINISHED') {
        handleStartNextMultiplayerRound();
      } else {
        setIsMultiplayerOpen(true);
      }
      return;
    }

    if (gameStatus === 'VICTORY' && gameMode === 'SOLO_CAMPAIGN') {
      const nextLvl = Math.min(600, currentLevel + 1);
      setCurrentLevel(nextLvl);
      startLocalGame('SOLO_CAMPAIGN', nextLvl, allowDuplicates);
    } else {
      startLocalGame(gameMode, currentLevel, allowDuplicates);
    }
  };

  const handleChangeLevel = (delta: number) => {
    hardwareAudio.playSwitchClick(delta > 0);
    const nextLvl = Math.max(1, Math.min(600, currentLevel + delta));
    setCurrentLevel(nextLvl);
    setGameMode('SOLO_CAMPAIGN');
    startLocalGame('SOLO_CAMPAIGN', nextLvl, allowDuplicates);
  };

  const handleChangeGameMode = (nextMode: GameMode) => {
    hardwareAudio.playSwitchClick(true);
    setGameMode(nextMode);
    if (nextMode === 'MULTIPLAYER_DUEL') {
      setIsMultiplayerOpen(true);
    } else {
      startLocalGame(nextMode, currentLevel, allowDuplicates);
    }
  };

  const handleToggleHintMode = () => {
    hardwareAudio.playSwitchClick(true);
    setHintMode((prev) => (prev === 'DIRECT' ? 'INDIRECT' : 'DIRECT'));
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    hardwareAudio.setEnabled(next);
    if (next) hardwareAudio.playSwitchClick(true);
  };

  // Compute responsive 3D Console angles:
  // On mobile phones, keep a clean, subtle 3.5deg handheld tilt so buttons and screen fill the viewport neatly.
  // On desktop, use an angled three-quarter studio perspective with smooth mouse parallax.
  const computedRotateX = useMemo(() => {
    if (cameraMode === 'FLAT_HANDHELD') return 0;
    if (isMobileViewport) return 3.5;
    return 11 + pointerTilt.y * 5;
  }, [cameraMode, isMobileViewport, pointerTilt.y]);

  const computedRotateY = useMemo(() => {
    if (cameraMode === 'FLAT_HANDHELD') return 0;
    if (isMobileViewport) return 0;
    return -7 + pointerTilt.x * 7;
  }, [cameraMode, isMobileViewport, pointerTilt.x]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobileViewport || cameraMode === 'FLAT_HANDHELD') return;
    const normX = (e.clientX / window.innerWidth - 0.5) * 2;
    const normY = (e.clientY / window.innerHeight - 0.5) * 2;
    setPointerTilt({ x: normX, y: -normY });
  };

  const activeThemeSpec = SHELL_THEMES[shellTheme];

  return (
    <div
      onPointerMove={handlePointerMove}
      className={`relative w-full h-[100dvh] overflow-hidden flex flex-col justify-between select-none transition-colors duration-300 ${activeThemeSpec.studioBgClass}`}
    >
      {/* Three.js Studio Pedestal & Soft Lighting Environment */}
      <StudioThreeBackdrop shellTheme={shellTheme} gameStatus={gameStatus} />

      {/* Main Centered 3D Handheld Console Stage */}
      <main className="relative z-10 flex-1 flex items-center justify-center w-full overflow-hidden">
        <Console3D
          shellTheme={shellTheme}
          gameMode={gameMode}
          hintMode={hintMode}
          currentLevel={currentLevel}
          secretCode={secretCode}
          guesses={guesses}
          activeRowIndex={activeRowIndex}
          activeSlotIndex={activeSlotIndex}
          gameStatus={gameStatus}
          timeRemaining={timeRemaining}
          soundEnabled={soundEnabled}
          colorBlindSymbols={colorBlindSymbols}
          rotateX={computedRotateX}
          rotateY={computedRotateY}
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
          onOpenSolver={() => {
            hardwareAudio.playSwitchClick(true);
            setIsSolverOpen(true);
          }}
          onOpenMultiplayer={() => {
            hardwareAudio.playSwitchClick(true);
            setIsMultiplayerOpen(true);
          }}
          onRestartOrNext={handleRestartOrNext}
          onToggleSound={handleToggleSound}
          onChangeLevel={handleChangeLevel}
        />
      </main>

      {/* Collapsible Bottom Studio Control Dock (Follows Three.js Non-Occluding Bottom Dock Architecture) */}
      <footer className="relative z-20 flex flex-col items-center pb-2 sm:pb-3 px-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-col items-center max-w-full">
          {/* Collapse / Expand Toggle Tab */}
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="mb-1 px-3 py-0.5 rounded-full bg-slate-900/90 text-slate-300 hover:text-white border border-slate-700/80 text-[10px] font-medium flex items-center gap-1 shadow-md transition-colors cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3 h-3" />
                <span>Show Studio Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3" />
                <span>Hide Dock</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-2xl bg-slate-900/95 text-slate-100 border border-slate-700/80 shadow-xl overflow-x-auto max-w-[96vw]">
              {/* 1. 2-Device Multiplayer Room Code Trigger */}
              <button
                type="button"
                onClick={() => setIsMultiplayerOpen(true)}
                className={`h-9 px-3 rounded-xl text-xs font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  multiplayerRoom
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-orange-400'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>
                  {multiplayerRoom ? `Room: ${multiplayerRoom.code}` : '2P Room Code'}
                </span>
              </button>

              {/* 2. Shell Finish Switcher (Classic White / Matte Black / Retro Teal) */}
              <div className="flex items-center bg-slate-950/90 p-1 rounded-xl border border-slate-800 shrink-0">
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
                      className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        shellTheme === tId
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tId === 'CLASSIC_WHITE'
                        ? 'White'
                        : tId === 'MATTE_BLACK'
                        ? 'Black'
                        : 'Teal'}
                    </button>
                  )
                )}
              </div>

              {/* 3. Camera Angle Preset Toggle (3D Tilt vs Flat View) */}
              <button
                type="button"
                onClick={() =>
                  setCameraMode((prev) =>
                    prev === 'STUDIO_TILT' ? 'FLAT_HANDHELD' : 'STUDIO_TILT'
                  )
                }
                title="Toggle 3D Perspective Angle vs Flat View"
                className="h-9 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Camera className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden xs:inline">
                  {cameraMode === 'STUDIO_TILT' ? '3D Angle' : 'Flat View'}
                </span>
              </button>

              {/* 4. Color-Blind Symbols Toggle */}
              <button
                type="button"
                onClick={() => setColorBlindSymbols((prev) => !prev)}
                title="Toggle geometric symbols on color buttons & LEDs"
                className={`h-9 px-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  colorBlindSymbols
                    ? 'bg-sky-500 text-slate-950 font-bold'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Symbols</span>
              </button>

              {/* 5. Logical Deduction Solver Trigger */}
              <button
                type="button"
                onClick={() => setIsSolverOpen(true)}
                className="h-9 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-amber-300 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  Solver ({deductionInsight.totalCandidatesRemaining})
                </span>
              </button>

              {/* 6. New Game / Reset & Rules */}
              <button
                type="button"
                onClick={() => startLocalGame(gameMode, currentLevel, allowDuplicates)}
                title="Reset current board"
                className="h-9 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsRulesOpen(true)}
                title="How to Play & Console Controls"
                className="h-9 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </footer>

      {/* 2-Device Multiplayer Room Code Modal */}
      <MultiplayerModal
        isOpen={isMultiplayerOpen}
        onClose={() => setIsMultiplayerOpen(false)}
        room={multiplayerRoom}
        localPlayerId={localPlayerId}
        playerName={playerName}
        onChangePlayerName={setPlayerName}
        wsConnected={wsConnected}
        errorMsg={multiplayerError}
        defaultHintMode={hintMode}
        onCreateRoom={handleCreateMultiplayerRoom}
        onJoinRoom={handleJoinMultiplayerRoom}
        onStartNextRound={handleStartNextMultiplayerRound}
        onLeaveRoom={handleLeaveMultiplayerRoom}
      />

      {/* Step-by-Step Logical Solver Assistant Drawer */}
      <SolverDrawer
        isOpen={isSolverOpen}
        onClose={() => setIsSolverOpen(false)}
        insight={deductionInsight}
        hintMode={hintMode}
        onApplySuggestedGuess={handleApplySuggestedGuess}
        onRevealSingleSecretSlot={handleRevealSingleSecretSlot}
      />

      {/* Quick Console Manual & Controls Modal */}
      {isRulesOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-slate-800 text-slate-100 p-5 sm:p-6 shadow-2xl max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Super Decoder Console Manual
              </h2>
              <button
                type="button"
                onClick={() => setIsRulesOpen(false)}
                className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3.5 text-xs sm:text-sm text-slate-300">
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="font-bold text-white mb-1">1. Goal of the Game</div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Crack the hidden 4-color combination at the top of the recessed LED screen within 7 attempts.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="font-bold text-white mb-1.5">2. Feedback Indicator LEDs</div>
                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(34,197,94,0.8)]" />
                    <span>
                      <strong className="text-emerald-400">Green LED:</strong> Correct color in the exact right position.
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-white shrink-0 shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
                    <span>
                      <strong className="text-white">White LED:</strong> Correct color, but placed in the wrong position.
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-slate-900 border border-slate-700 shrink-0" />
                    <span>
                      <strong className="text-slate-400">Unlit LED:</strong> Color is not in the secret code.
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="font-bold text-white mb-1">3. 2-Device Multiplayer Room Code</div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Tap <strong className="text-orange-400">2P CODE</strong> on the console to get a 4-character Room Code. Enter that code on a second phone, tablet, or laptop to race head-to-head on the same combination in real time.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-white text-xs">Allow Duplicate Colors</div>
                  <div className="text-[11px] text-slate-400">
                    Standard rules use 4 distinct colors out of 7
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !allowDuplicates;
                    setAllowDuplicates(next);
                    startLocalGame(gameMode, currentLevel, next);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    allowDuplicates
                      ? 'bg-orange-500 text-white'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {allowDuplicates ? 'Duplicates: ON' : 'Distinct Only'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
