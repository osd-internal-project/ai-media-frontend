"use client";
import { motion, useAnimationControls } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useCountUp } from "@/app/hooks/useCountUp";
import { formatCompactNumber } from "@/app/utils/format";

type Delta = { id: number; amount: number };

interface Props {
  cycle: number;
  onTop: number;
  style?: CSSProperties;
  /** Colour of a spend ("−N"). */
  spendColor: string;
  /** Colour of a top-up or refund ("+N"); pass the theme's success text tone so light mode passes 4.5:1. */
  gainColor: string;
}

/**
 * Header credit "82.8K + 250K" (motion-spec 4.13): both numbers count to the new balance in
 * 700ms, the change floats up as "−N" / "+N" and fades in 1.1s, and the figure dips to 0.96.
 */
export default function CreditCounter({ cycle, onTop, style, spendColor, gainColor }: Props) {
  const cycleText = useCountUp(cycle, { format: formatCompactNumber });
  const onTopText = useCountUp(onTop, { format: formatCompactNumber });
  const pulse = useAnimationControls();
  const [deltas, setDeltas] = useState<Delta[]>([]);
  const lastTotal = useRef(cycle + onTop);
  const nextId = useRef(0);

  useEffect(() => {
    const total = cycle + onTop;
    const change = total - lastTotal.current;
    lastTotal.current = total;
    if (change === 0) return;
    setDeltas((list) => [...list, { id: nextId.current++, amount: change }]);
    void pulse.start({ scale: [1, 0.96, 1], transition: { duration: 0.3 } });
  }, [cycle, onTop, pulse]);

  return (
    <motion.span animate={pulse} style={{ position: "relative", display: "inline-block", ...style }}>
      <motion.span>{cycleText}</motion.span> + <motion.span>{onTopText}</motion.span>
      {deltas.map((d) => (
        <motion.span
          key={d.id}
          aria-hidden
          initial={{ y: 6, opacity: 0 }}
          animate={{ y: [6, -6, -30], opacity: [0, 1, 0] }}
          transition={{ duration: 1.1, times: [0, 0.25, 1] }}
          onAnimationComplete={() => setDeltas((list) => list.filter((x) => x.id !== d.id))}
          style={{
            position: "absolute",
            right: -8,
            top: -10,
            fontSize: 12,
            fontWeight: 700,
            pointerEvents: "none",
            color: d.amount > 0 ? gainColor : spendColor,
          }}
        >
          {d.amount > 0 ? "+" : "−"}
          {formatCompactNumber(Math.abs(d.amount))}
        </motion.span>
      ))}
    </motion.span>
  );
}
