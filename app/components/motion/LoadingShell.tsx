"use client";
import { Skeleton } from "antd";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { dur, ease } from "@/app/lib/motion";

interface Props {
  loading: boolean;
  /** Shape of the content being loaded; defaults to table-like rows. */
  skeleton?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
}

/**
 * Replaces a dark <Spin> overlay (motion-spec 4.16). Until the first load finishes it shows a
 * shimmering skeleton in the content's shape; the content then rises in. Later loads keep the
 * content mounted (filters keep their input) and only dim it, still blocking clicks like Spin did.
 */
export default function LoadingShell({ loading, skeleton, children, style }: Props) {
  const [settled, setSettled] = useState(false);
  const wasLoading = useRef(loading);
  useEffect(() => {
    if (wasLoading.current && !loading) setSettled(true);
    wasLoading.current = loading;
  }, [loading]);

  if (loading && !settled) {
    return (
      <div aria-busy="true" style={style}>
        {skeleton ?? <Skeleton active title={false} paragraph={{ rows: 8 }} />}
      </div>
    );
  }
  return (
    <motion.div
      aria-busy={loading}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: loading ? 0.6 : 1, y: 0 }}
      transition={{ duration: dur.md, ease: ease.out }}
      style={{ ...style, pointerEvents: loading ? "none" : undefined }}
    >
      {children}
    </motion.div>
  );
}

/** Card-grid skeleton for pages that load cards rather than rows. */
export function CardGridSkeleton({ count = 8, minWidth = 240, height = 200 }: { count?: number; minWidth?: number; height?: number }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(${minWidth}px, 1fr))`, gap: 16 }}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton.Node key={i} active className="shell-card-skeleton" style={{ height }} />
      ))}
    </div>
  );
}
