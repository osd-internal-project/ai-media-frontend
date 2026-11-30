"use client";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

type MentionOption = { value: string; label: ReactNode };

/**
 * Chips for the references a prompt mentions (motion-spec 4.10). antd Mentions is a plain
 * textarea, so the chip cannot sit inline; it pops in (scale 0.3→1, 380ms overshoot) under the
 * field as soon as "@name" matches an uploaded file, and leaves when the mention is deleted.
 */
export default function MentionChips({ prompt, options, tint }: { prompt: string; options: MentionOption[]; tint: string }) {
  const used = options.filter((o) => o.value && prompt.includes(`@${o.value}`));
  return (
    <div aria-live="polite" style={{ display: "flex", flexWrap: "wrap", gap: 6, minHeight: used.length ? 24 : 0 }}>
      <AnimatePresence initial={false}>
        {used.map((o) => (
          <motion.span
            key={o.value}
            layout
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.38, ease: [0.34, 1.8, 0.64, 1] }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "2px 10px 2px 4px",
              borderRadius: 999,
              background: tint,
            }}
          >
            {o.label}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
