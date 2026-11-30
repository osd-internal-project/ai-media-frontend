"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Button, Image, Pagination, Segmented, Select, Skeleton, theme } from "antd";
import { axiosCore, axiosUser } from "@/app/lib/axios/axios";
import GalleryServices from "@/app/services/gellory.service";
import OrganizationMembersServices from "@/app/services/organization-members.service";
import { useOrganization } from "@/app/context/OrganizationContext";
import type {
  GalleryType,
  OrgGalleryItem,
  OrgGalleryPage,
} from "@/app/common/org-gallery.type";
import PageSubHeader from "@/app/components/layout/PageSubHeader";
import GalleryTile from "./components/gallery-tile";
import PublishDrawer from "./components/publish-drawer";
import "./styles/gallery.css";

const PAGE_SIZE = 24;
const ORG_WIDE_ROLES = ["OWNER", "ADMIN", "SUPER_ADMIN"];

const TYPE_OPTIONS: { label: string; value: GalleryType | "all" }[] = [
  { label: "ทั้งหมด", value: "all" },
  { label: "ภาพ", value: "image" },
  { label: "วิดีโอ", value: "video" },
  { label: "เสียง", value: "audio" },
];

type StatusTab = "all" | "PUBLISHED" | "UNPUBLISHED";

type MemberRow = { userId: string; users?: { fullname?: string } };

export default function OrgGalleryPage() {
  const { data: session } = useSession();
  const organizationId = session?.user?.organizationId ?? undefined;
  const { organizationRole } = useOrganization();
  // SUPER_ADMIN ที่เป็น MEMBER ใน org ก็ยังเห็นทั้ง org ตาม backend
  const orgWide =
    ORG_WIDE_ROLES.includes(organizationRole ?? "") || session?.user?.systemRole === "SUPER_ADMIN";
  const token = theme.useToken().token;

  const galleryService = useMemo(() => GalleryServices(axiosCore), []);
  const memberService = useMemo(() => OrganizationMembersServices(axiosUser), []);

  const [type, setType] = useState<GalleryType | "all">("all");
  const [status, setStatus] = useState<StatusTab>("all");
  const [memberId, setMemberId] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<OrgGalleryPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [members, setMembers] = useState<{ label: string; value: string }[]>([]);
  // เก็บทั้ง item ไว้ เพื่อให้ตัวนับยังถูกเมื่อเปลี่ยนหน้าหรือเปลี่ยนตัวกรอง
  const [selected, setSelected] = useState<Map<string, OrgGalleryItem>>(new Map());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [previewItem, setPreviewItem] = useState<OrgGalleryItem | null>(null);
  // สถานะของชิ้นที่เลือกไว้เก่าแล้วหลังเผยแพร่/ถอด — ล้างตอนปิด drawer
  const [selectionStale, setSelectionStale] = useState(false);

  const load = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setFailed(false);
    try {
      const data = await galleryService.findByOrg(organizationId, {
        page,
        pageSize: PAGE_SIZE,
        ...(type !== "all" && { type }),
        ...(status !== "all" && { publishStatus: status }),
        ...(memberId && { memberId }),
      });
      setResult(data);
    } catch (err) {
      console.error("load org gallery failed", err);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [organizationId, galleryService, page, type, status, memberId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!organizationId || !orgWide) return;
    memberService.findByOrganization(organizationId).then((rows: MemberRow[] | undefined) => {
      setMembers(
        (rows ?? []).map((m) => ({ value: m.userId, label: m.users?.fullname || m.userId }))
      );
    });
  }, [organizationId, orgWide, memberService]);

  const resetPage = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const toggle = useCallback((item: OrgGalleryItem) => {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.set(item.id, item);
      return next;
    });
  }, []);
  // Touch long-press on a tile: enter select mode with that tile selected (never deselects it).
  const holdSelect = useCallback((item: OrgGalleryItem) => {
    setSelectMode(true);
    setSelected((prev) => (prev.has(item.id) ? prev : new Map(prev).set(item.id, item)));
  }, []);

  const counts = result?.counts;
  const countLabel = (label: string, n?: number) => (
    <span>
      {label}
      {n !== undefined && <span className="og-count">{n}</span>}
    </span>
  );
  const statusOptions: { label: React.ReactNode; value: StatusTab }[] = [
    { label: countLabel("ทั้งหมด", counts?.all), value: "all" },
    {
      label: (
        <span>
          <span className="og-dot" aria-hidden />
          {countLabel("เผยแพร่แล้ว", counts?.published)}
        </span>
      ),
      value: "PUBLISHED",
    },
    { label: countLabel("ยังไม่เผยแพร่", counts?.unpublished), value: "UNPUBLISHED" },
  ];
  const publishable = [...selected.values()].filter((i) => i.publishBlock === null).length;
  const filtered = type !== "all" || status !== "all" || !!memberId;

  const cssVars = {
    "--og-primary": token.colorPrimary,
    "--og-panel": token.colorBgContainer,
    "--og-elevated": token.colorBgElevated,
    "--og-border": token.colorBorder,
    "--og-muted": token.colorTextSecondary,
    "--og-text": token.colorText,
    "--og-success": token.colorSuccess,
    "--og-warning": token.colorWarning,
    "--og-error": token.colorError,
  } as React.CSSProperties; // CSS custom properties ไม่อยู่ใน type ของ CSSProperties

  return (
    <div className="og-root" style={cssVars}>
      <PageSubHeader
        title="Gallery ขององค์กร"
        subtitle={
          orgWide ? "ผลงานที่สมาชิกสร้างใน AI Cave ทุก project" : "ผลงานของคุณจากทุก project ในองค์กรนี้"
        }
        count={counts?.all}
        titleColor={token.colorTextBase}
        subtitleColor={token.colorTextSecondary}
        rightSlot={
          <Button
            className="og-select-toggle"
            aria-pressed={selectMode}
            onClick={() => setSelectMode((on) => !on)}
          >
            {selectMode ? "เสร็จ" : "เลือก"}
          </Button>
        }
      />
      <div className="og-page">

      <div className="og-filters">
        <Segmented options={TYPE_OPTIONS} value={type} onChange={resetPage(setType)} />
        <Segmented<StatusTab>
          aria-label="สถานะ Community"
          options={statusOptions}
          value={status}
          onChange={resetPage(setStatus)}
        />
        {/* In the filter row, not the header, so the title keeps its width on phones. */}
        {orgWide && (
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="สมาชิกทุกคน"
            aria-label="กรองตามสมาชิก"
            options={members}
            value={memberId}
            onChange={resetPage(setMemberId)}
            style={{ minWidth: 180 }}
          />
        )}
      </div>

      {failed ? (
        <div className="og-empty">
          <p>โหลดผลงานไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง</p>
          <Button onClick={load}>ลองอีกครั้ง</Button>
        </div>
      ) : loading && !result ? (
        <div className="og-grid">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton.Node key={i} active className="og-skeleton" />
          ))}
        </div>
      ) : result && result.data.length === 0 ? (
        <div className="og-empty">
          {filtered ? (
            <p>ไม่มีผลงานที่ตรงกับตัวกรองนี้</p>
          ) : (
            <>
              <p>ผลงานที่สร้างสำเร็จใน project จะมาอยู่ที่นี่</p>
              <Link href="/page/project">
                <Button type="primary">ไปที่ Projects</Button>
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <div className={`og-grid${selectMode ? " is-selecting" : ""}`} aria-busy={loading}>
            {result?.data.map((item) => (
              <GalleryTile
                key={item.id}
                item={item}
                selected={selected.has(item.id)}
                selectMode={selectMode}
                onToggle={toggle}
                onOpen={setPreviewItem}
                onHoldSelect={holdSelect}
              />
            ))}
          </div>
          {result && result.total > PAGE_SIZE && (
            <Pagination
              className="og-pagination"
              current={page}
              pageSize={PAGE_SIZE}
              total={result.total}
              showSizeChanger={false}
              onChange={setPage}
            />
          )}
        </>
      )}

      {selected.size > 0 && (
        <div className="og-selection" role="status">
          <strong>เลือกแล้ว {selected.size} ชิ้น</strong>
          <span>เผยแพร่ได้ {publishable}</span>
          {selected.size - publishable > 0 && (
            <span className="og-muted">เผยแพร่ไม่ได้ {selected.size - publishable}</span>
          )}
          <Button type="text" onClick={() => setSelected(new Map())} className="og-clear">
            ล้างที่เลือก
          </Button>
          <Button type="primary" disabled={publishable === 0} onClick={() => setDrawerOpen(true)}>
            เผยแพร่ {publishable} ชิ้นไป Community
          </Button>
        </div>
      )}
      </div>

      {previewItem?.mediaUrl && (
        <Image
          style={{ display: "none" }}
          src={previewItem.thumbnailUrl ?? previewItem.mediaUrl}
          alt=""
          preview={{
            visible: true,
            src: previewItem.mediaUrl,
            onVisibleChange: (visible) => {
              if (!visible) setPreviewItem(null);
            },
            // Video and audio results get a player; antd's preview only renders images.
            imageRender: (original) =>
              previewItem.type === "audio" ? (
                <audio controls autoPlay src={previewItem.mediaUrl ?? undefined} />
              ) : previewItem.type && previewItem.type !== "image" ? (
                <video
                  className="og-preview-media"
                  controls
                  autoPlay
                  src={previewItem.mediaUrl ?? undefined}
                />
              ) : (
                original
              ),
            toolbarRender: (original) => (
              <div>
                {previewItem.prompt && <p className="og-preview-caption"><span>{previewItem.prompt}</span></p>}
                {original}
              </div>
            ),
          }}
        />
      )}

      {organizationId && (
        <PublishDrawer
          open={drawerOpen}
          organizationId={organizationId}
          items={[...selected.values()]}
          themeVars={cssVars}
          onChanged={() => {
            setSelectionStale(true);
            load();
          }}
          onClose={() => {
            setDrawerOpen(false);
            if (selectionStale) setSelected(new Map());
            setSelectionStale(false);
          }}
        />
      )}
    </div>
  );
}
