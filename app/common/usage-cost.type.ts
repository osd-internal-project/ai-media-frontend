/** รูปแบบข้อมูลของ report service `/usage-cost` */
export interface IUsageTotals {
  jobs: number;
  success: number;
  failed: number;
  other: number;
  failRatePct: number;
  activeUsers: number;
  activeDays: number;
  images: number;
  videos: number;
  videoSec: number;
  audios: number;
  token: number;
  tokenDiff: number;
  credit: number;
  expectedCredit: number;
  creditDiff: number;
  creditOver: number;
  creditUnder: number;
  creditNoFormula: number;
  costUsd: number;
  costThb: number;
  usdPer1000Credit: number | null;
  unpriced: number;
  unverifiable: number;
  tokenMismatch: number;
  firstUse: string;
  lastUse: string;
}

export interface IUsageGroup extends IUsageTotals {
  key: string;
  organizationId?: string;
  organization?: string;
  userId?: string;
  username?: string;
  fullname?: string;
  email?: string;
  model?: string;
  type?: string;
  day?: string;
  month?: string;
}

export interface ICreditEra {
  key: string;
  type: string;
  model: string;
  resolution: string;
  hasInputVideo: boolean;
  generateAudio: boolean;
  ratio: number | null;
  chargedRate: number | null;
  expectedRate: number | null;
  rateUnit: string;
  success: number;
  credit: number;
  expectedCredit: number;
  creditDiff: number;
  firstUse: string;
  lastUse: string;
}

export interface IUsageSummary {
  fxThb: number;
  totals: IUsageTotals;
  organizations: IUsageGroup[];
  users: IUsageGroup[];
  userModels: IUsageGroup[];
  models: IUsageGroup[];
  organizationModels: IUsageGroup[];
  days: IUsageGroup[];
  organizationDays: IUsageGroup[];
  months: IUsageGroup[];
  organizationMonths: IUsageGroup[];
  creditEras: ICreditEra[];
}

export interface IUsageLog {
  id: string;
  taskId: string | null;
  createdAt: string;
  organization: string;
  username: string;
  fullname: string;
  type: string;
  model: string;
  status: string;
  resolution: string;
  dims: string;
  durationSec: number;
  images: number;
  token: number;
  credit: number;
  /** null = ยังไม่มีราคาของโมเดลนี้ */
  costUsd: number | null;
  priceNote: string;
  expectedToken: number | null;
  tokenDiff: number | null;
  tokenCheck: string;
  tokenNote: string;
  expectedCredit: number | null;
  creditDiff: number | null;
  creditCheck: string;
  logMinusGallery: number;
}

export interface IUsageLogPage {
  fxThb: number;
  total: number;
  page: number;
  pageSize: number;
  data: IUsageLog[];
}

export interface IUsageOption {
  value: string;
  label: string;
}

export interface IUsageOptions {
  organizations: IUsageOption[];
  users: IUsageOption[];
  types: IUsageOption[];
  models: IUsageOption[];
}

export type UsageLogIssue = "token" | "credit" | "unpriced";

/** วันที่เป็นเวลาไทย YYYY-MM-DD รวมทั้งวันสุดท้าย */
export interface IUsageFilter {
  from: string;
  to: string;
  organizationIds: string[];
  userIds: string[];
  types: string[];
  models: string[];
  statuses: string[];
  includeLoadTest: boolean;
}

export type PriceUnit = "TOKEN_1M" | "IMAGE" | "SECOND" | "MINUTE";

export interface IProviderPriceInput {
  provider: string;
  modelKey: string;
  item: "output" | "input_image";
  unit: PriceUnit;
  rateUsd: number;
  resolution?: string | null;
  hasInputVideo?: boolean | null;
  hasAudio?: boolean | null;
  minPixels?: number | null;
  freeQty?: number;
  effectiveFrom: string;
  note?: string | null;
}

export interface IProviderPrice extends IProviderPriceInput {
  id: string;
  createdBy: string | null;
  canDelete: boolean;
}
