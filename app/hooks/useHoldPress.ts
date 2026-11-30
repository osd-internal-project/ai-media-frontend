"use client";
import { useAnimationControls } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

type Options = {
  /** Fires once the ring completes. */
  onHold: () => void;
  /** Fires on a keyboard press released before the ring completes (Enter/Space keep their old meaning). */
  onPress?: () => void;
  ms?: number;
};

/** Movement (px) that turns a press into a scroll and cancels the hold. */
const MOVE_CANCEL = 8;

/**
 * Long-press with a ring that draws for `ms` (motion-spec 4.5: 550ms, vibrate(10) on completion).
 * Release early and the ring rewinds. `consumeHeld()` tells a click handler to skip the click that
 * follows a completed hold. Touch keeps native scrolling: moving the finger cancels the hold.
 */
export function useHoldPress({ onHold, onPress, ms = 550 }: Options) {
  const ring = useAnimationControls();
  const [pressing, setPressing] = useState(false);
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  const origin = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const start = () => {
    held.current = false;
    setPressing(true);
    void ring.start({ pathLength: 1, opacity: 1, transition: { duration: ms / 1000, ease: "linear" } });
    timer.current = window.setTimeout(() => {
      timer.current = null;
      held.current = true;
      setPressing(false);
      navigator.vibrate?.(10);
      void ring.start({ opacity: 0, transition: { duration: 0.25 } }).then(() => ring.set({ pathLength: 0 }));
      onHold();
    }, ms);
  };

  /** Returns true when a hold was still pending (i.e. this was a short press). */
  const cancel = () => {
    origin.current = null;
    if (timer.current === null) return false;
    window.clearTimeout(timer.current);
    timer.current = null;
    setPressing(false);
    void ring.start({ pathLength: 0, transition: { duration: 0.15 } });
    return true;
  };

  const consumeHeld = () => {
    const wasHeld = held.current;
    held.current = false;
    return wasHeld;
  };

  const bind = {
    onPointerDown: (e: PointerEvent) => {
      if (e.button > 0) return;
      origin.current = { x: e.clientX, y: e.clientY };
      start();
    },
    onPointerMove: (e: PointerEvent) => {
      const o = origin.current;
      if (o && Math.hypot(e.clientX - o.x, e.clientY - o.y) > MOVE_CANCEL) cancel();
    },
    onPointerUp: () => void cancel(),
    onPointerLeave: () => void cancel(),
    onPointerCancel: () => void cancel(),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      if (!e.repeat) start();
    },
    onKeyUp: (e: KeyboardEvent) => {
      if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
      if (cancel()) onPress?.();
    },
  };

  return { bind, ring, pressing, consumeHeld };
}
