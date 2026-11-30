"use client";
import { AnimatePresence, motion, type HTMLMotionProps } from "motion/react";
import { createContext, useContext, useMemo, type HTMLAttributes, type ReactNode } from "react";
import { dur, ease, stagger, staggerDelay } from "@/app/lib/motion";

const RowOrder = createContext<Map<string, number>>(new Map());

/** Rows keep presence so a deleted row can play its exit before antd drops it. */
function Body({ children, ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody {...rest}>
      <AnimatePresence>{children}</AnimatePresence>
    </tbody>
  );
}

/**
 * Rows rise in 60ms apart (first 12 only), slide left and fade on delete in 380ms, and the
 * rest close the gap (motion-spec 4.7, §5). <tr> cannot collapse its height smoothly, so the
 * gap closes with a layout move once the row has left (the spec's own note on tables).
 */
function Row(props: HTMLAttributes<HTMLTableRowElement> & { "data-row-key"?: string | number }) {
  const order = useContext(RowOrder);
  const index = order.get(String(props["data-row-key"])) ?? 0;
  return (
    <motion.tr
      // `as`: antd hands plain DOM props; only the drag/animation handler types differ from motion's.
      {...(props as HTMLMotionProps<"tr">)}
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.38, ease: ease.out } }}
      transition={{ duration: dur.md, ease: ease.out, delay: staggerDelay(index, stagger.rows) }}
    />
  );
}

/** Pass as antd Table `components`. */
export const animatedTableComponents = { body: { wrapper: Body, row: Row } };

/** Wrap the Table so each row knows its position for the stagger. */
export function AnimatedRows<T>({
  rows,
  rowKey,
  pageSize,
  children,
}: {
  rows: readonly T[] | undefined;
  rowKey: (row: T) => string | number;
  /** With client-side paging, count the stagger from the top of each page. */
  pageSize?: number;
  children: ReactNode;
}) {
  const order = useMemo(
    () => new Map((rows ?? []).map((row, i) => [String(rowKey(row)), pageSize ? i % pageSize : i])),
    [rows, rowKey, pageSize],
  );
  return <RowOrder.Provider value={order}>{children}</RowOrder.Provider>;
}
