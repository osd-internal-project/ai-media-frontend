/**
 * MiniMax-H3 output size per ratio at 768P, sent for history/preview only.
 * Not in the Huawei doc (it only says 768P) — short side 768 is our assumption;
 * the credit formula uses seconds, never width × height.
 */
export const RATIO_SIZE_MAP: Record<
  string,
  Record<string, { width: number; height: number }>
> = {
  "768P": {
    "21:9": { width: 1792, height: 768 },
    "16:9": { width: 1366, height: 768 },
    "4:3": { width: 1024, height: 768 },
    "1:1": { width: 768, height: 768 },
    "3:4": { width: 768, height: 1024 },
    "9:16": { width: 768, height: 1366 },
  },
};

/** Reference limits from the Huawei doc (CreateMiniMaxH3VideoGeneration). */
export const REFERENCE_LIMITS = { image: 9, video: 3, audio: 3 } as const;
