"use client";
import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { spring } from "@/app/lib/motion";

type Box = { x: number; y: number; w: number; h: number };

interface Props {
  /** CSS selector of the active target inside the pill's parent (the positioned host). */
  selector: string;
  /** Re-measure when this changes (the active key). */
  activeKey: string | number | undefined;
  className?: string;
  style?: CSSProperties;
}

/**
 * Background that springs from the old active control to the new one (spec 4.1/4.2).
 * Measures the target in the DOM, so it works over antd Menu/Segmented without forking them.
 * The host is the pill's own parent: a ref on the parent is not attached yet when this child's
 * layout effect runs in the same commit, which left the pill unmeasured on first load.
 */
export default function SlidingPill({ selector, activeKey, className, style }: Props) {
  const self = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<Box | null>(null);

  useLayoutEffect(() => {
    const host = self.current?.parentElement;
    if (!host) return;
    const measure = () => {
      const target = host.querySelector<HTMLElement>(selector);
      if (!target) {
        setBox(null);
        return;
      }
      const h = host.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      setBox({
        x: t.left - h.left + host.scrollLeft,
        y: t.top - h.top + host.scrollTop,
        w: t.width,
        h: t.height,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    // antd Menu can render its items or move the selected class after this effect ran.
    const mo = new MutationObserver(measure);
    mo.observe(host, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [selector, activeKey]);

  return (
    <motion.span
      ref={self}
      aria-hidden
      className={className}
      initial={false}
      animate={box ? { x: box.x, y: box.y, width: box.w, height: box.h, opacity: 1 } : { opacity: 0 }}
      transition={spring.snappy}
      style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none", zIndex: 0, ...style }}
    />
  );
}
