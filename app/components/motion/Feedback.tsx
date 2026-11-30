"use client";
import { CheckOutlined } from "@ant-design/icons";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { aiCaveColors } from "@/app/theme/themeConfig";
import { ease } from "@/app/lib/motion";

const SPARKS = 8;

/**
 * Wraps a star icon (motion-spec 4.17): turning on pops it to 1.35 with a −12° tilt and throws
 * 8 sparks 34px out in 520ms; turning off dips it to 0.8. Plays on change, never on mount.
 */
export function FavoriteBurst({ on, children }: { on: boolean; children: ReactNode }) {
  const icon = useAnimationControls();
  const reduce = useReducedMotion();
  const first = useRef(true);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    void icon.start(
      on ? { scale: [1, 1.35, 1], rotate: [0, -12, 0] } : { scale: [1, 0.8, 1] },
      { duration: 0.42, ease: ease.out },
    );
    if (on && !reduce) setBurst((n) => n + 1);
  }, [on, icon, reduce]);

  return (
    <span style={{ position: "relative", display: "inline-flex" }}>
      <motion.span animate={icon} style={{ display: "inline-flex" }}>
        {children}
      </motion.span>
      {burst > 0 &&
        Array.from({ length: SPARKS }, (_, i) => {
          const a = (i / SPARKS) * Math.PI * 2;
          return (
            <motion.span
              key={`${burst}-${i}`}
              aria-hidden
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={{ x: Math.cos(a) * 34, y: Math.sin(a) * 34, opacity: 0, scale: 0.2 }}
              transition={{ duration: 0.52, ease: ease.out }}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 6,
                height: 6,
                marginLeft: -3,
                marginTop: -3,
                borderRadius: "50%",
                background: aiCaveColors.warning,
                pointerEvents: "none",
              }}
            />
          );
        })}
    </span>
  );
}

/** `copied` stays true for 1.5s after `flash()` (motion-spec 4.17). */
export function useCopied(ms = 1500) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  const flash = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    setCopied(true);
    timer.current = window.setTimeout(() => setCopied(false), ms);
  };
  return { copied, flash };
}

/** Copy icon that turns into a ✓ (scale 0, −45° → rest) plus "คัดลอกแล้ว" while `copied`. */
export function CopiedIcon({ copied, idle, color }: { copied: boolean; idle: ReactNode; color: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="done"
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 600, damping: 18 }}
            style={{ display: "inline-flex", color }}
          >
            <CheckOutlined />
          </motion.span>
        ) : (
          <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: "inline-flex" }}>
            {idle}
          </motion.span>
        )}
      </AnimatePresence>
      {copied ? (
        <span role="status" style={{ color, fontSize: 12, whiteSpace: "nowrap" }}>
          คัดลอกแล้ว
        </span>
      ) : null}
    </span>
  );
}

type DownloadStage = "idle" | "ring" | "done";

/**
 * Download press feedback (motion-spec §5): the icon becomes a ring that draws once (600ms), then a ✓
 * for 1s. The browser downloads the file itself, so this acknowledges the hand-off, not real progress.
 */
export function useDownloadFeedback() {
  const [stage, setStage] = useState<DownloadStage>("idle");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const start = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    setStage("ring");
    timers.current = [
      window.setTimeout(() => setStage("done"), 600),
      window.setTimeout(() => setStage("idle"), 1600),
    ];
  };
  return { stage, start };
}

export function DownloadIcon({ stage, idle, color }: { stage: DownloadStage; idle: ReactNode; color: string }) {
  return (
    <span style={{ display: "inline-grid", placeItems: "center", width: 16, height: 16 }}>
      <AnimatePresence mode="wait" initial={false}>
        {stage === "ring" ? (
          <motion.svg key="ring" width={16} height={16} viewBox="0 0 16 16" aria-hidden exit={{ opacity: 0, transition: { duration: 0.1 } }}>
            <motion.circle
              cx={8}
              cy={8}
              r={6.5}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeLinecap="round"
              initial={{ pathLength: 0, rotate: -90 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, ease: ease.inOut }}
              style={{ originX: 0.5, originY: 0.5 }}
            />
          </motion.svg>
        ) : stage === "done" ? (
          <motion.span
            key="done"
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 600, damping: 18 }}
            style={{ display: "inline-flex", color }}
          >
            <CheckOutlined />
          </motion.span>
        ) : (
          <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: "inline-flex" }}>
            {idle}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
