import React from "react";
import { ConfigProvider, Layout, Menu, Image as AntdImage, Button } from "antd";
import { MenuFoldOutlined } from "@ant-design/icons";
import { MenuSider, renderMenuItems } from "@/app/config/menu";
import { useThemeMode } from "../ThemeProvider";
import { aiCaveColors, getThemeConfig } from "@/app/theme/themeConfig";
import { markFill } from "@/app/theme/surface";
import useResponsive from "@/app/hooks/useResponsive";
import "./LayoutStyle.css";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import SlidingPill from "../motion/SlidingPill";

const { Sider } = Layout;

interface PrivateSiderProps {
  organizationId: string;
  mappedPath: string;
  currentPathSub: string;
  organizationRole: string;
  systemRole?: string;
  accessCodes?: string[];
  onClose?: () => void;
}

const PrivateSider: React.FC<PrivateSiderProps> = ({
  organizationId,
  mappedPath,
  currentPathSub,
  organizationRole,
  systemRole,
  accessCodes,
  onClose,
}) => {
  const { mode } = useThemeMode();
  const semantic = getThemeConfig(mode).token ?? {};
  const isDark = mode === "dark";
  // Bottom admin/close bars match the rail, not the card surface.
  const siderBg = isDark ? aiCaveColors.darkSider : aiCaveColors.lightSider;
  const { isMobile, isTablet } = useResponsive();
  const isSuperAdmin = systemRole === "SUPER_ADMIN";
  const showMobileCloseButton = (isMobile || isTablet) && !!onClose;
  const adminHref = "/page/admin-management";
  const adminMenuItems = [
    {
      key: "admin-management",
      style: { height: "auto", padding: 0 },
      label: (
        <Link
          href={adminHref}
          onClick={onClose}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
            lineHeight: "normal",
          }}
        >
          <div
            style={{
              fontSize: "24px",
              marginBottom: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            className="menu-icon-container"
          >
            <ShieldCheck />
          </div>
          <div className="text-center menu-text-label text-[12px]">Admin</div>
        </Link>
      ),
    },
  ];

  return (
    // Indigo owns the nav: the selected page is a solid brand block; the rest stay quiet ink.
    <ConfigProvider
      theme={{
        components: {
          Menu: {
            itemColor: semantic.colorTextSecondary,
            itemHoverColor: semantic.colorTextBase,
            // The icon tile carries hover/selected (LayoutStyle.css); rows stay unfilled.
            itemSelectedBg: "transparent",
            itemHoverBg: "transparent",
            itemActiveBg: "transparent",
            itemSelectedColor: semantic.colorTextBase,
          },
        },
      }}
    >
    <Sider
      className="private-sider-shell"
      width={92}
      trigger={null}
      collapsible
      collapsed={false}
      style={{
        borderRight: `1px solid ${isDark ? aiCaveColors.darkSiderLine : semantic.colorBorder}`,
        ["--sider-tile-fill" as string]: markFill(mode),
        ["--sider-tile-hover" as string]: isDark ? aiCaveColors.neutral700 : aiCaveColors.lightRaised,
        ["--sider-ink" as string]: semantic.colorTextBase,
        ["--sider-ink-2" as string]: semantic.colorTextSecondary,
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        padding: "0 6px",
        position: "relative",
        transition: "background 0.2s cubic-bezier(0.4,0,0.2,1)",
        ["--sider-accent" as string]: semantic.colorPrimary,
      }}
    >
      {/* Logo */}
      <div
        className="private-sider-logo"
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          // Same 64px as the header, so the mark lines up with the organization switcher.
          height: 64,
          flexShrink: 0,
        }}
      >
        {/* 302px source: the old 33px logo-1.png blurred when drawn at 42px on 2x screens. */}
        <AntdImage
          src="/images/logo-mark.png"
          alt="AI Cave"
          preview={false}
          width={30}
          className="private-sider-logo-mark"
          style={{ background: "transparent" }}
        />
      </div>

      {/* Menu */}
      {organizationId && (
        <div
          className="private-sider-menu-scroll sider-pill-host"
          data-tour="sider-menu"
          style={{
            position: "relative",
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
            paddingBottom:
              isMobile || isTablet
                ? isSuperAdmin && showMobileCloseButton
                  ? 132
                  : isSuperAdmin || showMobileCloseButton
                    ? 72
                    : 0
                : 0,
          }}
        >
          <Menu
            selectedKeys={[mappedPath, `${mappedPath}/${currentPathSub}`]}
            defaultSelectedKeys={[
              mappedPath,
              `${mappedPath}/${currentPathSub}`,
            ]}
            items={renderMenuItems(MenuSider, organizationRole, systemRole, accessCodes)}
            className="osd-menu-padding"
          />
          {/* The selected tile's fill slides between items instead of jumping (spec 4.2). */}
          <SlidingPill
            selector=".ant-menu-item-selected .menu-icon-container"
            activeKey={`${mappedPath}/${currentPathSub}`}
            className="sider-pill"
          />
        </div>
      )}

      {isSuperAdmin ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            width: "100%",
            padding: showMobileCloseButton ? "12px 0 16px" : "8px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            background: siderBg,
            borderTop: `1px solid ${semantic.colorBorder}`,
          }}
        >
          <Menu
            selectedKeys={[mappedPath, `${mappedPath}/${currentPathSub}`]}
            items={adminMenuItems}
            className="osd-menu-padding"
            style={{ width: "100%" }}
          />

          {showMobileCloseButton ? (
            <Button
              className="private-sider-close-btn"
              type="text"
              onClick={onClose}
              icon={
                <MenuFoldOutlined style={{ color: semantic.colorTextBase }} />
              }
              style={{
                width: 36,
                height: 36,
                padding: 0,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                border: `1px solid ${semantic.colorBorder}`,
                borderRadius: 8,
              }}
            />
          ) : null}
        </div>
      ) : null}

      {!isSuperAdmin && showMobileCloseButton ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            width: "100%",
            padding: "8px",
            display: "flex",
            justifyContent: "center",
            background: siderBg,
          }}
        >
          <Button
            className="private-sider-close-btn"
            type="text"
            onClick={onClose}
            icon={<MenuFoldOutlined style={{ color: semantic.colorTextBase }} />}
            style={{
              width: 36,
              height: 36,
              padding: 0,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              border: `1px solid ${semantic.colorBorder}`,
              borderRadius: 8,
            }}
          />
        </div>
      ) : null}
    </Sider>
    </ConfigProvider>
  );
};

export default PrivateSider;
