"use client";
import { motion, useInView } from "motion/react";
import { useRef, type CSSProperties } from "react";
import { useCountUp } from "@/app/hooks/useCountUp";

interface Props {
  value: number;
  format?: (value: number) => string;
  className?: string;
  style?: CSSProperties;
}

/** A figure that counts up from 0 the first time it scrolls into view (motion-spec 4.13/4.14). */
export default function CountUpText({ value, format, className, style }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const text = useCountUp(inView ? value : 0, { from: 0, format });
  return (
    <motion.span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums", ...style }}>
      {text}
    </motion.span>
  );
}
