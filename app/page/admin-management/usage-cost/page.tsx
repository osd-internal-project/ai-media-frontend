"use client";

import { Alert, Button, Card, message, Segmented, Skeleton, theme, Typography } from "antd";
import dayjs from "dayjs";
import { DollarSign, Download } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type FC, type ReactNode } from "react";
import { axiosCore, axiosReport } from "@/app/lib/axios/axios";
import MasterModelTypeServices from "@/app/services/master-model-type.service";
import UsageCostService, { usageCostError } from "@/app/services/usage-cost.service";
import type {
  IUsageFilter,
  IUsageGroup,
  IUsageOptions,
  IUsageSummary,
} from "@/app/common/usage-cost.type";
import PriceDrawer from "./components/price-drawer";
import UsageChart from "./components/usage-chart";
import UsageCheckView from "./components/usage-check-view";
import UsageFilters from "./components/usage-filters";
import UsageGroupTable, { type UsageTreeRow } from "./components/usage-group-table";
import UsageLogsTable from "./components/usage-logs-table";
import { formatInt, formatMoney, typeLabel } from "./usage-format";

const VIEWS = [
  { value: "organization", label: "องค์กร" },
  { value: "user", label: "ผู้ใช้" },
  { value: "model", label: "โมเดล" },
  { value: "day", label: "รายวัน" },
  { value: "month", label: "รายเดือน" },
  { value: "log", label: "ราย log" },
  { value: "check", label: "ตรวจ token / credit" },
] as const;
type View = (typeof VIEWS)[number]["value"];

const LIST_FIELDS = ["organizationIds", "userIds", "types", "models", "statuses"] as const;
const EMPTY_OPTIONS: IUsageOptions = { organizations: [], users: [], types: [], models: [] };
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** ตัวกรองอยู่ใน URL จึงส่งลิงก์ต่อหรือ refresh แล้วได้หน้าเดิม */
const readFilter = (params: URLSearchParams): IUsageFilter => {
  const day = (key: string, fallback: string) => {
    const value = params.get(key) ?? "";
    return DAY_PATTERN.test(value) ? value : fallback;
  };
  const list = (key: string) => params.get(key)?.split(",").filter(Boolean) ?? [];
  return {
    from: day("from", dayjs().startOf("month").format("YYYY-MM-DD")),
    to: day("to", dayjs().format("YYYY-MM-DD")),
    organizationIds: list("organizationIds"),
    userIds: list("userIds"),
    types: list("types"),
    models: list("models"),
    statuses: list("statuses"),
    includeLoadTest: params.get("includeLoadTest") === "true",
  };
};

const nest = (
  parents: IUsageGroup[],
  children: IUsageGroup[],
  parentKey: (child: IUsageGroup) => string,
): UsageTreeRow[] => {
  const byParent = new Map<string, IUsageGroup[]>();
  children.forEach((child) => {
    const key = parentKey(child);
    byParent.set(key, [...(byParent.get(key) ?? []), child]);
  });
  return parents.map((parent) => ({ ...parent, children: byParent.get(parent.key) }));
};

const Stat: FC<{ label: string; value: string; detail: ReactNode }> = ({ label, value, detail }) => {
  const { token } = theme.useToken();
  return (
    <Card size="small">
      <div className="text-xs" style={{ color: token.colorTextSecondary }}>
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      <div className="mt-1 text-xs tabular-nums" style={{ color: token.colorTextSecondary }}>
        {detail}
      </div>
    </Card>
  );
};

const UsageCostReport: FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { token } = theme.useToken();
  const [messageApi, contextHolder] = message.useMessage();
  const service = useMemo(() => UsageCostService(axiosReport), []);

  const query = searchParams.toString();
  const filter = useMemo(() => readFilter(new URLSearchParams(query)), [query]);
  const viewParam = searchParams.get("view");
  const view: View = VIEWS.find((item) => item.value === viewParam)?.value ?? "organization";

  const [summary, setSummary] = useState<IUsageSummary | null>(null);
  const [options, setOptions] = useState<IUsageOptions>(EMPTY_OPTIONS);
  const [modelNames, setModelNames] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [isPriceOpen, setIsPriceOpen] = useState(false);
  // เพิ่มเมื่อราคาหรืออัตราแลกเปลี่ยนเปลี่ยน
  const [version, setVersion] = useState(0);

  // แยกจาก query เพื่อไม่ให้การสลับมุมมองโหลดข้อมูลใหม่
  const filterKey = JSON.stringify(filter);
  const stableFilter = useMemo<IUsageFilter>(() => JSON.parse(filterKey), [filterKey]);
  const { from, to, includeLoadTest } = stableFilter;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    service
      .summary(stableFilter)
      .then((next) => {
        if (cancelled) return;
        setSummary(next);
        setError(null);
      })
      .catch(async (cause) => {
        const text = await usageCostError(cause);
        if (cancelled) return;
        // ไม่ทิ้งตัวเลขของตัวกรองก่อนหน้าค้างไว้ใต้ตัวกรองใหม่
        setSummary(null);
        setError(text);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [service, stableFilter, version]);

  useEffect(() => {
    let cancelled = false;
    service
      .options({ from, to, includeLoadTest })
      .then((next) => {
        if (!cancelled) setOptions(next);
      })
      .catch((cause) => console.error("Failed to load usage filter options", cause));
    return () => {
      cancelled = true;
    };
  }, [service, from, to, includeLoadTest]);

  useEffect(() => {
    // ชื่อโมเดลเป็นแค่การแสดงผล โหลดไม่ได้ก็ใช้ model id
    MasterModelTypeServices(axiosCore)
      .findAll({ includeInactive: true })
      .then((models) =>
        setModelNames(
          new Map(
            (models ?? [])
              .filter((model) => model.modelType && model.name)
              .map((model) => [model.modelType, model.name] as [string, string]),
          ),
        ),
      )
      .catch((cause) => console.error("Failed to load model names", cause));
  }, []);

  const modelName = useCallback(
    (id: string | undefined) => (id ? modelNames.get(id) ?? id : "ไม่ระบุโมเดล"),
    [modelNames],
  );

  const navigate = (next: IUsageFilter, nextView: View) => {
    const params = new URLSearchParams({ from: next.from, to: next.to });
    LIST_FIELDS.forEach((field) => {
      if (next[field].length) params.set(field, next[field].join(","));
    });
    if (next.includeLoadTest) params.set("includeLoadTest", "true");
    if (nextView !== "organization") params.set("view", nextView);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const exportExcel = async () => {
    setExporting(true);
    try {
      const blob = await service.exportExcel(stableFilter);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `usage-cost_${from}_${to}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      messageApi.error(`Export ไม่สำเร็จ: ${await usageCostError(cause)}`);
    } finally {
      setExporting(false);
    }
  };

  const modelLabel = (row: IUsageGroup) =>
    `${modelName(row.model)}${row.type ? ` · ${typeLabel(row.type)}` : ""}`;

  const userLabel = (row: IUsageGroup) => (
    <span className="inline-flex flex-col align-middle">
      <span>{row.fullname || row.username}</span>
      <Typography.Text style={{ fontSize: 12, color: token.colorTextSecondary }}>
        {[row.username, row.organization].filter(Boolean).join(" · ")}
      </Typography.Text>
    </span>
  );

  const renderView = (data: IUsageSummary) => {
    const common = { totals: data.totals, loading };
    switch (view) {
      case "organization":
        return (
          <UsageGroupTable
            key={view}
            {...common}
            nameTitle="องค์กร / โมเดล"
            rows={nest(data.organizations, data.organizationModels, (row) => row.organizationId ?? "")}
            renderName={(row) => (row.model === undefined ? row.organization : modelLabel(row))}
            sortName={(row) => (row.model === undefined ? row.organization ?? "" : modelLabel(row))}
          />
        );
      case "user":
        return (
          <UsageGroupTable
            key={view}
            {...common}
            nameTitle="ผู้ใช้ / โมเดล"
            rows={nest(data.users, data.userModels, (row) => `${row.organizationId}|${row.userId}`)}
            renderName={(row) => (row.model === undefined ? userLabel(row) : modelLabel(row))}
            sortName={(row) =>
              row.model === undefined ? row.fullname || row.username || "" : modelLabel(row)
            }
          />
        );
      case "model":
        return (
          <UsageGroupTable
            key={view}
            {...common}
            nameTitle="โมเดล"
            rows={data.models}
            renderName={modelLabel}
            sortName={modelLabel}
          />
        );
      case "day":
      case "month": {
        const isDay = view === "day";
        const label = (row: IUsageGroup) => row.organization ?? (isDay ? row.day : row.month) ?? "";
        return (
          <UsageGroupTable
            key={view}
            {...common}
            nameTitle={isDay ? "วันที่ / องค์กร" : "เดือน / องค์กร"}
            rows={nest(
              isDay ? data.days : data.months,
              isDay ? data.organizationDays : data.organizationMonths,
              (row) => (isDay ? row.day : row.month) ?? "",
            )}
            renderName={label}
            sortName={label}
          />
        );
      }
      case "log":
        return (
          <UsageLogsTable
            key={filterKey}
            filter={stableFilter}
            modelName={modelName}
            version={version}
          />
        );
      case "check":
        return (
          <UsageCheckView
            summary={data}
            filter={stableFilter}
            loading={loading}
            modelName={modelName}
            version={version}
          />
        );
    }
  };

  const totals = summary?.totals;

  return (
    <div className="flex flex-col gap-4">
      {contextHolder}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold" style={{ color: token.colorTextBase }}>
          Usage & Cost
        </h2>
        <div className="flex gap-2">
          <Button icon={<DollarSign size={16} />} onClick={() => setIsPriceOpen(true)}>
            ราคาและค่าเงิน
          </Button>
          <Button
            type="primary"
            icon={<Download size={16} />}
            loading={exporting}
            disabled={!totals?.jobs}
            onClick={exportExcel}
          >
            Export Excel
          </Button>
        </div>
      </div>

      <UsageFilters
        filter={filter}
        options={options}
        modelName={modelName}
        onChange={(patch) => navigate({ ...filter, ...patch }, view)}
      />

      {error && (
        <Alert
          type="error"
          showIcon
          message="โหลดรายงานไม่สำเร็จ"
          description={error}
          action={<Button onClick={() => setVersion((value) => value + 1)}>ลองใหม่</Button>}
        />
      )}

      {!summary && !error && <Skeleton active paragraph={{ rows: 10 }} />}

      {summary && totals && (
        <div
          className="flex flex-col gap-4"
          style={{ opacity: loading ? 0.6 : 1, transition: "opacity 150ms ease" }}
          aria-busy={loading}
        >
          {totals.unpriced > 0 && (
            <Alert
              type="warning"
              showIcon
              message={`${formatInt(totals.unpriced)} งานยังไม่มีราคา ไม่รวมในต้นทุน`}
              action={<Button onClick={() => setIsPriceOpen(true)}>เพิ่มราคา</Button>}
            />
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="ต้นทุน (USD)"
              value={formatMoney(totals.costUsd)}
              detail={`${formatMoney(totals.costThb)} บาท ที่ ${summary.fxThb} บาท/USD`}
            />
            <Stat
              label="Credit ที่ใช้"
              value={formatInt(totals.credit)}
              detail={
                totals.usdPer1000Credit === null
                  ? "ไม่มีงานที่สำเร็จ"
                  : `${formatMoney(totals.usdPer1000Credit)} USD ต่อ 1,000 credit`
              }
            />
            <Stat
              label="งานทั้งหมด"
              value={formatInt(totals.jobs)}
              detail={`สำเร็จ ${formatInt(totals.success)} · ล้มเหลว ${formatInt(totals.failed)} (${totals.failRatePct}%)${
                totals.other ? ` · อื่น ๆ ${formatInt(totals.other)}` : ""
              }`}
            />
            <Stat
              label="ผู้ใช้งาน"
              value={formatInt(totals.activeUsers)}
              detail={`รูป ${formatInt(totals.images)} · วิดีโอ ${formatInt(totals.videos)} · เสียง ${formatInt(totals.audios)}`}
            />
          </div>

          <Typography.Text style={{ fontSize: 12, color: token.colorTextSecondary }}>
            ต้นทุน = ราคาตั้งของ provider × usage ของงานที่สำเร็จ ไม่ใช่ยอดบิล
            ไม่รวมส่วนลด โควตาฟรี แพ็กเกจรายเดือน และงานล้มเหลวที่ provider ยังเก็บเงิน
          </Typography.Text>

          <Card size="small">
            <UsageChart from={from} to={to} days={summary.days} months={summary.months} />
          </Card>

          <Card size="small">
            <div className="mb-3 overflow-x-auto">
              <Segmented
                aria-label="มุมมอง"
                value={view}
                onChange={(value) => navigate(filter, value as View)}
                options={VIEWS.map(({ value, label }) => ({ value, label }))}
              />
            </div>
            {renderView(summary)}
          </Card>
        </div>
      )}

      <PriceDrawer
        open={isPriceOpen}
        modelName={modelName}
        onClose={() => setIsPriceOpen(false)}
        onChanged={() => setVersion((value) => value + 1)}
      />
    </div>
  );
};

/** useSearchParams ต้องอยู่ใต้ Suspense ไม่งั้น next build ล้ม */
const UsageCostPage: FC = () => (
  <Suspense fallback={<Skeleton active paragraph={{ rows: 10 }} />}>
    <UsageCostReport />
  </Suspense>
);

export default UsageCostPage;
