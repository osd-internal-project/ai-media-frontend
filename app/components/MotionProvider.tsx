"use client";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** OS "Reduce motion" drops movement app-wide and keeps opacity changes (spec §2). */
export default function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
