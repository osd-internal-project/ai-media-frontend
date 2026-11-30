"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Button, Result, Skeleton } from "antd";
import { Download } from "lucide-react";
import { useParams } from "next/navigation";
import type { IPublicPhotoEvent } from "@/app/common/photo-event.type";
import PhotoEventService from "@/app/services/photo-event.service";
import { axiosCore } from "@/app/lib/axios/axios";
import { buildPhotoShareUrl } from "@/app/utils/photo-event";
import { toPrintDesign } from "@/app/utils/photo-event-print";
import { cardFilename, renderPrintCardPng, saveBlob } from "@/app/utils/photo-event-print-render";

interface ICard {
  blob: Blob;
  url: string;
  aspectRatio: string;
}

/** การ์ดตาม print template ของ event — ไฟล์เดียวกับที่ดาวน์โหลด */
const useCard = (photo: IPublicPhotoEvent | null) => {
  const [card, setCard] = useState<ICard | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!photo) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    const design = toPrintDesign(photo.printDesign);
    renderPrintCardPng({ ...design, photoUrl: photo.imageUrl, shareUrl: buildPhotoShareUrl(photo.id) })
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        const { widthMm, heightMm } = design.layout.paper;
        setCard({ blob, url: objectUrl, aspectRatio: `${widthMm} / ${heightMm}` });
      })
      .catch((error: unknown) => {
        console.error("Failed to render the photo card", error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photo]);

  return { card, failed };
};

/** หน้าสาธารณะจาก QR code — ไม่ต้อง login (อยู่นอก matcher ของ middleware) */
const SharePhotoPage = () => {
  const { generationId } = useParams<{ generationId: string }>();
  const photoEventService = useMemo(() => PhotoEventService(axiosCore), []);
  const [photo, setPhoto] = useState<IPublicPhotoEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const { card, failed } = useCard(photo);

  useEffect(() => {
    photoEventService
      .findPublic(generationId)
      .then((result) => setPhoto(result ?? null))
      .finally(() => setLoading(false));
  }, [generationId, photoEventService]);

  return (
    <div
      style={{
        minHeight: "100dvh",
        background:
          "radial-gradient(600px 480px at 0% -10%, rgba(111,106,222,0.3), transparent 60%), radial-gradient(640px 520px at 110% 110%, rgba(94,207,216,0.16), transparent 60%), #0C0D24",
        color: "#f2f4f5",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "24px 16px 32px",
        gap: 20,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/Logo.png" alt="AI CAVE" style={{ height: 36, width: "auto" }} />
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 24, fontWeight: 300 }}>ภาพของคุณ</div>
        <div style={{ fontSize: 14, fontWeight: 200, color: "rgba(242,244,245,0.62)", letterSpacing: "0.04em" }}>
          Your AI photo
        </div>
      </div>
      {loading ? (
        <div aria-busy="true" style={{ width: "min(360px, 100%)", marginTop: 80 }}>
          <Skeleton.Node active className="shell-card-skeleton" style={{ height: 480 }} />
        </div>
      ) : !photo ? (
        <Result
          status="404"
          title={<span style={{ color: "#f2f4f5" }}>ไม่พบรูปภาพ · Photo not found</span>}
          subTitle={<span style={{ color: "#A9ACD6" }}>ลิงก์อาจไม่ถูกต้อง · This link may be invalid.</span>}
        />
      ) : failed ? (
        <Result
          status="error"
          title={<span style={{ color: "#f2f4f5" }}>สร้างภาพไม่สำเร็จ · Cannot create your photo</span>}
          subTitle={<span style={{ color: "#A9ACD6" }}>โหลดหน้านี้ใหม่อีกครั้ง · Reload this page to try again.</span>}
          extra={
            <Button type="primary" onClick={() => window.location.reload()}>
              โหลดใหม่ · Reload
            </Button>
          }
        />
      ) : !card ? (
        <div aria-busy="true" style={{ width: "min(360px, 100%)", marginTop: 80 }}>
          <Skeleton.Node active className="shell-card-skeleton" style={{ height: 480 }} />
        </div>
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- blob URL ของการ์ดที่ render บน canvas */}
          <img
            src={card.url}
            alt="Your AI photo"
            style={{
              width: "100%",
              maxWidth: 480,
              aspectRatio: card.aspectRatio,
              display: "block",
              borderRadius: 12,
              boxShadow: "0 24px 70px rgba(0,0,0,0.55)",
            }}
          />
          <Button
            type="primary"
            size="large"
            shape="round"
            icon={<Download size={18} />}
            onClick={() => saveBlob(card.blob, cardFilename(photo.id))}
            style={{
              width: "100%",
              maxWidth: 480,
              height: 56,
              fontWeight: 500,
              fontSize: 17,
              border: "none",
              background: "linear-gradient(120deg, #7b78f2 0%, #6A61EE 45%, #5ecfd8 100%)",
              boxShadow: "0 12px 34px rgba(111,106,222,0.42)",
            }}
          >
            ดาวน์โหลดรูป · Download
          </Button>
          <div style={{ color: "#A9ACD6", fontSize: 13, textAlign: "center", maxWidth: 480, lineHeight: 1.6 }}>
            iPhone: กดค้างที่รูปแล้วเลือก “บันทึกลงรูปภาพ”
            <br />
            On iPhone, press and hold the photo, then tap “Save to Photos”.
          </div>
        </>
      )}
    </div>
  );
};

export default SharePhotoPage;
