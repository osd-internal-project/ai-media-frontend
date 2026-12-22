import { isAxiosError, type AxiosInstance } from "axios";
import type {
  IProviderPrice,
  IProviderPriceInput,
  IUsageFilter,
  IUsageLogPage,
  IUsageOptions,
  IUsageSummary,
  UsageLogIssue,
} from "../common/usage-cost.type";

const toParams = (filter: IUsageFilter) => {
  const list = (values: string[]) => (values.length ? values.join(",") : undefined);
  return {
    from: filter.from,
    to: filter.to,
    organizationIds: list(filter.organizationIds),
    userIds: list(filter.userIds),
    types: list(filter.types),
    models: list(filter.models),
    statuses: list(filter.statuses),
    includeLoadTest: filter.includeLoadTest ? "true" : undefined,
  };
};

/** ข้อความจาก backend (class-validator ส่งมาเป็น array) — ไม่กลืน error ให้หน้าจอดูเหมือนไม่มีข้อมูล */
export const usageCostError = async (error: unknown): Promise<string> => {
  if (isAxiosError(error)) {
    let data = error.response?.data;
    if (data instanceof Blob) {
      data = await data
        .text()
        .then(JSON.parse)
        .catch(() => undefined);
    }
    const detail = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    return detail || error.message;
  }
  return error instanceof Error ? error.message : String(error);
};

/** client ของรายงาน Usage & Cost — ทุก method โยน error ต่อให้หน้าจอแสดง */
const UsageCostService = (axiosInstance: AxiosInstance) => {
  const base = "/usage-cost";
  return {
    summary: (filter: IUsageFilter): Promise<IUsageSummary> =>
      axiosInstance.get(`${base}/summary`, { params: toParams(filter) }).then((res) => res.data),

    logs: (
      filter: IUsageFilter,
      query: { page: number; pageSize: number; issue?: UsageLogIssue },
    ): Promise<IUsageLogPage> =>
      axiosInstance
        .get(`${base}/logs`, { params: { ...toParams(filter), ...query } })
        .then((res) => res.data),

    options: (
      filter: Pick<IUsageFilter, "from" | "to" | "includeLoadTest">,
    ): Promise<IUsageOptions> =>
      axiosInstance
        .get(`${base}/options`, {
          params: {
            from: filter.from,
            to: filter.to,
            includeLoadTest: filter.includeLoadTest ? "true" : undefined,
          },
        })
        .then((res) => res.data),

    exportExcel: (filter: IUsageFilter): Promise<Blob> =>
      axiosInstance
        .get(`${base}/export`, { params: toParams(filter), responseType: "blob" })
        .then((res) => res.data),

    getFxRate: (): Promise<{ fxThb: number }> =>
      axiosInstance.get(`${base}/fx-rate`).then((res) => res.data),

    setFxRate: (fxThb: number): Promise<{ fxThb: number }> =>
      axiosInstance.patch(`${base}/fx-rate`, { fxThb }).then((res) => res.data),

    listPrices: (): Promise<IProviderPrice[]> =>
      axiosInstance.get(`${base}/prices`).then((res) => res.data),

    createPrice: (input: IProviderPriceInput): Promise<IProviderPrice> =>
      axiosInstance.post(`${base}/prices`, input).then((res) => res.data),

    deletePrice: (id: string): Promise<void> =>
      axiosInstance.delete(`${base}/prices/${id}`).then(() => undefined),
  };
};

export default UsageCostService;
