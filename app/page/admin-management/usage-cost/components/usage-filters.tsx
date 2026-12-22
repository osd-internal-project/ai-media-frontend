"use client";

import { DatePicker, Select, Switch } from "antd";
import dayjs from "dayjs";
import type { FC } from "react";
import type { IUsageFilter, IUsageOption, IUsageOptions } from "@/app/common/usage-cost.type";
import { STATUS_LABEL, typeLabel } from "../usage-format";

const DAY = "YYYY-MM-DD";

const rangePresets = () => {
  const today = dayjs();
  const lastMonth = today.subtract(1, "month");
  return [
    { label: "7 วันล่าสุด", value: [today.subtract(6, "day"), today] },
    { label: "เดือนนี้", value: [today.startOf("month"), today] },
    { label: "เดือนที่แล้ว", value: [lastMonth.startOf("month"), lastMonth.endOf("month")] },
    { label: "3 เดือนล่าสุด", value: [today.subtract(2, "month").startOf("month"), today] },
    { label: "ปีนี้", value: [today.startOf("year"), today] },
  ] as { label: string; value: [dayjs.Dayjs, dayjs.Dayjs] }[];
};

const statusOptions = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }));

type UsageFiltersProps = {
  filter: IUsageFilter;
  options: IUsageOptions;
  modelName: (id: string | undefined) => string;
  onChange: (patch: Partial<IUsageFilter>) => void;
};

const UsageFilters: FC<UsageFiltersProps> = ({ filter, options, modelName, onChange }) => {
  const multi = (
    label: string,
    field: "organizationIds" | "userIds" | "types" | "models" | "statuses",
    items: IUsageOption[],
    width: number,
  ) => (
    <Select
      mode="multiple"
      allowClear
      showSearch
      optionFilterProp="label"
      maxTagCount="responsive"
      aria-label={label}
      placeholder={`${label}: ทั้งหมด`}
      value={filter[field]}
      onChange={(value: string[]) => onChange({ [field]: value })}
      options={items}
      style={{ width }}
    />
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DatePicker.RangePicker
        aria-label="ช่วงวันที่"
        allowClear={false}
        presets={rangePresets()}
        value={[dayjs(filter.from), dayjs(filter.to)]}
        onChange={(range) => {
          if (range?.[0] && range[1]) {
            onChange({ from: range[0].format(DAY), to: range[1].format(DAY) });
          }
        }}
        style={{ width: 250 }}
      />
      {multi("องค์กร", "organizationIds", options.organizations, 200)}
      {multi("ผู้ใช้", "userIds", options.users, 200)}
      {multi(
        "ประเภท",
        "types",
        options.types.map(({ value }) => ({ value, label: typeLabel(value) })),
        150,
      )}
      {multi(
        "โมเดล",
        "models",
        options.models.map(({ value }) => ({ value, label: modelName(value) })),
        200,
      )}
      {multi("สถานะ", "statuses", statusOptions, 150)}
      <label className="flex cursor-pointer items-center gap-2 text-xs">
        <Switch
          size="small"
          checked={filter.includeLoadTest}
          onChange={(includeLoadTest) => onChange({ includeLoadTest })}
        />
        รวม Load test
      </label>
    </div>
  );
};

export default UsageFilters;
