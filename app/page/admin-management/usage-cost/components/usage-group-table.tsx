"use client";

import { Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { FC, ReactNode } from "react";
import useResponsive from "@/app/hooks/useResponsive";
import type { IUsageGroup, IUsageTotals } from "@/app/common/usage-cost.type";
import { formatInt, formatMoney } from "../usage-format";

export type UsageTreeRow = IUsageGroup & { children?: IUsageGroup[] };

type NumberColumn = {
  title: string;
  value: (row: IUsageTotals) => number | null;
  format?: (value: number) => string;
  width?: number;
  isCost?: boolean;
};

const NUMBER_COLUMNS: NumberColumn[] = [
  { title: "ต้นทุน (USD)", value: (row) => row.costUsd, format: (value) => formatMoney(value), width: 120, isCost: true },
  { title: "ต้นทุน (บาท)", value: (row) => row.costThb, format: (value) => formatMoney(value), width: 125, isCost: true },
  { title: "Credit", value: (row) => row.credit, width: 110 },
  {
    title: "USD / 1,000 credit",
    isCost: true,
    value: (row) => row.usdPer1000Credit,
    format: (value) => formatMoney(value),
    width: 145,
  },
  { title: "งาน", value: (row) => row.jobs, width: 85 },
  { title: "สำเร็จ", value: (row) => row.success, width: 90 },
  { title: "ล้มเหลว", value: (row) => row.failed, width: 95 },
  { title: "ล้มเหลว %", value: (row) => row.failRatePct, format: (value) => formatMoney(value), width: 110 },
  { title: "ผู้ใช้", value: (row) => row.activeUsers, width: 80 },
  { title: "รูป", value: (row) => row.images, width: 80 },
  { title: "วิดีโอ", value: (row) => row.videos, width: 85 },
  { title: "วิดีโอ (วินาที)", value: (row) => row.videoSec, width: 125 },
  { title: "เสียง", value: (row) => row.audios, width: 80 },
  { title: "Token", value: (row) => row.token, width: 125 },
  { title: "ไม่มีราคา", value: (row) => row.unpriced, width: 100 },
];

const show = (column: NumberColumn, row: IUsageTotals) => {
  // ทุกงานไม่มีราคา = ไม่รู้ต้นทุน ไม่ใช่ 0
  if (column.isCost && row.unpriced > 0 && row.unpriced === row.success) return "–";
  const value = column.value(row);
  return value === null ? "–" : (column.format ?? formatInt)(value);
};

type UsageGroupTableProps = {
  nameTitle: string;
  renderName: (row: IUsageGroup) => ReactNode;
  sortName: (row: IUsageGroup) => string;
  rows: UsageTreeRow[];
  totals: IUsageTotals;
  loading: boolean;
};

/** ตารางสรุปทุกมุมมองใช้คอลัมน์ชุดเดียวกัน แถวรวมมาจาก backend ไม่ได้บวกเองจากหน้าที่เห็น */
const UsageGroupTable: FC<UsageGroupTableProps> = ({
  nameTitle,
  renderName,
  sortName,
  rows,
  totals,
  loading,
}) => {
  const { isMobile } = useResponsive();
  const columns: ColumnsType<UsageTreeRow> = [
    {
      title: nameTitle,
      key: "name",
      // จอแคบ: คอลัมน์ที่ตรึงไว้จะบังตัวเลขทั้งหมด
      fixed: isMobile ? undefined : "left",
      width: isMobile ? 220 : 300,
      render: (_, row) => renderName(row),
      sorter: (a, b) => sortName(a).localeCompare(sortName(b), "th"),
    },
    ...NUMBER_COLUMNS.map((column) => ({
      title: column.title,
      key: column.title,
      align: "right" as const,
      width: column.width,
      className: "tabular-nums",
      render: (_: unknown, row: UsageTreeRow) => show(column, row),
      sorter: (a: UsageTreeRow, b: UsageTreeRow) =>
        (column.value(a) ?? -1) - (column.value(b) ?? -1),
    })),
  ];

  return (
    <Table<UsageTreeRow>
      rowKey="key"
      size="small"
      loading={loading}
      columns={columns}
      dataSource={rows}
      scroll={{ x: "max-content" }}
      showSorterTooltip={false}
      pagination={{
        defaultPageSize: 20,
        showSizeChanger: true,
        hideOnSinglePage: true,
        showTotal: (total) => `${formatInt(total)} แถว`,
      }}
      locale={{ emptyText: "ไม่มีงานตามตัวกรองนี้" }}
      summary={() =>
        rows.length > 0 && (
          <Table.Summary.Row style={{ fontWeight: 600 }}>
            <Table.Summary.Cell index={0}>รวมทั้งหมด</Table.Summary.Cell>
            {NUMBER_COLUMNS.map((column, index) => (
              <Table.Summary.Cell key={column.title} index={index + 1} align="right">
                <span className="tabular-nums">{show(column, totals)}</span>
              </Table.Summary.Cell>
            ))}
          </Table.Summary.Row>
        )
      }
    />
  );
};

export default UsageGroupTable;
