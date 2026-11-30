import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  type FC,
  type ReactElement,
} from "react";
import { ModelName } from "../../tab-layout/model-select-card";
import {
  Button,
  Empty,
  Flex,
  Pagination,
  Table,
  Tag,
  Tooltip,
  Typography,
  notification,
} from "antd";
import dynamic from "next/dynamic";
import { AudioLines, Eye } from "lucide-react";
import AudioPlayer from "../../shared/audio-player";

import type { ColumnsType } from "antd/es/table";
import {
  Loader2,
  Star,
  Download,
  Trash2,
  Share2,
  Copy,
  Paintbrush,
  Megaphone,
  Info,
} from "lucide-react";
import LogDetailDrawer from "@/app/page/dashboard/components/logs/log-detail-drawer";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { axiosCore } from "@/app/lib/axios/axios";
import GalleryServices from "@/app/services/gellory.service";
import { useThemeMode } from "@/app/components/ThemeProvider";
import { typeColor } from "@/app/theme/typeColors";
import { getThemeConfig } from "@/app/theme/themeConfig";
import {
  StarFilled,
  StarOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { ConfigProvider, Modal, theme } from "antd";
import PreviewImage from "../../chat-components/preview-image";
import ImageEditor from "../../chat-components/image-editor";
import { SmartImage } from "../../shared/smart-media";
import ShareModal from "./share-modal";
import { FEATURES } from "@/app/config/features";
import type { SocialShareItem } from "./useSocialShare";
import { AnimatedRows, animatedTableComponents } from "@/app/components/motion/AnimatedTable";
import { CopiedIcon, DownloadIcon, FavoriteBurst, useCopied, useDownloadFeedback } from "@/app/components/motion/Feedback";

export interface props {
  shouldRefetch?: boolean;
  activeKey: string;
  /**
   * เปิดแท็บ Public Social พร้อม preselect รายการนี้
   * undefined = org ไม่มีสิทธิ์ใช้ฟีเจอร์ ปุ่มจะไม่แสดง
   */
  onShareToSocial?: (galleryId: string) => void;
}

/** Copy-prompt button that confirms in place with a ✓ for 1.5s (motion-spec 4.17). */
const PromptCopyButton: FC<{ value: string; onCopied: () => void; onFailed: () => void }> = ({ value, onCopied, onFailed }) => {
  const { token } = theme.useToken();
  const { copied, flash } = useCopied();
  return (
    <Button
      icon={<CopiedIcon copied={copied} idle={<Copy size={16} />} color={token.colorSuccessText} />}
      type="text"
      shape={copied ? "default" : "circle"}
      size="small"
      aria-label="Copy prompt"
      style={{ marginLeft: 8 }}
      onClick={() => {
        navigator.clipboard
          .writeText(value)
          .then(() => {
            flash();
            onCopied();
          })
          .catch(onFailed);
      }}
    />
  );
};

/** Download button whose icon acknowledges the press (ring, then ✓); see useDownloadFeedback. */
const DownloadButton: FC<{ onDownload: () => void }> = ({ onDownload }) => {
  const { token } = theme.useToken();
  const { stage, start } = useDownloadFeedback();
  return (
    <Button
      icon={<DownloadIcon stage={stage} idle={<Download size={16} />} color={token.colorSuccessText} />}
      type="text"
      shape="circle"
      aria-label="Download"
      onClick={(e) => {
        e.stopPropagation();
        start();
        onDownload();
      }}
    />
  );
};

const PromptActivity: FC<props> = ({
  shouldRefetch,
  activeKey,
  onShareToSocial,
}): ReactElement => {
  const params = useParams();
  const { data: session } = useSession();
  const { mode } = useThemeMode();
  const semantic = useMemo(() => getThemeConfig(mode).token ?? {}, [mode]);
  const organizationId = session?.user?.organizationId || "";
  const galleryservices = useMemo(() => GalleryServices(axiosCore), []);

  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;
  const [getData, setData] = useState<{ data: any[]; total: number }>({
    data: [],
    total: 0,
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [loadingButton, setLoadingButton] = useState<string | null>(null);
  const [api, contextHolders] = notification.useNotification();
  const [previewItem, setPreviewItem] = useState<any>(null);
  const [detailLogId, setDetailLogId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [imageEditorUrl, setImageEditorUrl] = useState<string | null>(null);
  const [shareItem, setShareItem] = useState<SocialShareItem | null>(null);
  useEffect(() => {
    if (activeKey === "activity" && loading) {
      fectData();
    }
  }, [loading, page]);

  useEffect(() => {
    if (activeKey === "activity" && shouldRefetch) {
      fectData();
    }
  }, [shouldRefetch]);

  const fectData = async () => {
    if (!session) return;

    const id = params.id as string;
    const res = await galleryservices.findById(
      id,
      organizationId,
      page,
      pageSize,
      undefined,
      { hideFailed: true },
    );

    setTotal(res.total);
    setData({ data: res.data, total: res.total });
    setLoading(false);
  };

  const onSubmitToLibrary = async (item: any) => {
    try {
      setLoadingButton(item.id);
      await galleryservices.updateStatus(item.id, true);

      setData((prev) => {
        const updated = prev.data.map((entry) =>
          entry.id === item.id ? { ...entry, status: true } : entry,
        );
        return { ...prev, data: updated };
      });

      api.success({
        message: "Success",
        description: "Successfully added to library",
      });
    } catch (error) {
      console.error("Failed to update status:", error);
      api.error({
        message: "Error",
        description: "Failed to add to library",
      });
    } finally {
      setLoadingButton(null);
    }
  };

  // ImageEditor loads a remote (presigned) URL directly with crossOrigin, so we
  // pass the record's presigned URL instead of proxying the bytes through the API.
  const openImageEditor = (imageUrl: string) => {
    setImageEditorUrl(imageUrl);
  };

  const columns: ColumnsType<any> = [
    {
      title: "Preview",
      dataIndex: "imageUrl",
      key: "preview",
      width: 80,
      render: (_, record) => {
        const isVideo =
          record.typeGenerate === "video" ||
          record.typeGenerate === "dreamactor" ||
          record.typeGenerate === "omnihumen" ||
          record.typeGenerate === "omnihuman";
        return (
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 8,
              overflow: "hidden",
              border: `1px solid ${semantic.colorBorder}`,
              position: "relative",
              cursor: "pointer",
              display: "flex",
            }}
            onMouseEnter={() => setHoveredId(record.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => setPreviewItem(record)}
          >
            {/* Thumbnail or video preview */}
            {record.typeGenerate === "audio" ? (
              <AudioLines
                size={28}
                aria-label="Audio"
                style={{ margin: "auto", color: semantic.colorTextSecondary }}
              />
            ) : isVideo ? (
              record.imageUrl ? (
                <>
                  <video
                    src={record.imageUrl || undefined}
                    poster={record.thumbnailUrl || undefined}
                    muted
                    style={{
                      maxWidth: "100%",
                      maxHeight: "100%",
                      width: "auto",
                      height: "auto",
                      objectFit: "contain",
                      opacity: hoveredId === record.id ? 1 : 0.7,
                      transition: "opacity 0.2s",
                      display: "block",
                      margin: "auto",
                      background: "transparent",
                    }}
                    playsInline
                    loop
                    preload="metadata"
                    onMouseOver={async (e) => {
                      if (hoveredId === record.id) {
                        try {
                          if (e.currentTarget.paused) {
                            await e.currentTarget.play();
                          }
                        } catch (err) {
                          // Ignore AbortError or any play interruption
                        }
                      }
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.pause();
                      e.currentTarget.currentTime = 0;
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: 4,
                      right: 4,
                      background: "rgba(0,0,0,0.5)",
                      borderRadius: 4,
                      padding: 2,
                      zIndex: 2,
                    }}
                  >
                    <Eye size={16} color="#fff" />
                  </div>
                </>
              ) : null
            ) : record.imageUrl ? (
              <>
                <SmartImage
                  src={record.imageUrl || undefined}
                  alt={record.prompt || "preview"}
                  loading="lazy"
                  decoding="async"
                  // Hover dimming sits on the wrapper: SmartImage owns the img opacity for its fade-in.
                  wrapperStyle={{
                    opacity: hoveredId === record.id ? 1 : 0.85,
                    transition: "opacity 0.2s",
                  }}
                  style={{ objectFit: "contain", background: "transparent" }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: 4,
                    right: 4,
                    background: "rgba(0,0,0,0.5)",
                    borderRadius: 4,
                    padding: 2,
                    zIndex: 2,
                  }}
                >
                  <Eye size={16} color="#fff" />
                </div>
              </>
            ) : null}
            {/* Overlay on hover */}
            {hoveredId === record.id && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "rgba(0,0,0,0.15)",
                  zIndex: 1,
                  borderRadius: 8,
                  transition: "background 0.2s",
                }}
              />
            )}
          </div>
        );
      },
    },
    {
      title: "Prompt",
      dataIndex: "prompt",
      key: "prompt",
      ellipsis: true,
      render: (value, record) => (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            position: "relative",
          }}
          onMouseEnter={() => setHoveredId(record.id)}
          onMouseLeave={() => setHoveredId(null)}
        >
          {/* One row carries what used to be four columns: prompt, then type · model · creator. */}
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0, gap: 2 }}>
          <Typography.Text
            style={{
              maxWidth: "100%",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              display: "inline-block",
            }}
          >
            {value || "-"}
          </Typography.Text>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: semantic.colorTextSecondary, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, flexShrink: 0, background: typeColor(record.typeGenerate, mode).mark }} />
            <span style={{ color: typeColor(record.typeGenerate, mode).text, textTransform: "capitalize" }}>{record.typeGenerate || "image"}</span>
            <span>·</span>
            <span>{record?.generateConfig?.modelName ? <ModelName slug={record.generateConfig.modelName} /> : "Unknown model"}</span>
            <span>·</span>
            <span>{record?.users?.fullname || "-"}</span>
          </span>
          </div>
          {hoveredId === record.id && !!value && (
            <PromptCopyButton
              value={value}
              onCopied={() => api.success({ message: "Prompt copied" })}
              onFailed={() => api.error({ message: "Copy failed" })}
            />
          )}
        </div>
      ),
    },
    {
      title: "Date",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 140,
      render: (value) => (value ? new Date(value).toLocaleDateString() : "-"),
    },
    {
      title: "Actions",
      key: "actions",
      align: "center",
      width: 212,
      render: (_, record) => {
        const isLiked = Boolean(record?.status);
        const isVideo =
          record.typeGenerate === "video" ||
          record.typeGenerate === "dreamactor" ||
          record.typeGenerate === "omnihumen";
        return (
          <div
            style={{
              display: "flex",
              gap: 2,
              justifyContent: "center",
              width: "100%",
            }}
          >
            {/* Edit (image only) */}
            {/* {!isVideo && (
              <Button
                icon={<Paintbrush size={16} style={{color:' #ffff'}}  
                // className=" text-yellow-500 drop-shadow-[0_0_5px_#f59e0b] animate-pulse"
                />
              }
                onClick={() => openImageEditor(record.imageUrl)}
                type="text"
                shape="circle"
                className="activity-star-button"
                disabled={!record.imageUrl}
              />
            )} */}
            <Tooltip title="Details">
              <Button
                icon={<Info size={16} style={{ color: "#d9d9d9" }} />}
                aria-label="Details"
                type="text"
                shape="circle"
                className="activity-star-button"
                // Logs are keyed by task; rows without one fall back to the gallery id.
                onClick={() => setDetailLogId(record.taskId || record.id)}
              />
            </Tooltip>
            {/* Like/Unlike */}
            <Button
              icon={
                <FavoriteBurst on={!!isLiked}>
                {loadingButton === record.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isLiked ? (
                  <StarFilled size={16} style={{ color: "#f59e0b" }} />
                ) : (
                  <StarOutlined style={{ color: "#d9d9d9" }} size={16} />
                )}
                </FavoriteBurst>
              }
              onClick={() => {
                if (loadingButton === record.id) return;
                if (isLiked) {
                  setLoadingButton(record.id);
                  galleryservices
                    .updateStatus(record.id, false)
                    .then(() => {
                      setData((prev) => {
                        const updated = prev.data.map((entry) =>
                          entry.id === record.id
                            ? { ...entry, status: false }
                            : entry,
                        );
                        return { ...prev, data: updated };
                      });
                      api.success({ message: "Removed from library" });
                    })
                    .catch(() => {
                      api.error({ message: "Failed to remove from library" });
                    })
                    .finally(() => setLoadingButton(null));
                } else {
                  onSubmitToLibrary(record);
                }
              }}
              loading={loadingButton === record.id}
              type="text"
              shape="circle"
              className="activity-star-button"
            />
            {/* Download */}
            <DownloadButton
              onDownload={() => {
                const key = `download_${record.id}`;
                let hide: () => void = () => {};
                try {
                  const maybeHide = api.info({
                    message: "Downloading...",
                  });
                  if (typeof maybeHide === "function") {
                    hide = maybeHide;
                  }
                  let ext = "";
                  if (record.typeGenerate === "image") {
                    ext = ".jpg";
                  } else if (
                    record.typeGenerate === "video" ||
                    record.typeGenerate === "dreamactor" ||
                    record.typeGenerate === "omnihumen" ||
                    record.typeGenerate === "omnihuman"
                  ) {
                    ext = ".mp4";
                  } else if (record.typeGenerate === "audio") {
                    ext =
                      record.generateConfig?.format === "wav"
                        ? ".wav"
                        : record.generateConfig?.format === "ogg_opus"
                        ? ".ogg"
                        : ".mp3";
                  }
                  const fileName = (record.typeGenerate === "audio" ? "audio" : "image") + ext;
                  galleryservices.downloadFile(record.id, organizationId, fileName);
                  hide && hide();
                  api.success({ message: "Downloaded successfully" });
                } catch (err) {
                  hide && hide();
                  api.error({ message: "Download failed" });
                }
              }}
            />
            {/* Delete: red glyph so it never reads like download */}
            <Button
              icon={<Trash2 size={16} style={{ color: semantic.colorError }} />}
              aria-label="Delete"
              type="text"
              shape="circle"
              onClick={(e) => {
                e.stopPropagation();
                Modal.confirm({
                  title: "Delete this item?",
                  icon: <ExclamationCircleOutlined />,
                  content:
                    "Are you sure you want to delete this item? This action cannot be undone.",
                  okText: "Delete",
                  okType: "danger",
                  cancelText: "Cancel",
                  onOk: async () => {
                    try {
                      await galleryservices.deleteById(record.id);
                      setData((prev) => {
                        const updated = prev.data.filter(
                          (entry) => entry.id !== record.id,
                        );
                        return { ...prev, data: updated };
                      });
                      api.success({ message: "Deleted" });
                    } catch (err) {
                      api.error({ message: "Delete failed" });
                    }
                  },
                });
              }}
            />
            {/* Share */}
            {FEATURES.social && (
              <Button
                icon={<Share2 size={16} />}
                type="text"
                shape="circle"
                onClick={(e) => {
                  e.stopPropagation();
                  setShareItem({
                    imageUrl: record.imageUrl,
                    typeGenerate: record.typeGenerate,
                    prompt: record.prompt,
                    url: record.imageUrl, // <-- แนบ link ปัจจุบัน
                  });
                }}
              />
            )}
            {/* Publish to social — สร้าง task รออนุมัติในแท็บ Public Social
                (ต่างจากปุ่ม Share ด้านบนที่เป็นการแชร์เองแบบเร็ว ๆ) */}
            {onShareToSocial && (
              <Tooltip title="Publish to social">
                <Button
                  icon={<Megaphone size={16} />}
                  type="text"
                  shape="circle"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShareToSocial(record.id);
                  }}
                />
              </Tooltip>
            )}
          </div>
        );
      },
    },
  ];
  const isEmpty = !loading && getData.data.length === 0;

  return (
    <div className="h-full min-h-0 overflow-auto p-4">
      {contextHolders}
      {loading ? (
        <Flex align="center" justify="center" style={{ height: "100%" }}>
          <Loader2 className="w-6 h-6 animate-spin" />
        </Flex>
      ) : (
        <Flex vertical gap={16}>
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              All Activity
            </Typography.Title>
            <Typography.Text type="secondary">
              All generation history in this project
            </Typography.Text>
          </div>

          <div
            data-tour="activity-table"
            style={{
              border: `1px solid ${semantic.colorBorder}`,
              borderRadius: 12,
              overflow: "hidden",
              background: semantic.colorBgContainer,
            }}
          >
            {/* Minimal table: no header dividers, header on the table surface, 64px rows. */}
            <ConfigProvider theme={{ components: { Table: { headerSplitColor: "transparent", headerBg: "transparent", cellPaddingBlockMD: 4 } } }}>
            <AnimatedRows rows={getData.data} rowKey={(row) => row.id}>
            <Table
              rowKey="id"
              columns={columns}
              dataSource={getData.data}
              components={animatedTableComponents}
              pagination={false}
              size="middle"
              scroll={{ x: 640 }}
              locale={{
                emptyText: (
                  <Empty
                    description="No activity yet"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  />
                ),
              }}
            />
            </AnimatedRows>
            </ConfigProvider>
          </div>

          {!isEmpty && (
            <Flex justify="center">
              <Pagination
                current={page}
                total={total}
                pageSize={pageSize}
                onChange={(nextPage) => {
                  setPage(nextPage);
                  setLoading(true);
                }}
                showSizeChanger={false}
              />
            </Flex>
          )}
        </Flex>
      )}
      {/* PREVIEW MODAL */}
      {previewItem &&
        (previewItem.typeGenerate === "image" ? (
          <PreviewImage
            closePreview={() => setPreviewItem(null)}
            previewImage={previewItem.imageUrl}
          />
        ) : (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setPreviewItem(null)}
          >
            <button
              className="absolute top-5 right-5 text-white/70 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
              onClick={() => setPreviewItem(null)}
            >
              <svg
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            {previewItem.typeGenerate === "audio" ? (
              <div
                style={{
                  width: "min(480px, 90vw)",
                  padding: 16,
                  borderRadius: 12,
                  background: semantic.colorBgElevated,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <AudioPlayer
                  autoPlay
                  src={previewItem.imageUrl}
                  seed={String(previewItem.id ?? previewItem.imageUrl)}
                  ariaLabel={`Audio: ${previewItem.prompt ?? ""}`}
                />
              </div>
            ) : (
              <video
                src={previewItem.imageUrl}
                controls
                autoPlay
                className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-50 duration-300"
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>
        ))}
      <LogDetailDrawer
        organizationId={organizationId || undefined}
        logId={detailLogId}
        onClose={() => setDetailLogId(null)}
      />
      {/* Share Modal */}
      <ShareModal
        open={!!shareItem}
        item={shareItem}
        onClose={() => setShareItem(null)}
      />
      {/* ImageEditorModal */}
      {imageEditorUrl && (
        <Modal
          open={imageEditorUrl ? true : false}
          onCancel={() => setImageEditorUrl(null)}
          // closeIcon={false}
          footer={null}
          width={1200}
          className="z-[1000000]"
          title="Image Editor"
        >
          <ImageEditor imageUrl={imageEditorUrl} />
        </Modal>
      )}
    </div>
  );
};

export default PromptActivity;
