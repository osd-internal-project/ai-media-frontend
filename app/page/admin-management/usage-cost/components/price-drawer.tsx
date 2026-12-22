"use client";

import {
  Alert,
  Button,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  message,
  Popconfirm,
  Select,
  Table,
  theme,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FC } from "react";
import { axiosReport } from "@/app/lib/axios/axios";
import UsageCostService, { usageCostError } from "@/app/services/usage-cost.service";
import type { IProviderPrice, IProviderPriceInput, PriceUnit } from "@/app/common/usage-cost.type";

const UNIT_LABEL: Record<PriceUnit, string> = {
  TOKEN_1M: "1M token",
  IMAGE: "รูป",
  SECOND: "วินาที",
  MINUTE: "นาที",
};

const ITEM_LABEL: Record<IProviderPriceInput["item"], string> = {
  output: "ผลงาน",
  input_image: "รูปต้นแบบ",
};

const optionsOf = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/** Select ของ antd ใช้ boolean เป็น value ไม่ได้ */
type YesNo = "yes" | "no";
const YES_NO = [
  { value: "yes", label: "มี" },
  { value: "no", label: "ไม่มี" },
];
const toYesNo = (value?: boolean | null): YesNo | undefined =>
  value === null || value === undefined ? undefined : value ? "yes" : "no";
const fromYesNo = (value?: YesNo): boolean | null => (value ? value === "yes" : null);

type PriceForm = Omit<IProviderPriceInput, "effectiveFrom" | "hasInputVideo" | "hasAudio"> & {
  effectiveFrom: Dayjs;
  hasInputVideo?: YesNo;
  hasAudio?: YesNo;
};

/** เวลาที่ backend ส่งมาเป็น UTC ของเที่ยงคืนไทย */
const bangkokDay = (iso: string) =>
  new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

const conditionsOf = (price: IProviderPrice) =>
  [
    price.resolution,
    price.hasInputVideo === null || price.hasInputVideo === undefined
      ? ""
      : price.hasInputVideo
        ? "มีวิดีโอต้นแบบ"
        : "ไม่มีวิดีโอต้นแบบ",
    price.hasAudio === null || price.hasAudio === undefined
      ? ""
      : price.hasAudio
        ? "มีเสียง"
        : "ไม่มีเสียง",
    price.minPixels ? `ตั้งแต่ ${price.minPixels.toLocaleString()} พิกเซล` : "",
    price.freeQty ? `ฟรี ${price.freeQty} แรก` : "",
  ]
    .filter(Boolean)
    .join(" · ") || "ทุกงาน";

type PriceDrawerProps = {
  open: boolean;
  modelName: (id: string | undefined) => string;
  onClose: () => void;
  /** เรียกเมื่อราคาหรืออัตราแลกเปลี่ยนเปลี่ยน — รายงานต้องคำนวณใหม่ */
  onChanged: () => void;
};

const PriceDrawer: FC<PriceDrawerProps> = ({ open, modelName, onClose, onChanged }) => {
  const service = useMemo(() => UsageCostService(axiosReport), []);
  const [messageApi, contextHolder] = message.useMessage();
  const [form] = Form.useForm<PriceForm>();
  const { token } = theme.useToken();
  const [prices, setPrices] = useState<IProviderPrice[]>([]);
  const [fxThb, setFxThb] = useState<number | null>(null);
  const [savedFx, setSavedFx] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextPrices, fx] = await Promise.all([service.listPrices(), service.getFxRate()]);
      setPrices(nextPrices);
      setFxThb(fx.fxThb);
      setSavedFx(fx.fxThb);
      setError(null);
    } catch (cause) {
      setError(await usageCostError(cause));
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    setSaving(true);
    try {
      await action();
      messageApi.success(done);
      onChanged();
      await load();
      return true;
    } catch (cause) {
      messageApi.error(await usageCostError(cause));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const startAdd = (template?: IProviderPrice) => {
    form.resetFields();
    form.setFieldsValue(
      template
        ? {
            ...template,
            resolution: template.resolution ?? undefined,
            minPixels: template.minPixels ?? undefined,
            hasInputVideo: toYesNo(template.hasInputVideo),
            hasAudio: toYesNo(template.hasAudio),
            effectiveFrom: dayjs(),
            note: undefined,
          }
        : { item: "output", unit: "TOKEN_1M", freeQty: 0, effectiveFrom: dayjs() },
    );
    setIsAdding(true);
  };

  const submit = async (values: PriceForm) => {
    const saved = await run(
      () =>
        service.createPrice({
          provider: values.provider,
          modelKey: values.modelKey,
          item: values.item,
          unit: values.unit,
          rateUsd: values.rateUsd,
          resolution: values.resolution || null,
          hasInputVideo: fromYesNo(values.hasInputVideo),
          hasAudio: fromYesNo(values.hasAudio),
          minPixels: values.minPixels ?? null,
          freeQty: values.freeQty ?? 0,
          effectiveFrom: values.effectiveFrom.format("YYYY-MM-DD"),
          note: values.note || null,
        }),
      "เพิ่มราคาแล้ว",
    );
    if (saved) setIsAdding(false);
  };

  const keyword = search.trim().toLowerCase();
  const visible = prices.filter((price) =>
    `${price.modelKey} ${modelName(price.modelKey)} ${price.provider}`.toLowerCase().includes(keyword),
  );

  const columns: ColumnsType<IProviderPrice> = [
    {
      title: "โมเดล",
      key: "model",
      width: 230,
      render: (_, row) => (
        <div className="flex flex-col">
          <span>{modelName(row.modelKey)}</span>
          <Typography.Text style={{ fontSize: 12, color: token.colorTextSecondary }}>
            {row.modelKey}
          </Typography.Text>
        </div>
      ),
    },
    { title: "คิดจาก", key: "item", width: 95, render: (_, row) => ITEM_LABEL[row.item] },
    { title: "เงื่อนไข", key: "conditions", width: 210, render: (_, row) => conditionsOf(row) },
    {
      title: "ราคา (USD)",
      key: "rate",
      width: 135,
      align: "right",
      className: "tabular-nums",
      render: (_, row) => `${row.rateUsd} / ${UNIT_LABEL[row.unit]}`,
    },
    {
      title: "เริ่มใช้",
      key: "effectiveFrom",
      width: 105,
      className: "tabular-nums",
      render: (_, row) => bangkokDay(row.effectiveFrom),
    },
    { title: "ที่มา", dataIndex: "note", width: 200, render: (note?: string) => note || "–" },
    {
      title: "",
      key: "actions",
      width: 88,
      fixed: "right",
      render: (_, row) => (
        <div className="flex justify-end gap-1">
          <Button
            type="text"
            size="small"
            icon={<Copy size={14} />}
            title="ตั้งราคาใหม่จากแถวนี้"
            aria-label={`ตั้งราคาใหม่จาก ${row.modelKey}`}
            onClick={() => startAdd(row)}
          />
          {row.canDelete && (
            <Popconfirm
              title="ลบราคานี้?"
              description="ต้นทุนของงานที่ใช้ราคานี้จะคำนวณใหม่"
              okText="ลบ"
              cancelText="ยกเลิก"
              okButtonProps={{ danger: true }}
              onConfirm={() => run(() => service.deletePrice(row.id), "ลบราคาแล้ว")}
            >
              <Button
                type="text"
                size="small"
                danger
                icon={<Trash2 size={14} />}
                aria-label={`ลบราคา ${row.modelKey}`}
              />
            </Popconfirm>
          )}
        </div>
      ),
    },
  ];

  const required = [{ required: true, message: "กรอกช่องนี้" }];

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="min(1100px, 100vw)"
      title="ราคา provider และอัตราแลกเปลี่ยน"
    >
      {contextHolder}
      <div className="flex flex-col gap-4">
        {error && <Alert type="error" showIcon message="โหลดราคาไม่สำเร็จ" description={error} />}

        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs">
            อัตราแลกเปลี่ยน (บาท/USD) ใช้กับทุกช่วงเวลาในรายงาน
            <InputNumber
              min={1}
              max={1000}
              precision={4}
              value={fxThb}
              onChange={setFxThb}
              style={{ width: 160 }}
            />
          </label>
          <Button
            loading={saving}
            disabled={!fxThb || fxThb === savedFx}
            onClick={() => fxThb && run(() => service.setFxRate(fxThb), "บันทึกอัตราแลกเปลี่ยนแล้ว")}
          >
            บันทึก
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Input.Search
            allowClear
            placeholder="ค้นหาโมเดล"
            aria-label="ค้นหาโมเดล"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{ width: 260 }}
          />
          {!isAdding && (
            <Button type="primary" icon={<Plus size={16} />} onClick={() => startAdd()}>
              เพิ่มราคา
            </Button>
          )}
        </div>

        {isAdding && (
          <Form<PriceForm> form={form} layout="vertical" onFinish={submit} requiredMark={false}>
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
              <Form.Item name="provider" label="Provider" rules={required}>
                <Input maxLength={50} />
              </Form.Item>
              <Form.Item
                name="modelKey"
                label="Model ID"
                rules={required}
                tooltip="ต้องตรงกับ Model Type ในหน้า AI Models"
              >
                <Input maxLength={150} />
              </Form.Item>
              <Form.Item name="item" label="คิดจาก" rules={required}>
                <Select options={optionsOf(ITEM_LABEL)} />
              </Form.Item>
              <Form.Item name="unit" label="หน่วย" rules={required}>
                <Select options={optionsOf(UNIT_LABEL)} />
              </Form.Item>
              <Form.Item name="rateUsd" label="ราคา (USD ต่อหน่วย)" rules={required}>
                <InputNumber min={0} precision={6} style={{ width: "100%" }} />
              </Form.Item>
              <Form.Item name="effectiveFrom" label="เริ่มใช้วันที่ (เวลาไทย)" rules={required}>
                <DatePicker allowClear={false} style={{ width: "100%" }} />
              </Form.Item>
              <Form.Item name="resolution" label="ความละเอียด">
                <Input maxLength={20} placeholder="ทุกค่า" />
              </Form.Item>
              <Form.Item name="hasInputVideo" label="วิดีโอต้นแบบ">
                <Select allowClear placeholder="ทุกค่า" options={YES_NO} />
              </Form.Item>
              <Form.Item name="hasAudio" label="เสียง">
                <Select allowClear placeholder="ทุกค่า" options={YES_NO} />
              </Form.Item>
              <Form.Item name="minPixels" label="พิกเซลขั้นต่ำ" tooltip="กว้าง × สูง ของภาพ">
                <InputNumber min={1} precision={0} placeholder="ทุกขนาด" style={{ width: "100%" }} />
              </Form.Item>
              <Form.Item name="freeQty" label="จำนวนที่ฟรีต่องาน" tooltip="ใช้กับรูปต้นแบบ">
                <InputNumber min={0} max={1000} precision={0} style={{ width: "100%" }} />
              </Form.Item>
              <Form.Item name="note" label="ที่มาของราคา">
                <Input maxLength={500} />
              </Form.Item>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="primary" htmlType="submit" loading={saving}>
                บันทึกราคา
              </Button>
              <Button onClick={() => setIsAdding(false)}>ยกเลิก</Button>
              <Typography.Text style={{ fontSize: 12, color: token.colorTextSecondary }}>
                งานก่อนวันเริ่มใช้ยังคิดด้วยราคาเดิม · ถ้าโมเดลมีราคาแยกเงื่อนไข ให้ตั้งราคาใหม่จากแถวเดิมให้ครบทุกเงื่อนไข
              </Typography.Text>
            </div>
          </Form>
        )}

        <Table<IProviderPrice>
          rowKey="id"
          size="small"
          loading={loading}
          columns={columns}
          dataSource={visible}
          scroll={{ x: "max-content" }}
          pagination={{ defaultPageSize: 20, hideOnSinglePage: true }}
          locale={{ emptyText: "ไม่พบราคา" }}
        />
      </div>
    </Drawer>
  );
};

export default PriceDrawer;
