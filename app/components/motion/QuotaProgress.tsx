"use client";
import { Progress, type ProgressProps } from "antd";
import { useInView } from "motion/react";
import { useRef } from "react";

type Props = ProgressProps & {
  /** Bar colour once usage reaches 90% (motion-spec 4.14). */
  warnColor?: string;
};

/**
 * antd Progress that fills from 0 to its value when it scrolls into view (700ms ease.out), and
 * at ≥ 90% switches to the warning colour and pulses every 1.2s. Styles live in globals.css.
 */
export default function QuotaProgress({ percent = 0, warnColor, strokeColor, className, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const warn = percent >= 90;
  return (
    <div ref={ref}>
      <Progress
        {...rest}
        percent={inView ? percent : 0}
        strokeColor={warn && warnColor ? warnColor : strokeColor}
        className={["quota-progress", warn ? "is-warn" : "", className ?? ""].join(" ").trim()}
      />
    </div>
  );
}
