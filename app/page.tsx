"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { GEORGIAN_WORDS } from "@/lib/words";

type Phase = "setup" | "reveal" | "timer" | "end";
type TimerState = "idle" | "running" | "paused";

const WORDS = GEORGIAN_WORDS;

const timeOptions = [120, 180, 300];

export default function SpyGame() {
  /* -------------------- GAME STATE -------------------- */
  const [phase, setPhase] = useState<Phase>("setup");
  const [playerCount, setPlayerCount] = useState("");
  const [currentPlayer, setCurrentPlayer] = useState(0);

  const [impostorIndex, setImpostorIndex] = useState<number | null>(null);
  const [secretWord, setSecretWord] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  /* -------------------- TIMER STATE -------------------- */
  const [time, setTime] = useState(timeOptions[1]); // default 180
  const [timeLeft, setTimeLeft] = useState(timeOptions[1]); // default 180
  const [timerState, setTimerState] = useState<TimerState>("idle");

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const shortBeepRef = useRef<HTMLAudioElement | null>(null);
  const finalBeepRef = useRef<HTMLAudioElement | null>(null);

  /* -------------------- UTIL -------------------- */
  const clearTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const newGame = () => {
    clearTimer();
    setPhase("setup");
    setPlayerCount("");
    setCurrentPlayer(0);
    setImpostorIndex(null);
    setSecretWord(null);
    setRevealed(false);
    setTime(timeOptions[1]);
    setTimeLeft(timeOptions[1]);
    setTimerState("idle");
  };

  /* -------------------- SETUP -------------------- */
  const startGame = () => {
    const count = Number(playerCount);
    if (count < 3) return;

    setImpostorIndex(Math.floor(Math.random() * count));
    setSecretWord(WORDS[Math.floor(Math.random() * WORDS.length)]);
    setCurrentPlayer(0);
    setRevealed(false);
    setPhase("reveal");
  };

  /* -------------------- REVEAL -------------------- */
  const handleHideAndNext = () => {
    setRevealed(false);

    if (currentPlayer + 1 === Number(playerCount)) {
      setPhase("timer");
    } else {
      setCurrentPlayer((p) => p + 1);
    }
  };

  /* -------------------- TIMER -------------------- */
  const startTimer = () => {
    if (timerState === "running") return;

    setTimerState("running");
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearTimer();
          finalBeepRef.current?.play();
          setTimerState("idle");
          setPhase("end");
          return 0;
        }

        if (prev <= 10) {
          shortBeepRef.current?.play();
        }

        return prev - 1;
      });
    }, 1000);
  };

  const pauseTimer = () => {
    clearTimer();
    setTimerState("paused");
  };

  const resetTimer = () => {
    clearTimer();
    setTimeLeft(time); // reset to selected time
    setTimerState("idle");
  };

  // dropdown changes ONLY allowed before starting (idle)
  const handleTimeChange = (seconds: number) => {
    if (timerState !== "idle") return;
    setTime(seconds);
    setTimeLeft(seconds);
  };

  useEffect(() => clearTimer, []);

  const formatTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const formatLabel = (s: number) => `${Math.floor(s / 60)} Minute`;

  /* -------------------- UI -------------------- */
  return (
    <main className="min-h-screen bg-gray-950 flex flex-col">
      <div className="flex-1 flex items-center justify-center px-3">
        <div
          className="flex flex-col w-full max-w-[750px] mx-auto rounded-[5px]
                     p-4 sm:p-6
                     bg-gray-900 border border-gray-800
                     shadow-lg
                     gap-4
                     text-gray-100
                     min-h-[300px]"
        >
          <audio ref={shortBeepRef} src="/beep-short.mp3" preload="auto" />
          <audio ref={finalBeepRef} src="/beep-long.mp3" preload="auto" />

          {/* CONTENT AREA (RESERVED SPACE) */}
          <div className="flex-1 flex flex-col justify-center gap-4">
            {/* SETUP */}
            {phase === "setup" && (
              <>
                <h1 className="text-xl font-bold text-center">Spy Game</h1>

                <input
                  type="number"
                  min={3}
                  placeholder="Number of players"
                  value={playerCount}
                  onChange={(e) => setPlayerCount(e.target.value)}
                  className="w-full border border-gray-700 bg-gray-800 text-gray-100
                             p-3 rounded outline-none text-center text-lg
                             focus:ring-2 focus:ring-[#08ff8c]"
                />

                <button
                  onClick={startGame}
                  className="w-full bg-gray-800/70 border border-gray-700
                             py-3 rounded-md font-medium
                             hover:bg-[#08ff8c]/10 hover:text-[#08ff8c]
                             hover:border-[#08ff8c]"
                >
                  Start Game
                </button>
              </>
            )}

            {/* REVEAL */}
            {phase === "reveal" && (
              <>
                <h2 className="text-lg font-bold text-center">
                  Player {currentPlayer + 1}
                </h2>

                {!revealed ? (
                  <button
                    onClick={() => setRevealed(true)}
                    className="py-6 bg-gray-800 border border-gray-700 rounded-md
                               hover:border-[#08ff8c] hover:text-[#08ff8c]"
                  >
                    Tap to Reveal
                  </button>
                ) : (
                  <>
                    <div className="text-2xl font-bold text-center py-6">
                      {currentPlayer === impostorIndex
                        ? "YOU ARE THE IMPOSTOR"
                        : secretWord}
                    </div>

                    <button
                      onClick={handleHideAndNext}
                      className="bg-gray-800/70 border border-gray-700
                                 py-2 rounded-md
                                 hover:bg-[#08ff8c]/10 hover:text-[#08ff8c]"
                    >
                      Hide & Pass
                    </button>
                  </>
                )}
              </>
            )}

            {/* TIMER */}
            {phase === "timer" && (
              <>
                <h2 className="text-center text-lg font-bold">
                  Discussion Time
                </h2>

                <div className="text-center text-5xl font-mono tracking-widest">
                  {formatTime(timeLeft)}
                </div>

                {/* Show dropdown ONLY before timer starts */}
                {timerState === "idle" && (
                  <select
                    value={time}
                    onChange={(e) => handleTimeChange(Number(e.target.value))}
                    className="w-full border border-gray-700 bg-gray-800 text-gray-100
                               p-3 rounded outline-none text-center
                               focus:ring-2 focus:ring-[#08ff8c]"
                  >
                    {timeOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {formatLabel(opt)}
                      </option>
                    ))}
                  </select>
                )}

                <div className="flex gap-2 flex-col sm:flex-row">
                  {timerState === "idle" && (
                    <button
                      onClick={startTimer}
                      className="flex-1 bg-gray-800 border border-gray-700 py-2 rounded
                                 hover:border-[#08ff8c] hover:text-[#08ff8c]"
                    >
                      Start Timer
                    </button>
                  )}

                  {timerState === "running" && (
                    <button
                      onClick={pauseTimer}
                      className="flex-1 bg-gray-800 border border-gray-700 py-2 rounded
                                 hover:border-yellow-400 hover:text-yellow-400"
                    >
                      Pause
                    </button>
                  )}

                  {timerState === "paused" && (
                    <button
                      onClick={startTimer}
                      className="flex-1 bg-gray-800 border border-gray-700 py-2 rounded
                                 hover:border-[#08ff8c] hover:text-[#08ff8c]"
                    >
                      Resume
                    </button>
                  )}

                  <button
                    onClick={resetTimer}
                    className="flex-1 bg-gray-800/70 border border-gray-700 py-2 rounded
                               hover:border-red-400 hover:text-red-400"
                  >
                    Reset Timer
                  </button>
                </div>
              </>
            )}

            {/* END */}
            {phase === "end" && (
              <>
                <h2 className="text-xl font-bold text-center">Time’s Up</h2>
                <p className="text-center text-gray-400">
                  Discuss and find the impostor.
                </p>
              </>
            )}
          </div>

          {/* GLOBAL NEW GAME */}
          {phase !== "setup" && (
            <button
              onClick={newGame}
              className="mt-2 bg-gray-800/70 border border-gray-700
                         py-2 rounded-md text-sm
                         hover:border-[#08ff8c] hover:text-[#08ff8c]"
            >
              New Game
            </button>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <footer className="flex justify-center py-4">
        <a
          href="https://akaki-khimshiashvili.github.io/Portfolio/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Image
            src="/Akaki-logo.svg"
            alt="Akaki Logo"
            width={40}
            height={40}
            priority
          />
        </a>
      </footer>
    </main>
  );
}
