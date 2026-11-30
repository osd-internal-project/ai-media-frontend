// Motion tokens from docs/ai-media/design/motion-spec.md §1; every animated component reads from here.
export const ease = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};

export const easeCss = {
  out: "cubic-bezier(0.22, 1, 0.36, 1)",
  inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
};

export const spring = {
  snappy: { type: "spring", stiffness: 500, damping: 35 } as const,
  soft: { type: "spring", stiffness: 300, damping: 30 } as const,
  bouncy: { type: "spring", stiffness: 600, damping: 18 } as const,
};

export const dur = { xs: 0.15, sm: 0.2, md: 0.3, lg: 0.45, reveal: 0.9 };
export const stagger = { list: 0.04, rows: 0.06, menu: 0.035 };

/** Only the first screenful staggers (spec §2); later items appear without delay. */
export const STAGGER_LIMIT = 12;
export const staggerDelay = (index: number, step: number = stagger.list) =>
  index < STAGGER_LIMIT ? index * step : 0;

/**
 * A result tile that can be deleted (motion-spec 4.7): slides 24px left and fades in 380ms,
 * neighbours slide into the gap. Use on a motion element inside <AnimatePresence initial={false}>.
 */
export const removableTile = {
  layout: true,
  initial: false,
  exit: { opacity: 0, x: -24, scale: 0.96, transition: { duration: 0.38, ease: ease.out } },
  transition: spring.soft,
} as const;
