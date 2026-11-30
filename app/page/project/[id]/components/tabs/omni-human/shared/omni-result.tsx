import React, { FC, useState, useRef, useEffect } from "react";
import { ModelName } from "../../../tab-layout/model-select-card";
import useResponsive from "@/app/hooks/useResponsive";
import { Card, Space, Typography, Divider, Row, Col, Button } from "antd";
import GenerationProgress, {
  mediaRowStyle,
  useTileHeight,
} from "../../../shared/generation-progress";
 
import { Message } from "../chat-generate-omnihumen";
import OmniActionBar from "./action-bar";
import ImageSmartReference from "../../image-gen/shared/image-smart-reference";
import { Trash2, User } from "lucide-react";
import VideoItem from "../../../chat-components/video-player";
import SwatchTag, { jobCode } from "../../../shared/swatch-tag";
import { AnimatePresence, motion } from "motion/react";
import { removableTile } from "@/app/lib/motion";

interface Props {
  message: Message;
  index: number;
  semantic: any;
  onDownloadVideo: any;
  onShareVideo: any;
  setMessages: any;
  messageApi: any;
}

const OmniResultItem: FC<Props> = ({
  message,
  index,
  semantic,
  onDownloadVideo,
  onShareVideo,
  setMessages,
  messageApi,
}) => {
  const { isMobile, isTablet } = useResponsive();
  const tileHeight = useTileHeight();
  const metaFontSize = isMobile ? 11 : isTablet ? 12 : 14;
  const promptFontSize = isMobile ? 13 : isTablet ? 14 : 16;

  // State for show more/less prompt
  const [showFullPrompt, setShowFullPrompt] = useState(false);
  // ปุ่ม more/ย่อ จะโชว์เมื่อ overflow เท่านั้น
  const [isOverflow, setIsOverflow] = useState(false);
  const promptRef = useRef<HTMLSpanElement>(null);

  // เมื่อข้อความล้น ให้จำสถานะ overflow ไว้จนกว่า message.prompt เปลี่ยน
  useEffect(() => {
    if (promptRef.current) {
      const el = promptRef.current;
      setIsOverflow(prev => prev || el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight);
    }
    // eslint-disable-next-line
  }, [message.prompt, isMobile, isTablet]);

  const onDeleteMessage = () => {
    setMessages((prev: Message[]) =>
      prev.filter((m) => m.id !== message.id && m.taskId !== message.taskId),
    );
  };


  return (
    <Card
      size="small"
      style={{
        marginBottom: 24,
        borderRadius: 12,
        border: "none",
        background: "none",
        boxShadow: "none",
      }}
      styles={{ body: { padding: isMobile ? 0 : isTablet ? 8 : 12 } }}
    >
      {/* HEADER */}
      {(isMobile || isTablet) ? (
        <div style={{ marginBottom: 8, width: "100%" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, width: "100%" }}>
            <div style={{ display: "flex", flexDirection: "row", gap: 6, width: "100%", flexWrap: "wrap" }}>
              <Typography.Text style={{ fontSize: metaFontSize, color: semantic.colorTextSecondary, fontWeight: 400, whiteSpace: "nowrap" }}>{message.resolution || ""}</Typography.Text>
              <Typography.Text style={{ fontSize: metaFontSize, color: semantic.colorTextSecondary, whiteSpace: "nowrap" }}>{message.ratio || ""}</Typography.Text>
              <Typography.Text style={{ fontSize: metaFontSize, fontWeight: 500, color: semantic.colorTextBase, whiteSpace: "nowrap", marginRight: 6 }}><ModelName slug={message.generateConfig?.modelName} /></Typography.Text>
              <Typography.Text style={{ fontSize: metaFontSize, color: semantic.colorTextSecondary, fontWeight: 400, whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4 }}>
                <span style={{ display: "inline-flex", alignItems: "center", verticalAlign: "middle" }}>
                  <User size={metaFontSize} style={{ marginRight: 2, verticalAlign: "middle" }} />
                  {message.users?.fullname || message.users?.username || "-"}
                </span>
                <ImageSmartReference referenceImages={message.referenceImages} />
              </Typography.Text>
            </div>
            <div style={{ display: "flex", alignItems: "center", marginTop: 2 }}>
              <Typography.Text
                ref={promptRef}
                style={{
                  color: semantic.colorTextSecondary,
                  fontSize: promptFontSize,
                  fontStyle: 'italic',
                  overflow: showFullPrompt ? "visible" : "hidden",
                  textOverflow: showFullPrompt ? "unset" : "ellipsis",
                  whiteSpace: showFullPrompt ? "normal" : "nowrap",
                  display: "block",
                  width: "100%",
                  minWidth: 0,
                  maxWidth: "100%",
                }}
              >
                {`"${message.prompt}"`}
              </Typography.Text>
              {isOverflow && (
                <Button
                  type="link"
                  size="small"
                  style={{ color: semantic.colorPrimary, fontSize: isMobile ? 12 : 13, padding: 0, marginLeft: 4 }}
                  onClick={() => setShowFullPrompt((v) => !v)}
                >
                  {showFullPrompt ? "Show less" : "...Show more"}
                </Button>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
              <Typography.Text type="secondary" style={{ fontSize: 10 }}>
                {new Date(message.createdAt).toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}{" "}
                {new Date(message.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Typography.Text>
              {/* <Button
                type="text"
                danger
                icon={<Trash2 size={14} />}
                size="small"
                style={{ padding: 0 }}
                onClick={onDeleteMessage}
              /> */}
            </div>
          </div>
        </div>
      ) : (
        <>
          <Row gutter={8} align="middle" style={{ marginBottom: 8, flexWrap: "nowrap", overflowX: "auto" }}>
            <Col flex="none" style={{ order: 99 }}>
              <SwatchTag
                type="omnihumen"
                imageUrl={message.imageUrls?.[0]?.thumbnailUrl}
                code={jobCode(message.taskId ?? message.id)}
                fontSize={metaFontSize}
                border={semantic.colorBorder}
                fill={semantic.colorBgTextActive}
                ink={semantic.colorTextSecondary}
              />
            </Col>
            <Col flex="none">
              <Typography.Text
                style={{
                  fontSize: metaFontSize,
                  color: semantic.colorTextSecondary,
                  fontWeight: 400,
                  whiteSpace: "nowrap",
                }}
              >
                {message.resolution || ""}
              </Typography.Text>
            </Col>
            <Col flex="none">
              <Typography.Text
                style={{
                  fontSize: metaFontSize,
                  color: semantic.colorTextSecondary,
                  whiteSpace: "nowrap",
                }}
              >
                {message.ratio || ""}
              </Typography.Text>
            </Col>
            <Col flex="none">
              <Typography.Text
                style={{
                  fontSize: metaFontSize,
                  fontWeight: 600,
                  color: semantic.colorTextBase,
                  whiteSpace: "nowrap",
                  marginRight: 8,
                }}
              >
                <ModelName slug={message.generateConfig?.modelName} />
              </Typography.Text>
              <Typography.Text
                style={{
                  fontSize: metaFontSize,
                  color: semantic.colorTextSecondary,
                  fontWeight: 400,
                  whiteSpace: "nowrap",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", verticalAlign: "middle" }}>
                  <User size={metaFontSize} style={{ marginRight: 2, verticalAlign: "middle" }} />
                  {message.users?.fullname || message.users?.username || "-"}
                </span>
                <ImageSmartReference referenceImages={message.referenceImages} />
              </Typography.Text>
            </Col>
            <Col flex="auto" style={{ minWidth: 0, display: 'flex', justifyContent: 'flex-end' }}>
              <Space
                size={8}
                style={{
                  alignItems: "center",
                  flexShrink: 0,
                }}
              >
                <Typography.Text
                  type="secondary"
                  style={{ fontSize: isMobile ? 11 : 12 }}
                >
                  {new Date(message.createdAt).toLocaleDateString([], {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}{" "}
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Typography.Text>
                <Button
                  type="text"
                  icon={<Trash2 size={12} />}
                  danger
                  size="small"
                  onClick={onDeleteMessage}
                />
              </Space>
            </Col>
          </Row>
          <Row>
            <Col flex="auto" style={{ minWidth: 0, display: 'flex', alignItems: 'center' }}>
              <Typography.Text
                ref={promptRef}
                style={{
                  color: semantic.colorTextSecondary,
                  fontSize: promptFontSize,
                  fontStyle: 'italic',
                  overflow: showFullPrompt ? "visible" : "hidden",
                  textOverflow: showFullPrompt ? "unset" : "ellipsis",
                  whiteSpace: showFullPrompt ? "normal" : "nowrap",
                  display: "block",
                  width: "100%",
                  minWidth: 0,
                  maxWidth: "100%",
                }}
              >
                {`"${message.prompt}"`}
              </Typography.Text>
              {isOverflow && (
                <Button
                  type="link"
                  size="small"
                  style={{ color: semantic.colorPrimary, fontSize: isMobile ? 12 : 13, padding: 0, marginLeft: 4 }}
                  onClick={() => setShowFullPrompt((v) => !v)}
                >
                  {showFullPrompt ? "Show less" : "...Show more"}
                </Button>
              )}
            </Col>
          </Row>
        </>
      )}

      <Divider style={{ margin: "14px 0" }} />

      {/* LOADING */}
      {(message.genneratedStatus === "PENDING" ||
        message.genneratedStatus === "PROCESSING") && (
        <GenerationProgress
          kind="avatar"
          status={message.genneratedStatus}
          createdAt={message.createdAt}
          tiles={{ count: 1, ratio: 16 / 9 }}
        />
      )}

      {/* ERROR */}
      {(message.genneratedStatus === "FAILED" ||
        message.genneratedStatus === "FAIL") && (
        <Card size="small">
          <Typography.Text type="danger">
            Generate failed
          </Typography.Text>
        </Card>
      )}

      {/* SUCCESS */}
      {message.genneratedStatus === "SUCCESS" &&
        message.imageUrls?.length > 0 && (
          <div style={mediaRowStyle}>
            <AnimatePresence initial={false}>
            {message.imageUrls.map((video, i) => (
                <motion.div
                  key={video.id}
                  {...removableTile}
                  style={{ position: "relative", flex: "0 0 auto", maxWidth: "100%" }}
                >
                  <VideoItem
                    videoData={video}
                    onDownloadVideo={onDownloadVideo}
                    onShareVideo={(taskId, id, status) =>
                      onShareVideo(message.taskId, id, status)
                    }
                    taskId={message.taskId}
                    height={tileHeight}
                  />

                  <OmniActionBar
                    item={video}
                    message={message}
                    onDownload={onDownloadVideo}
                    onToggleFavorite={onShareVideo}
                    messageApi={messageApi}
                    onDelete={(taskId, id) => {
                      setMessages((prev: Message[]) =>
                        prev.map((msg) =>
                          msg.taskId === taskId
                            ? {
                                ...msg,
                                imageUrls: msg.imageUrls.filter(
                                  (v) => v.id !== id,
                                ),
                              }
                            : msg,
                        ),
                      );
                    }}
                  />
                </motion.div>
            ))}
            </AnimatePresence>
          </div>
        )}
    </Card>
  );
};

export default OmniResultItem;