import { createContext, useContext } from "react";

// Context = a value that any component below <TimerProvider> can read with useTimer(),
// without passing it through every component's props.
export const TimerContext = createContext(null);

export function useTimer() {
  const timer = useContext(TimerContext);
  if (!timer) throw new Error("useTimer() must be used inside <TimerProvider>");
  return timer;
}

export const MODES = {
  focus: { label: "Focus", mins: 25 },
  short: { label: "Short break", mins: 5 },
  long: { label: "Long break", mins: 15 },
};

export const LONG_BREAK_EVERY = 4; // every 4th break is a long one
