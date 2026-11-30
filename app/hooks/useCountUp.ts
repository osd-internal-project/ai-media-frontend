"use client";
import { animate, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { useEffect } from "react";
import { ease } from "@/app/lib/motion";

type Options = {
  /** ms; motion-spec 4.13 uses 700. */
  duration?: number;
  format?: (value: number) => string;
  /** Start value on mount; omit to show `value` at once and animate only later changes. */
  from?: number;
};

const formatInteger = (v: number) => Math.round(v).toLocaleString("en-US");

/**
 * A displayed number that eases to `value` instead of swapping (motion-spec 4.13).
 * Render the result inside `<motion.span>`. Under reduced motion it jumps straight to the value.
 */
export function useCountUp(value: number, { duration = 700, format = formatInteger, from }: Options = {}): MotionValue<string> {
  const mv = useMotionValue(from ?? value);
  const reduce = useReducedMotion();
  const display = useTransform(mv, format);

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: duration / 1000, ease: ease.out });
    return () => controls.stop();
  }, [value, duration, reduce, mv]);

  return display;
}
