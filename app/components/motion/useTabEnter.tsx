"use client";
import type { TabsProps } from "antd";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { dur, ease } from "@/app/lib/motion";

type TabItems = NonNullable<TabsProps["items"]>;

/**
 * Wraps antd Tabs items so the newly active panel slides 24px in from the side of the tab
 * clicked (motion-spec 4.1). Panels keep their identity, so form state inside survives; antd
 * hides the old panel at once, so only the entrance animates. A new `refreshKey` (e.g. the
 * Team/Personal view, spec 4.18) fades the active panel 0.4→1 as its data set changes.
 */
export function useTabEnter(activeKey: string | undefined, refreshKey?: string | number | boolean) {
  const order = useRef<string[]>([]);
  const [last, setLast] = useState({ key: activeKey, dir: 1 });
  // Derived during render: direction comes from where the new key sits relative to the old one.
  if (last.key !== activeKey) {
    const from = order.current.indexOf(String(last.key));
    const to = order.current.indexOf(String(activeKey));
    setLast({ key: activeKey, dir: to >= from ? 1 : -1 });
  }

  return (items: TabItems): TabItems => {
    order.current = items.map((item) => String(item.key));
    return items.map((item) => {
      const isActive = item.key === activeKey;
      return {
        ...item,
        children: (
          <motion.div
            initial={false}
            // The label changes with refreshKey, so motion replays the fade without remounting.
            animate={isActive ? `on-${String(refreshKey)}` : "off"}
            variants={{
              off: { x: last.dir * 24, opacity: 0, transition: { duration: 0 } },
              [`on-${String(refreshKey)}`]: { x: 0, opacity: [0.4, 1], transition: { duration: dur.sm, ease: ease.out } },
            }}
            style={{ height: "100%", minHeight: 0 }}
          >
            {item.children}
          </motion.div>
        ),
      };
    });
  };
}
