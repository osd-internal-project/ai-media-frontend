"use client";

import { Alert, Table, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useEffect, useMemo, useState, type FC } from "react";
import { axiosReport } from "@/app/lib/axios/axios";
import UsageCostService, { usageCostError } from "@/app/services/usage-cost.service";
import type {
  IUsageFilter,
  IUsageLog,
  IUsageLogPage,
  UsageLogIssue,
} from "@/app/common/usage-cost.type";
import { StatusTag, type StatusTone } from "../../components/admin-ui";
import { formatInt, formatMoney, STATUS_LABEL, typeLabel } from "../usage-format";

const STATUS_TONE: Record<string, StatusTone> = { success: "success", failed: "error" };

const TOKEN_CHECK: Record<string, [string, StatusTone]> = {
  OK: ["ตรง", "success"],
  OK_WITH_REF: ["ตรง", "success"],
  OK_MIN_TOKEN: ["ตรง (ขั้นต่ำ)", "success"],
  MISMATCH: ["ไม่ตรง", "error"],
  UNVERIFIABLE: ["ตรวจไม่ได้", "warning"],
};

const CREDIT_CHECK: Record<string, [string, StatusTone]> = {
  OK: ["ตรง", "success"],
  OVER: ["สูงกว่าสูตร", "warning"],
  UNDER: ["ต่ำกว่าสูตร", "warning"],
  NO_FORMULA: ["ไม่มีสูตร", "error"],
};

const ISSUE_COLUMNS: Record<UsageLogIssue, string[]> = {
  token: ["createdAt", "organization", "user", "model", "detail", "tokenCheck", "tokenNote", "token", "tokenDiff", "taskId"],
  credit: [
    "createdAt",
    "organization",
    "user",
    "model",
    "detail",
    "creditCheck",
    "credit",
    "expectedCredit",
    "creditDiff",
    "logMinusGallery",
    "taskId",
  ],
  unpriced: ["createdAt", "organization", "user", "type", "model", "detail", "token", "credit", "taskId"],
};

const check = (map: Record<string, [string, StatusTone]>, value: string) => {
  const item = map[value];
  return item ? <StatusTag tone={item[1]}>{item[0]}</StatusTag> : "–";
};

const optional = (value: number | null, format: (value: number) => string = formatInt) =>
  value === null ? "–" : format(value);

type UsageLogsTableProps = {
  filter: IUsageFilter;
  issue?: UsageLogIssue;
  modelName: (id: string | undefined) => string;
  /** เปลี่ยนเมื่อราคาหรืออัตราแลกเปลี่ยนถูกแก้ เพื่อโหลดใหม่ */
  version: number;
};

const UsageLogsTable: FC<UsageLogsTableProps> = ({ filter, issue, modelName, version }) => {
  const service = useMemo(() => UsageCostService(axiosReport), []);
  // หน้าใหม่เริ่มที่ 1 เมื่อตัวกรองเปลี่ยน — ผู้เรียกใส่ key ตามตัวกรอง
  const [paging, setPaging] = useState({ page: 1, pageSize: 50 });
  const [result, setResult] = useState<IUsageLogPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    service
      .logs(filter, { ...paging, issue })
      .then((next) => {
        if (cancelled) return;
        setResult(next);
        setError(null);
      })
      .catch(async (cause) => {
        const text = await usageCostError(cause);
        if (!cancelled) setError(text);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [service, filter, issue, paging, version]);

  const fxThb = result?.fxThb ?? 0;
  const right = { align: "right" as const, className: "tabular-nums" };
  const columns: ColumnsType<IUsageLog> = [
    { title: "เวลา (ไทย)", dataIndex: "createdAt", width: 160, className: "tabular-nums" },
    { title: "องค์กร", dataIndex: "organization", width: 210, ellipsis: true },
    {
      title: "ผู้ใช้",
      key: "user",
      width: 160,
      ellipsis: true,
      render: (_, row) => <span title={row.fullname}>{row.username}</span>,
    },
    { title: "ประเภท", key: "type", width: 100, render: (_, row) => typeLabel(row.type) },
    { title: "โมเดล", key: "model", width: 170, ellipsis: true, render: (_, row) => modelName(row.model) },
    {
      title: "สถานะ",
      key: "status",
      width: 105,
      render: (_, row) => (
        <StatusTag tone={STATUS_TONE[row.status] ?? "neutral"}>
          {STATUS_LABEL[row.status] ?? row.status}
        </StatusTag>
      ),
    },
    {
      title: "รายละเอียด",
      key: "detail",
      width: 230,
      render: (_, row) =>
        [
          row.resolution,
          row.dims,
          row.durationSec ? `${formatMoney(row.durationSec, row.durationSec % 1 ? 1 : 0)} วินาที` : "",
          row.images ? `${row.images} รูป` : "",
        ]
          .filter(Boolean)
          .join(" · "),
    },
    {
      title: "ต้นทุน (USD)",
      key: "costUsd",
      width: 120,
      ...right,
      render: (_, row) =>
        row.costUsd === null ? (
          <StatusTag tone="warning">ไม่มีราคา</StatusTag>
        ) : (
          <Tooltip title={row.priceNote}>{formatMoney(row.costUsd, 4)}</Tooltip>
        ),
    },
    {
      title: "ต้นทุน (บาท)",
      key: "costThb",
      width: 120,
      ...right,
      render: (_, row) => optional(row.costUsd, (value) => formatMoney(value * fxThb)),
    },
    { title: "Token", key: "token", width: 110, ...right, render: (_, row) => formatInt(row.token) },
    {
      title: "ส่วนต่าง token",
      key: "tokenDiff",
      width: 125,
      ...right,
      render: (_, row) => optional(row.tokenDiff),
    },
    {
      title: "ตรวจ token",
      key: "tokenCheck",
      width: 120,
      render: (_, row) => (
        <Tooltip title={row.tokenNote || undefined}>
          <span>{check(TOKEN_CHECK, row.tokenCheck)}</span>
        </Tooltip>
      ),
    },
    { title: "Credit", key: "credit", width: 95, ...right, render: (_, row) => formatInt(row.credit) },
    {
      title: "ตามสูตรปัจจุบัน",
      key: "expectedCredit",
      width: 130,
      ...right,
      render: (_, row) => optional(row.expectedCredit),
    },
    {
      title: "ส่วนต่าง credit",
      key: "creditDiff",
      width: 125,
      ...right,
      render: (_, row) => optional(row.creditDiff),
    },
    {
      title: "ตรวจ credit",
      key: "creditCheck",
      width: 130,
      render: (_, row) => check(CREDIT_CHECK, row.creditCheck),
    },
    {
      title: "แก้หลังงานจบ",
      key: "logMinusGallery",
      width: 120,
      ...right,
      render: (_, row) => (row.logMinusGallery ? formatInt(row.logMinusGallery) : "–"),
    },
    { title: "หมายเหตุ", dataIndex: "tokenNote", width: 330 },
    { title: "Task ID", key: "taskId", dataIndex: "taskId", width: 300, className: "tabular-nums" },
  ];
  // มุมมองตรวจ: เอาเฉพาะคอลัมน์ที่ใช้ตัดสิน ไม่ต้องเลื่อนหาผลตรวจ
  const visible = issue
    ? ISSUE_COLUMNS[issue].flatMap((key) =>
        columns.filter((column) => (column.key ?? ("dataIndex" in column && column.dataIndex)) === key),
      )
    : columns.filter((column) => !("dataIndex" in column && column.dataIndex === "tokenNote"));

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert type="error" showIcon message="โหลดรายการงานไม่สำเร็จ" description={error} />}
      <Table<IUsageLog>
        rowKey="id"
        size="small"
        loading={loading}
        columns={visible}
        dataSource={error ? [] : result?.data}
        scroll={{ x: "max-content" }}
        pagination={{
          current: paging.page,
          pageSize: paging.pageSize,
          total: error ? 0 : result?.total,
          pageSizeOptions: [20, 50, 100, 200],
          showSizeChanger: true,
          showTotal: (total) => `${formatInt(total)} งาน`,
          onChange: (page, pageSize) =>
            setPaging((current) => ({ page: pageSize === current.pageSize ? page : 1, pageSize })),
        }}
        locale={{ emptyText: issue ? "ไม่พบงานที่ต้องตรวจ" : "ไม่มีงานตามตัวกรองนี้" }}
      />
    </div>
  );
};

export default UsageLogsTable;
