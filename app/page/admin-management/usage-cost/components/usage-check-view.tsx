"use client";

import { Segmented, Table, theme, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useState, type FC } from "react";
import type {
  ICreditEra,
  IUsageFilter,
  IUsageSummary,
  UsageLogIssue,
} from "@/app/common/usage-cost.type";
import { formatInt, formatMoney, typeLabel } from "../usage-format";
import UsageLogsTable from "./usage-logs-table";

type UsageCheckViewProps = {
  summary: IUsageSummary;
  filter: IUsageFilter;
  loading: boolean;
  modelName: (id: string | undefined) => string;
  version: number;
};

const UsageCheckView: FC<UsageCheckViewProps> = ({ summary, filter, loading, modelName, version }) => {
  const [issue, setIssue] = useState<UsageLogIssue>("token");
  const { totals } = summary;
  const { token } = theme.useToken();
  const right = { align: "right" as const, className: "tabular-nums" };
  const rate = (value: number | null) => (value === null ? "–" : formatMoney(value));

  const columns: ColumnsType<ICreditEra> = [
    {
      title: "โมเดล",
      key: "model",
      width: 260,
      fixed: "left",
      render: (_, row) =>
        [
          modelName(row.model),
          row.type === "video" ? "" : typeLabel(row.type),
          row.resolution,
          row.hasInputVideo ? "มีวิดีโอต้นแบบ" : "",
          row.type === "video" && row.generateAudio ? "มีเสียง" : "",
        ]
          .filter(Boolean)
          .join(" · "),
    },
    {
      title: "คิดจริง ÷ สูตรปัจจุบัน",
      key: "ratio",
      width: 170,
      ...right,
      render: (_, row) => rate(row.ratio),
      sorter: (a, b) => (a.ratio ?? 0) - (b.ratio ?? 0),
    },
    { title: "อัตราที่ถูกคิด", key: "charged", width: 125, ...right, render: (_, row) => rate(row.chargedRate) },
    { title: "อัตราตามสูตร", key: "expected", width: 125, ...right, render: (_, row) => rate(row.expectedRate) },
    { title: "หน่วย", dataIndex: "rateUnit", width: 150 },
    { title: "งาน", key: "success", width: 80, ...right, render: (_, row) => formatInt(row.success) },
    { title: "Credit", key: "credit", width: 110, ...right, render: (_, row) => formatInt(row.credit) },
    {
      title: "ส่วนต่าง credit",
      key: "diff",
      width: 130,
      ...right,
      render: (_, row) => formatInt(row.creditDiff),
      sorter: (a, b) => a.creditDiff - b.creditDiff,
    },
    { title: "ใช้ครั้งแรก", dataIndex: "firstUse", width: 145, className: "tabular-nums" },
    { title: "ใช้ล่าสุด", dataIndex: "lastUse", width: 145, className: "tabular-nums" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography.Text strong>งานที่ควรตรวจ</Typography.Text>
          <Segmented
            size="small"
            value={issue}
            onChange={(value) => setIssue(value as UsageLogIssue)}
            options={[
              {
                value: "token",
                label: `Token ไม่ตรง ${formatInt(totals.tokenMismatch)} · ตรวจไม่ได้ ${formatInt(totals.unverifiable)}`,
              },
              {
                value: "credit",
                label: `Credit สูงกว่าสูตร ${formatInt(totals.creditOver)} · ต่ำกว่า ${formatInt(totals.creditUnder)}`,
              },
              { value: "unpriced", label: `ไม่มีราคา ${formatInt(totals.unpriced)}` },
            ]}
          />
        </div>
        <UsageLogsTable
          key={`${issue}-${JSON.stringify(filter)}`}
          filter={filter}
          issue={issue}
          modelName={modelName}
          version={version}
        />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Typography.Text strong>อัตรา credit ที่ใช้จริงแต่ละช่วง</Typography.Text>
          <Typography.Text style={{ fontSize: 12, color: token.colorTextSecondary }}>
            เทียบกับสูตรปัจจุบัน ส่วนต่างของงานเก่าส่วนใหญ่มาจากการเปลี่ยนสูตร ไม่ได้แปลว่าคิดผิด
          </Typography.Text>
        </div>
        <Table<ICreditEra>
          rowKey="key"
          size="small"
          loading={loading}
          columns={columns}
          dataSource={summary.creditEras}
          scroll={{ x: "max-content" }}
          showSorterTooltip={false}
          pagination={{ defaultPageSize: 20, showSizeChanger: true, hideOnSinglePage: true }}
          locale={{ emptyText: "ไม่มีงานที่สำเร็จในช่วงนี้" }}
        />
      </section>
    </div>
  );
};

export default UsageCheckView;
