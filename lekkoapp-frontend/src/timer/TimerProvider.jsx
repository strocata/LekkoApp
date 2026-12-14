import { useEffect, useRef, useState } from "react";
import { timerLog } from "../api.js";
import { LONG_BREAK_EVERY, MODES, TimerContext } from "./TimerContext.js";

// The Pomodoro timer lives here, at app level, so it keeps running while you switch
// screens, and the sidebar mini-timer can show it too.
//
// Rules:
// - Only Focus sessions with a task are logged to the API (start -> complete / interrupt).
//   Breaks and task-less focus run locally only.
// - The clock stores *when it ends* (endsAt), not a counter. Background tabs slow down
//   setInterval; a timestamp stays exact.
// - State is saved to localStorage, so a page reload continues where it was.

const full = (mode) => MODES[mode].mins * 60;

const INITIAL = {
  mode: "focus",
  running: false,
  endsAt: null, // ms timestamp while running
  remaining: full("focus"), // seconds left while paused / idle
  task: null, // { id, title, projectId }
  sessionId: null, // open API session for the current focus
  focusCount: 0, // finished focus sessions (decides short vs long break)
};

function load(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return saved && MODES[saved.mode] ? { ...INITIAL, ...saved } : INITIAL;
  } catch {
    return INITIAL;
  }
}

// Three short beeps when a session ends. Web Audio, no sound files needed.
function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + 0.2);
    });
  } catch {
    /* no audio available: fine */
  }
}

export default function TimerProvider({ userId, children }) {
  const storageKey = `lekko-timer-${userId}`; // per user, so another login doesn't inherit it
  const [state, setState] = useState(() => load(storageKey));
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false); // an API call is in flight
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0); // bumps after every API write -> screens reload

  const update = (patch) => setState((s) => ({ ...s, ...patch }));
  const bump = () => setVersion((v) => v + 1);

  const remaining = state.running ? Math.max(0, Math.ceil((state.endsAt - now) / 1000)) : state.remaining;
  const total = full(state.mode);

  // Save on every change.
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* private mode etc. */
    }
  }, [state, storageKey]);

  // Close an open API session; errors are shown but never block the timer.
  async function closeSession(reason) {
    if (!state.sessionId) return;
    try {
      if (reason) await timerLog.interrupt(state.sessionId, reason);
      else await timerLog.complete(state.sessionId);
    } catch (err) {
      setError(`Could not save the session: ${err.message}`);
    }
    bump();
  }

  function goTo(mode, extra = {}) {
    update({ mode, running: false, endsAt: null, remaining: full(mode), sessionId: null, ...extra });
  }

  // Called by the clock when it hits 00:00.
  async function finish() {
    beep();
    if (state.mode === "focus") {
      await closeSession(null); // null reason = completed
      const count = state.focusCount + 1;
      goTo(count % LONG_BREAK_EVERY === 0 ? "long" : "short", { focusCount: count });
    } else {
      goTo("focus");
    }
  }

  // The clock: while running, tick 4x per second; at zero, finish.
  // `finishRef` always points at the newest finish() so the interval never uses stale state.
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });
  useEffect(() => {
    if (!state.running) return;
    const id = setInterval(() => {
      if (Date.now() >= state.endsAt) {
        clearInterval(id);
        finishRef.current();
      } else {
        setNow(Date.now());
      }
    }, 250);
    return () => clearInterval(id);
  }, [state.running, state.endsAt]);

  // Show the countdown in the browser tab title while running.
  useEffect(() => {
    if (!state.running) return;
    const before = document.title;
    const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
    const ss = String(remaining % 60).padStart(2, "0");
    document.title = `${mm}:${ss} · ${MODES[state.mode].label} — LEKKO.`;
    return () => {
      document.title = before;
    };
  }, [state.running, state.mode, remaining]);

  async function start() {
    setError("");
    let sessionId = state.sessionId;
    // A new focus with a task opens a session in the API (resuming a paused one doesn't).
    if (state.mode === "focus" && state.task && !sessionId) {
      setBusy(true);
      try {
        sessionId = (await timerLog.start(state.task.id)).sessionId;
        bump();
      } catch (err) {
        setError(`Not logged: ${err.message}`);
      } finally {
        setBusy(false);
      }
    }
    const t = Date.now();
    setNow(t);
    update({ running: true, endsAt: t + state.remaining * 1000, sessionId });
  }

  function pause() {
    update({ running: false, endsAt: null, remaining });
  }

  async function reset() {
    await closeSession("reset");
    goTo(state.mode);
  }

  async function skip() {
    if (state.mode === "focus") {
      await closeSession("skipped");
      goTo(state.focusCount % LONG_BREAK_EVERY === LONG_BREAK_EVERY - 1 ? "long" : "short");
    } else {
      goTo("focus");
    }
  }

  async function switchMode(mode) {
    if (mode === state.mode) return;
    await closeSession("mode changed");
    goTo(mode);
  }

  // Picking a task is only allowed while no session is open (see Timer screen).
  function selectTask(task) {
    update({ task: task ? { id: task.id, title: task.title, projectId: task.projectId } : null });
  }

  const value = {
    ...state,
    remaining,
    total,
    busy,
    error,
    version,
    start,
    pause,
    reset,
    skip,
    switchMode,
    selectTask,
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}
