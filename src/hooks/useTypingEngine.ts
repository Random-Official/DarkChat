import { useState, useCallback, useRef, useEffect } from "react";
import { getRandomWords, getRandomQuote } from "@/lib/wordLists";

export type GameMode = "time" | "words" | "quote";
export type GameState = "idle" | "running" | "finished";

export interface TypingStats {
  wpm: number;
  raw: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  time: number;
  consistency: number;
}

export interface WordStatus {
  word: string;
  typed: string;
  status: "pending" | "current" | "correct" | "incorrect";
}

interface UseTypingEngineReturn {
  words: WordStatus[];
  currentWordIndex: number;
  gameState: GameState;
  gameMode: GameMode;
  timeLeft: number;
  stats: TypingStats | null;
  mistakes: number;
  setGameMode: (mode: GameMode) => void;
  setTimeDuration: (duration: number) => void;
  setWordCount: (count: number) => void;
  startTest: () => void;
  restartTest: () => void;
  handleInput: (key: string) => void;
  typedChars: string;
}

// Time and word count options are used in the UI components

export function useTypingEngine(): UseTypingEngineReturn {
  const [gameMode, setGameModeState] = useState<GameMode>("time");
  const [gameState, setGameState] = useState<GameState>("idle");
  const [words, setWords] = useState<WordStatus[]>([]);
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [stats, setStats] = useState<TypingStats | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [typedChars, setTypedChars] = useState("");

  const [timeDuration, setTimeDuration] = useState(60);
  const [wordCount, setWordCount] = useState(50);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const keystrokeTimesRef = useRef<number[]>([]);
  const wordsRef = useRef<WordStatus[]>([]);

  useEffect(() => {
    wordsRef.current = words;
  }, [words]);

  // Compute live mistakes count
  const computeMistakes = useCallback((currentWords: WordStatus[]): number => {
    let count = 0;
    for (let i = 0; i <= currentWordIndex && i < currentWords.length; i++) {
      const w = currentWords[i];
      if (w.status === "pending") continue;
      const typedLen = w.typed.length;
      const wordLen = w.word.length;
      for (let j = 0; j < Math.max(typedLen, wordLen); j++) {
        if (j < wordLen && j < typedLen) {
          if (w.typed[j] !== w.word[j]) count++;
        } else if (j >= wordLen && j < typedLen) {
          count++; // extra chars
        }
      }
    }
    return count;
  }, [currentWordIndex]);

  useEffect(() => {
    if (gameState !== "idle") {
      setMistakes(computeMistakes(words));
    }
  }, [words, gameState, computeMistakes]);

  const generateWords = useCallback(() => {
    let newWords: string[] = [];
    if (gameMode === "time") {
      newWords = getRandomWords(200);
    } else if (gameMode === "words") {
      newWords = getRandomWords(wordCount);
    } else if (gameMode === "quote") {
      newWords = getRandomQuote().split(" ");
    }
    const wordStatuses: WordStatus[] = newWords.map((w, i) => ({
      word: w,
      typed: "",
      status: i === 0 ? "current" : "pending",
    }));
    setWords(wordStatuses);
    setCurrentWordIndex(0);
    setStats(null);
    setTypedChars("");
  }, [gameMode, wordCount]);

  useEffect(() => {
    generateWords();
    setTimeLeft(timeDuration);
  }, [gameMode, timeDuration, wordCount, generateWords]);

  const calculateStats = useCallback(
    (finalTime: number): TypingStats => {
      const currentWords = wordsRef.current;
      let correctChars = 0;
      let incorrectChars = 0;
      let extraChars = 0;
      let missedChars = 0;
      let totalCorrectWords = 0;

      for (let i = 0; i < currentWords.length; i++) {
        const w = currentWords[i];
        if (w.status === "pending") continue;

        if (w.typed === w.word) {
          totalCorrectWords++;
          correctChars += w.word.length;
        } else {
          const typedLen = w.typed.length;
          const wordLen = w.word.length;

          for (let j = 0; j < Math.max(typedLen, wordLen); j++) {
            if (j < wordLen && j < typedLen) {
              if (w.typed[j] === w.word[j]) {
                correctChars++;
              } else {
                incorrectChars++;
              }
            } else if (j >= typedLen && j < wordLen) {
              missedChars++;
            } else if (j >= wordLen && j < typedLen) {
              extraChars++;
              incorrectChars++;
            }
          }
        }
      }

      const totalChars = correctChars + incorrectChars;
      const timeInMinutes = finalTime / 60;
      const wpm =
        timeInMinutes > 0
          ? Math.round(correctChars / 5 / timeInMinutes)
          : 0;
      const raw =
        timeInMinutes > 0 ? Math.round(totalChars / 5 / timeInMinutes) : 0;
      const accuracy =
        totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 100;

      // Calculate consistency based on keystroke timing variance
      const keystrokes = keystrokeTimesRef.current;
      let consistency = 100;
      if (keystrokes.length > 10) {
        const intervals: number[] = [];
        for (let i = 1; i < keystrokes.length; i++) {
          intervals.push(keystrokes[i] - keystrokes[i - 1]);
        }
        const mean =
          intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const variance =
          intervals.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
          intervals.length;
        const stdDev = Math.sqrt(variance);
        consistency = Math.max(0, Math.min(100, Math.round(100 - stdDev / 5)));
      }

      return {
        wpm,
        raw,
        accuracy,
        correctChars,
        incorrectChars,
        extraChars,
        missedChars,
        time: Math.round(finalTime),
        consistency,
      };
    },
    []
  );

  const finishTest = useCallback(
    (elapsed?: number) => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setGameState("finished");
      const finalTime =
        elapsed || (Date.now() - startTimeRef.current) / 1000;
      const finalStats = calculateStats(finalTime);
      setStats(finalStats);
    },
    [calculateStats]
  );

  const startTest = useCallback(() => {
    setGameState("running");
    startTimeRef.current = Date.now();
    keystrokeTimesRef.current = [];

    if (gameMode === "time") {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            finishTest(timeDuration);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev + 1);
      }, 1000);
    }
  }, [gameMode, timeDuration, finishTest]);

  const restartTest = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setGameState("idle");
    setTimeLeft(gameMode === "time" ? timeDuration : 0);
    generateWords();
    setStats(null);
    setMistakes(0);
  }, [gameMode, timeDuration, generateWords]);

  const handleInput = useCallback(
    (key: string) => {
      if (gameState === "finished") return;

      if (gameState === "idle") {
        startTest();
      }

      keystrokeTimesRef.current.push(Date.now());
      setTypedChars((prev) => prev + key);

      setWords((prevWords) => {
        const newWords = [...prevWords];
        const currentWord = newWords[currentWordIndex];
        if (!currentWord) return prevWords;

        if (key === "Backspace") {
          if (currentWord.typed.length > 0) {
            currentWord.typed = currentWord.typed.slice(0, -1);
          } else if (currentWordIndex > 0) {
            // Go back to previous word
            newWords[currentWordIndex].status = "pending";
            newWords[currentWordIndex].typed = "";
            const prevIdx = currentWordIndex - 1;
            newWords[prevIdx].status = "current";
            setCurrentWordIndex(prevIdx);
          }
          return newWords;
        }

        if (key === " ") {
          // Submit current word and move to next
          const typedLen = currentWord.typed.length;
          currentWord.status =
            typedLen > 0 && currentWord.typed === currentWord.word
              ? "correct"
              : "incorrect";

          const nextIdx = currentWordIndex + 1;
          if (nextIdx >= newWords.length) {
            // All words done
            if (gameMode !== "time") {
              setTimeout(() => {
                const elapsed =
                  (Date.now() - startTimeRef.current) / 1000;
                finishTest(elapsed);
              }, 0);
            }
            return newWords;
          }

          newWords[nextIdx].status = "current";
          setCurrentWordIndex(nextIdx);
          return newWords;
        }

        if (key.length === 1) {
          currentWord.typed += key;
        }

        return newWords;
      });
    },
    [gameState, currentWordIndex, gameMode, startTest, finishTest]
  );

  const setGameMode = useCallback((mode: GameMode) => {
    setGameModeState(mode);
    setGameState("idle");
    setTimeLeft(mode === "time" ? 60 : 0);
    setStats(null);
  }, []);

  return {
    words,
    currentWordIndex,
    gameState,
    gameMode,
    timeLeft,
    stats,
    mistakes,
    setGameMode,
    setTimeDuration,
    setWordCount,
    startTest,
    restartTest,
    handleInput,
    typedChars,
  };
}
