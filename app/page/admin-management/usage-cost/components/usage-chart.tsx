"use client";

import { Segmented, theme } from "antd";
import dayjs from "dayjs";
import { useMemo, useState, type FC } from "react";
import type { IUsageGroup } from "@/app/common/usage-cost.type";
import { formatInt, formatMoney } from "../usage-format";

type Metric = "costUsd" | "credit" | "jobs";

const METRICS: { value: Metric; label: string; format: (value: number) => string }[] = [
  { value: "costUsd", label: "ต้นทุน (USD)", format: (value) => formatMoney(value) },
  { value: "credit", label: "Credit", format: formatInt },
  { value: "jobs", label: "จำนวนงาน", format: formatInt },
];

/** เกินนี้แท่งรายวันบางจนอ่านไม่ออก → แสดงรายเดือน */
const MAX_DAILY_BARS = 62;
const HEIGHT = 160;

type UsageChartProps = {
  from: string;
  to: string;
  days: IUsageGroup[];
  months: IUsageGroup[];
};

/** แท่งเดี่ยวต่อวัน/เดือน — วันที่ไม่มีงานยังมีช่องว่างของตัวเอง แกนเวลาจึงไม่หลอกตา */
const UsageChart: FC<UsageChartProps> = ({ from, to, days, months }) => {
  const { token } = theme.useToken();
  const [metric, setMetric] = useState<Metric>("costUsd");
  const [active, setActive] = useState<number | null>(null);
  const { format } = METRICS.find((item) => item.value === metric)!;

  const daily = dayjs(to).diff(from, "day") < MAX_DAILY_BARS;
  const bars = useMemo(() => {
    const unit = daily ? "day" : "month";
    const pattern = daily ? "YYYY-MM-DD" : "YYYY-MM";
    const byKey = new Map((daily ? days : months).map((group) => [group.key, group]));
    const result: { key: string; label: string; group?: IUsageGroup }[] = [];
    for (
      let cursor = dayjs(from).startOf(unit);
      !cursor.isAfter(dayjs(to));
      cursor = cursor.add(1, unit)
    ) {
      const key = cursor.format(pattern);
      result.push({
        key,
        label: cursor.format(daily ? "DD/MM" : "MM/YYYY"),
        group: byKey.get(key),
      });
    }
    return result;
  }, [daily, days, months, from, to]);

  const values = bars.map((bar) => bar.group?.[metric] ?? 0);
  const max = Math.max(...values, 0);
  const peak = values.indexOf(max);
  const shown = active ?? (max > 0 ? peak : null);
  const labelEvery = Math.max(1, Math.ceil(bars.length / 10));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Segmented
          size="small"
          aria-label="ตัวเลขในกราฟ"
          value={metric}
          onChange={(value) => setMetric(value as Metric)}
          options={METRICS.map(({ value, label }) => ({ value, label }))}
        />
        <span className="text-xs tabular-nums" style={{ color: token.colorTextSecondary }}>
          {shown === null
            ? "ไม่มีข้อมูล"
            : `${active === null ? "สูงสุด " : ""}${bars[shown].label} · ${format(values[shown])}${
                metric === "jobs" ? "" : ` · ${formatInt(bars[shown].group?.jobs ?? 0)} งาน`
              }`}
        </span>
      </div>
      <div
        className="flex items-end gap-[2px]"
        style={{ height: HEIGHT, borderBottom: `1px solid ${token.colorBorder}` }}
        onMouseLeave={() => setActive(null)}
        role="img"
        aria-label={`กราฟ${daily ? "รายวัน" : "รายเดือน"} ${
          max > 0 ? `สูงสุด ${bars[peak].label} ${format(max)}` : "ไม่มีข้อมูล"
        } ตัวเลขทุกช่วงอยู่ในตารางตามเวลา`}
      >
        {bars.map((bar, index) => (
          <div
            key={bar.key}
            className="flex h-full min-w-0 flex-1 items-end justify-center"
            style={{ background: active === index ? token.colorFillTertiary : undefined }}
            onMouseEnter={() => setActive(index)}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 28,
                height: max ? `${(values[index] / max) * 96}%` : 0,
                minHeight: values[index] > 0 ? 2 : 0,
                background: token.colorPrimary,
                borderRadius: "4px 4px 0 0",
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px]" aria-hidden>
        {bars.map((bar, index) => (
          <div
            key={bar.key}
            className="flex min-w-0 flex-1 justify-center overflow-visible whitespace-nowrap text-[11px]"
            style={{ color: token.colorTextSecondary }}
          >
            {index % labelEvery === 0 ? bar.label : ""}
          </div>
        ))}
      </div>
    </div>
  );
};

export default UsageChart;
