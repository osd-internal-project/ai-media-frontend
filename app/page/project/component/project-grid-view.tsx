import React, { useState } from "react";
import {
  Row,
  Col,
  Card,
  Typography,
  Tooltip,
  Dropdown,
  Button,
  Avatar,
} from "antd";
import { CalendarOutlined, MoreOutlined } from "@ant-design/icons";
import { AudioLines } from "lucide-react";
import { IProject } from "@/app/common/project.type";
import { formatNumber } from "@/app/utils/format";
import useResponsive from "@/app/hooks/useResponsive";
import { useThemeMode } from "@/app/components/ThemeProvider";
import { aiCaveColors } from "@/app/theme/themeConfig";
import { pickByName, projectInitials } from "./project-card-marks";
import RevealBar from "@/app/components/motion/RevealBar";
import CountUpText from "@/app/components/motion/CountUpText";
import { motion, type useAnimationControls } from "motion/react";
import { useHoldPress } from "@/app/hooks/useHoldPress";
import { dur, ease, spring, staggerDelay } from "@/app/lib/motion";

export type ProjectPreview = { id: string; url: string; isVideo: boolean; isAudio: boolean; poster?: string };

const PREVIEW_HEIGHT = 104;
const AVATAR_COLORS = [aiCaveColors.primary, aiCaveColors.avatarBlue, aiCaveColors.avatarPink] as const;

/** Status as a tinted pill (DESIGN.md Project card): mint for Active, red for Deleted, readable tone per mode. */
export const ProjectStatusPill: React.FC<{ deleted: boolean; semantic: any }> = ({ deleted, semantic }) => {
  const { mode } = useThemeMode();
  const mintText = mode === "dark" ? aiCaveColors.darkMintText : semantic.colorInfoText;
  const tone = deleted ? semantic.colorErrorText : mintText;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        height: 24,
        padding: "0 10px",
        borderRadius: 999,
        fontSize: 13,
        fontWeight: 600,
        whiteSpace: "nowrap",
        color: tone,
        background: `color-mix(in srgb, ${tone} ${deleted ? 12 : 14}%, ${semantic.colorBgContainer})`,
      }}
    >
      <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, background: "currentColor" }} />
      {deleted ? "Deleted" : "Active"}
    </span>
  );
};

/** A project with no work yet: its initials on the brand gradient with faint rings (grey once deleted). */
const ProjectInitialsPlate: React.FC<{ name: string; deleted: boolean; semantic: any }> = ({ name, deleted, semantic }) => {
  const { mode } = useThemeMode();
  const ink = deleted ? semantic.colorTextSecondary : aiCaveColors.neutral100;
  const plate = deleted
    ? mode === "dark"
      ? aiCaveColors.neutral700
      : aiCaveColors.lightRaised
    : `linear-gradient(135deg, ${semantic.colorPrimary} 0%, ${aiCaveColors.primaryDark} 100%)`;
  return (
    <div
      aria-hidden
      style={{ position: "relative", height: PREVIEW_HEIGHT, overflow: "hidden", background: plate, color: ink }}
    >
      <span
        style={{
          position: "absolute",
          left: 24,
          top: "50%",
          transform: "translateY(-50%)",
          fontSize: 56,
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: "-0.02em",
        }}
      >
        {projectInitials(name)}
      </span>
      <svg
        width="220"
        height="220"
        viewBox="0 0 220 220"
        style={{ position: "absolute", right: -40, top: "50%", transform: "translateY(-50%)", opacity: 0.22 }}
      >
        {[18, 46, 74, 102].map((r) => (
          <circle key={r} cx="110" cy="110" r={r} fill="none" stroke="currentColor" strokeWidth="1.5" />
        ))}
        <circle cx="110" cy="110" r="3" fill="currentColor" />
      </svg>
    </div>
  );
};

interface ProjectGridViewProps {
  projects: IProject[];
  /** Latest finished works per project id; missing = not loaded or none. */
  previews?: Record<string, ProjectPreview[]>;
  semantic: any;
  onClickProject: (projectId: string) => void;
  formatDate: (dateString: string) => string;
  showActionMenu?: boolean;
  projectActionItems?: any[];
  onClickProjectAction?: (action: string, project: IProject) => void;
  /** Stagger the cards in (first load); off after a Grid↔List switch, where the cards morph instead. */
  animateEntrance?: boolean;
}

/** The card's colour comes from the project's own work: one large tile plus two, or a quiet placeholder. */
const ProjectPreviewStrip: React.FC<{ items?: ProjectPreview[]; semantic: any; name: string; deleted: boolean }> = ({
  items,
  semantic,
  name,
  deleted,
}) => {
  const shown = (items ?? []).slice(0, 3);
  // Tiles that finished (loaded or failed); the strip reveals once every tile has, so they appear together.
  const [settled, setSettled] = useState(0);
  const settle = () => setSettled((n) => n + 1);
  // Audio tiles draw an icon, so only image/video tiles are waited on.
  const ready = !!items && settled >= shown.filter((p) => !p.isAudio).length;
  // Loaded and empty: the project's initials, so the card reads as new, not broken.
  if (items && shown.length === 0) {
    return <ProjectInitialsPlate name={name} deleted={deleted} semantic={semantic} />;
  }
  const media = (p: ProjectPreview) =>
    p.isAudio ? (
      <div style={{ ...tileMediaStyle, display: "grid", placeItems: "center", color: semantic.colorTextSecondary }}>
        <AudioLines size={24} aria-hidden />
      </div>
    ) : p.isVideo && !p.poster ? (
      // Older videos have no thumbnail; #t=0.1 makes the browser fetch and paint a frame.
      // loadedmetadata, not loadeddata: Safari never fires loadeddata under preload="metadata".
      <video
        src={`${p.url}#t=0.1`}
        muted
        playsInline
        preload="metadata"
        style={tileMediaStyle}
        onLoadedMetadata={settle}
        onError={settle}
      />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={p.poster ?? p.url}
        alt=""
        loading="lazy"
        decoding="async"
        style={tileMediaStyle}
        onLoad={settle}
        // An expired link leaves the grey tile instead of a broken-image icon.
        onError={(e) => {
          e.currentTarget.style.visibility = "hidden";
          settle();
        }}
      />
    );
  return (
    <div
      aria-hidden
      className={`project-preview-strip${ready ? " is-ready" : ""}`}
      style={{
        height: PREVIEW_HEIGHT,
        display: "grid",
        gap: 2,
        gridTemplateColumns: shown.length > 1 ? "2fr 1fr" : "1fr",
        gridTemplateRows: shown.length > 2 ? "1fr 1fr" : "1fr",
        background: semantic.colorFillSecondary,
      }}
    >
      {shown.length === 0 ? null : (
        shown.map((p, i) => (
          <div key={p.id} style={{ overflow: "hidden", gridRow: i === 0 && shown.length > 2 ? "1 / 3" : undefined }}>
            {media(p)}
          </div>
        ))
      )}
    </div>
  );
};

/**
 * Card shell (motion-spec 4.5 + §5): rises in on first load, lifts 2px on hover with a faint ring
 * that says "hold me", and on a 550ms hold shrinks to 0.96 while the ring draws, then opens the
 * card's own "…" menu. Without a menu the card is a plain link and nothing here engages.
 */
const HoldCard: React.FC<{
  index: number;
  animateEntrance: boolean;
  holdEnabled: boolean;
  ringColor: string;
  onHold: () => void;
  onPress: () => void;
  children: (hold: ReturnType<typeof useHoldPress> | null) => React.ReactNode;
}> = ({ index, animateEntrance, holdEnabled, ringColor, onHold, onPress, children }) => {
  const hold = useHoldPress({ onHold, onPress });
  const active = holdEnabled ? hold : null;
  return (
    <motion.div
      className={holdEnabled ? "project-hold" : undefined}
      initial={animateEntrance ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0, scale: active?.pressing ? 0.96 : 1 }}
      whileHover={{ y: -2, transition: { duration: dur.xs, ease: ease.out } }}
      transition={{
        default: { duration: dur.md, ease: ease.out, delay: staggerDelay(index) },
        scale: { duration: dur.sm, ease: ease.out },
      }}
      style={{ height: "100%", position: "relative", WebkitTouchCallout: "none" }}
      {...(active ? { onPointerDown: active.bind.onPointerDown, onPointerMove: active.bind.onPointerMove, onPointerUp: active.bind.onPointerUp, onPointerLeave: active.bind.onPointerLeave, onPointerCancel: active.bind.onPointerCancel } : {})}
    >
      {children(active)}
      {holdEnabled ? <HoldRing controls={hold.ring} color={ringColor} /> : null}
    </motion.div>
  );
};

/** Outline around the card: faint on hover (CSS), drawn by `controls` while held. */
const HoldRing: React.FC<{ controls: ReturnType<typeof useAnimationControls>; color: string }> = ({ controls, color }) => (
  <svg
    aria-hidden
    className="project-hold-ring"
    style={{ position: "absolute", inset: -4, width: "calc(100% + 8px)", height: "calc(100% + 8px)", pointerEvents: "none", overflow: "visible" }}
  >
    <rect className="project-hold-hint" x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="19" fill="none" stroke={color} strokeWidth={2} />
    <motion.rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="19" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" initial={{ pathLength: 0 }} animate={controls} />
  </svg>
);

const tileMediaStyle: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", display: "block" };

const ProjectGridView: React.FC<ProjectGridViewProps> = ({
  projects,
  previews = {},
  semantic,
  onClickProject,
  formatDate,
  showActionMenu = false,
  projectActionItems = [],
  onClickProjectAction,
  animateEntrance = true,
}) => {
  const { isMobile, isTablet } = useResponsive();
  const { mode } = useThemeMode();
  const mintText = mode === "dark" ? aiCaveColors.darkMintText : semantic.colorInfoText;
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  // The "…" menu is controlled so a completed hold can open it.
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  return (
    <>
      <Row
        className="project-grid-shell"
        gutter={[isMobile ? 12 : 20, isMobile ? 12 : 20]}
        style={{
          padding: isMobile ? "12px" : isTablet ? "16px" : "16px 24px 24px",
          margin: 0,
          width: "100%",
        }}
      >
        {projects.map((project, index) => {
          const creditUsed = project.usedCreditAllowance
          const creditTotal = project.limitCreditAllowance ?? 0;
          const creditLeft = Math.max(0, creditTotal - (creditUsed ?? 0));
          // Below 10% left the line turns warning and says so in words, not colour alone.
          const lowCredit = creditTotal > 0 && creditLeft / creditTotal < 0.1;
          return (
            <Col xs={24} sm={12} md={12} lg={8} xl={6} key={project.id}>
              <HoldCard
                index={index}
                animateEntrance={animateEntrance}
                holdEnabled={showActionMenu && projectActionItems.length > 0 && !!onClickProjectAction && project.status !== "deleted"}
                ringColor={semantic.colorPrimary}
                onHold={() => setMenuOpenId(project.id)}
                onPress={() => onClickProject(project.id)}
              >
              {(hold) => (
              <Card
                className="project-grid-card"
                role="link"
                tabIndex={0}
                aria-label={`Open project ${project.name}`}
                style={{
                  // `as string`: CSSProperties has no type for custom properties.
                  ["--project-focus" as string]: semantic.colorPrimary,
                  backgroundColor: semantic.colorBgContainer,
                  // Elevation is the border alone; hover only changes its colour.
                  border: `1px solid ${hoveredCardId === project.id ? semantic.colorPrimary : semantic.colorBorder}`,
                  cursor: "pointer",
                  position: "relative",
                  overflow: "hidden",
                  transition: "border-color 160ms ease",
                }}
                onMouseEnter={() => setHoveredCardId(project.id)}
                onMouseLeave={() => setHoveredCardId(null)}
                styles={{ body: { padding: 0 } }}
                onClick={() => {
                  // The click that ends a completed hold opens the menu, not the project.
                  if (hold?.consumeHeld()) return;
                  onClickProject(project.id);
                }}
                onKeyDown={
                  hold
                    ? hold.bind.onKeyDown
                    : (e) => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onClickProject(project.id);
                        }
                      }
                }
                onKeyUp={hold?.bind.onKeyUp}
              >
                {/* Shared with the list row's folder icon: Grid↔List morphs the cover into it (motion-spec 4.4). */}
                <motion.div layoutId={`project-cover-${project.id}`} transition={spring.soft}>
                  <ProjectPreviewStrip
                    // New works remount the strip so the settled count starts over.
                    key={(previews[project.id] ?? []).map((p) => p.id).join() || "none"}
                    items={previews[project.id]}
                    semantic={semantic}
                    name={project.name}
                    deleted={project.status === "deleted"}
                  />
                </motion.div>
                <div style={{ padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <motion.div
                      layoutId={`project-name-${project.id}`}
                      layout="position"
                      transition={spring.soft}
                      style={{ flex: 1, minWidth: 0 }}
                    >
                      <Tooltip title={project.name} placement="top" mouseEnterDelay={0.5}>
                        <Typography.Title
                          level={2}
                          ellipsis
                          style={{
                            margin: 0,
                            fontSize: 18,
                            fontWeight: 600,
                            lineHeight: 1.35,
                            color: semantic.colorTextBase,
                          }}
                        >
                          {project.name}
                        </Typography.Title>
                      </Tooltip>
                    </motion.div>
                    <ProjectStatusPill deleted={project.status === "deleted"} semantic={semantic} />
                    {showActionMenu && projectActionItems.length > 0 && onClickProjectAction ? (
                      <Dropdown
                        // motion-spec 4.3: opens from the button's corner (globals.css .pop-origin).
                        rootClassName="pop-origin"
                        open={menuOpenId === project.id}
                        onOpenChange={(open) => setMenuOpenId(open ? project.id : null)}
                        disabled={project.status === "deleted"}
                        menu={{
                          items: projectActionItems,
                          onClick: (e) => {
                            e.domEvent.stopPropagation();
                            onClickProjectAction(e.key, project);
                          },
                        }}
                        placement="bottomRight"
                      >
                        <Button
                          className="project-grid-action-btn"
                          type="text"
                          aria-label={`Actions for ${project.name}`}
                          icon={<MoreOutlined style={{ fontSize: 18 }} />}
                          onClick={(e) => e.stopPropagation()}
                          // Narrow and pulled to the edge so the status pill sits near the right edge, as in the reference.
                          style={{ color: semantic.colorTextSecondary, borderRadius: 8, width: 28, minWidth: 28, height: 28, marginRight: -6 }}
                        />
                      </Dropdown>
                    ) : null}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 6, fontVariantNumeric: "tabular-nums" }}>
                    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
                      {creditTotal > 0 ? (
                        <>
                          {/* Left label sits over the grey (used) part, right label over the coloured (left) part. */}
                          <span style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.1, color: semantic.colorTextBase, whiteSpace: "nowrap" }}>
                            <CountUpText value={creditUsed ?? 0} />
                            <span style={{ fontSize: 14, fontWeight: 400, color: semantic.colorTextSecondary }}>
                              {" "}/ {formatNumber(creditTotal)} used
                            </span>
                          </span>
                          <span
                            style={{
                              fontSize: 14,
                              whiteSpace: "nowrap",
                              fontWeight: 600,
                              // Untouched credit reads mint, as in the reference; low keeps the warning rule.
                              color: lowCredit
                                ? semantic.colorWarningText
                                : (creditUsed ?? 0) === 0
                                  ? mintText
                                  : semantic.colorTextBase,
                            }}
                          >
                            {lowCredit ? "Low · " : ""}
                            <CountUpText value={creditLeft} /> left
                          </span>
                        </>
                      ) : (
                        <span style={{ fontSize: 15, color: semantic.colorTextSecondary, lineHeight: "29px" }}>No credit assigned</span>
                      )}
                    </div>
                    {/* Same order as the generate-panel quota: used is grey on the left, what is left is coloured on the right (gold when low). */}
                    <RevealBar
                      className="project-credit-bar"
                      role="img"
                      aria-label={
                        creditTotal > 0
                          ? `${formatNumber(creditLeft)} of ${formatNumber(creditTotal)} credits left`
                          : "No credit assigned"
                      }
                      style={{ display: "flex", gap: 1, height: 6, borderRadius: 999, overflow: "hidden", background: semantic.colorFillSecondary }}
                    >
                      {creditTotal > 0 && (creditUsed ?? 0) > 0 ? (
                        <span
                          style={{
                            width: `${Math.max(2, Math.min(100, ((creditUsed ?? 0) / creditTotal) * 100))}%`,
                            background: semantic.colorTextSecondary,
                            opacity: 0.55,
                          }}
                        />
                      ) : null}
                      {creditTotal > 0 && creditLeft > 0 ? (
                        <span
                          className={lowCredit ? "quota-warn-pulse" : undefined}
                          style={{ flex: 1, background: lowCredit ? semantic.gold : semantic.colorInfoText, opacity: 0.85 }}
                        />
                      ) : null}
                    </RevealBar>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    {/* Real people instead of a generic person icon. */}
                    <Avatar.Group
                      size={26}
                      max={{
                        count: 3,
                        style: { background: semantic.colorFillSecondary, color: semantic.colorTextBase, fontSize: 11 },
                      }}
                    >
                      {(project.members ?? []).map((m) => {
                        const name = m.users?.fullname || m.users?.username || "Member";
                        return (
                          <Tooltip key={m.id} title={name}>
                            <Avatar
                              style={{
                                // One colour per person across cards (white initials ≥4.5:1 on each).
                                background: pickByName(name, AVATAR_COLORS),
                                color: aiCaveColors.neutral100,
                                fontSize: 11,
                                fontWeight: 600,
                              }}
                            >
                              {name.slice(0, 2).toUpperCase()}
                            </Avatar>
                          </Tooltip>
                        );
                      })}
                    </Avatar.Group>
                    <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: semantic.colorTextSecondary }}>
                      <CalendarOutlined />
                      {formatDate(project.createdAt)}
                    </span>
                  </div>
                </div>
              </Card>
              )}
              </HoldCard>
            </Col>
          );
        })}
      </Row>
      <style jsx global>{`
        .project-grid-card:focus-visible {
          outline: 2px solid var(--project-focus);
          outline-offset: 2px;
        }

        /* Actions stay reachable on touch screens and by keyboard, not only on hover. */
        .project-grid-action-btn {
          opacity: 0;
          transition: opacity 150ms ease;
        }
        .project-grid-card:hover .project-grid-action-btn,
        .project-grid-card:focus-within .project-grid-action-btn {
          opacity: 1;
        }
        @media (hover: none) {
          .project-grid-action-btn {
            opacity: 1;
            min-width: 44px;
            min-height: 44px;
          }
        }
        /* The credit bar wipes in when it scrolls into view (RevealBar, motion-spec 4.14). */
        /* Hold hint: a faint outline on hover says the card can be held for its menu. */
        .project-hold .project-hold-hint {
          stroke-opacity: 0;
          transition: stroke-opacity 150ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .project-hold:hover .project-hold-hint {
          stroke-opacity: 0.3;
        }

        /* Cover tiles wait under one shimmer, then fade in together. */
        .project-preview-strip {
          position: relative;
          overflow: hidden;
        }
        .project-preview-strip > div {
          opacity: 0;
          transition: opacity 240ms cubic-bezier(0.16, 1, 0.3, 1);
        }
        .project-preview-strip.is-ready > div {
          opacity: 1;
        }
        .project-preview-strip:not(.is-ready)::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(100deg, transparent 30%, rgba(255, 255, 255, 0.06) 50%, transparent 70%);
          animation: projectPreviewShimmer 1.4s ease-in-out infinite;
        }
        @keyframes projectPreviewShimmer {
          from {
            transform: translateX(-100%);
          }
          to {
            transform: translateX(100%);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .project-grid-card,
          .project-grid-card .project-credit-bar,
          .project-preview-strip::after {
            animation: none !important;
          }
          .project-preview-strip > div {
            transition: none;
          }
        }
      `}</style>
    </>
  );
};

export default ProjectGridView;
