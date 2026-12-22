import { generationTypeLabel } from "@/app/common/generation-type";

export const formatInt = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 0 });

export const formatMoney = (value: number, digits = 2) =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

/** log เก็บประเภทเป็นคำสะกดเดิม `omnihumen` */
export const typeLabel = (type: string | undefined) =>
  generationTypeLabel(type === "omnihumen" ? "omnihuman" : type);

export const STATUS_LABEL: Record<string, string> = {
  success: "สำเร็จ",
  failed: "ล้มเหลว",
  pending: "กำลังทำ",
};
