"use client";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { ease } from "@/app/lib/motion";

/**
 * A bar that wipes in from the left the first time it scrolls into view (motion-spec 4.14).
 * clip-path is not covered by MotionConfig's reduced-motion rule, so it checks the preference itself.
 */
export default function RevealBar(props: HTMLMotionProps<"div">) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
      whileInView={{ clipPath: "inset(0 0% 0 0)" }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, ease: ease.out }}
      {...props}
    />
  );
}
