"use client";
import React from "react";
import { useThemeMode } from "./ThemeProvider";
import { Button } from "antd";
import { AnimatePresence, motion } from "motion/react";
import {
  SunOutlined,
  MoonOutlined,
} from '@ant-design/icons';
import { getThemeConfig } from '../theme/themeConfig';


export default function ThemeToggleButton() {
  const { mode, toggleMode } = useThemeMode();
  const semantic = getThemeConfig(mode).token;
  return (
    <Button
      type="text"
      aria-label={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      icon={
        // motion-spec 4.19: the old icon turns 90° and shrinks away, the new one turns back in (spring).
        <span style={{ position: "relative", display: "inline-grid", placeItems: "center", width: "1em", height: "1em" }}>
          <AnimatePresence initial={false}>
            <motion.span
              key={mode}
              initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              style={{ gridArea: "1 / 1", display: "inline-flex" }}
            >
              {mode === "dark" ? (
                <SunOutlined style={{ color: semantic?.colorTextBase }} />
              ) : (
                <MoonOutlined style={{ color: semantic?.colorTextBase }} />
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      }
      onClick={toggleMode}
    />
  );
}
