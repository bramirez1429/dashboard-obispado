"use client";

import type { ReactNode } from "react";
import { ConfigProvider, type ThemeConfig } from "antd";
import esES from "antd/locale/es_ES";
import { Manrope } from "next/font/google";
import styles from "./PanelUI.module.css";

const manrope = Manrope({ subsets: ["latin"], display: "swap" });

const theme: ThemeConfig = {
  token: {
    fontFamily: manrope.style.fontFamily,
    colorPrimary: "#365bd8",
    colorLink: "#3053c7",
    colorText: "#1b2946",
    colorTextHeading: "#172644",
    colorTextSecondary: "#586882",
    colorTextPlaceholder: "#75839b",
    colorBorder: "#ced7e6",
    colorBorderSecondary: "#e3e9f2",
    colorBgLayout: "#f5f7fb",
    colorFillAlter: "#f5f7fc",
    colorError: "#b73141",
    borderRadius: 10,
    borderRadiusLG: 18,
    controlHeight: 42,
    controlHeightLG: 46,
    controlHeightSM: 32,
    fontSize: 15,
    fontWeightStrong: 700,
  },
  components: {
    Button: { fontWeight: 700, primaryShadow: "none", defaultShadow: "none" },
    Card: { headerFontSize: 18, headerHeight: 62 },
    Table: { headerBg: "#f5f7fc", headerColor: "#51617c", rowHoverBg: "#f7f9ff" },
    Form: { itemMarginBottom: 20, labelColor: "#253553", labelFontSize: 14 },
    Modal: { titleFontSize: 20 },
  },
};

export function PanelUI({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider locale={esES} theme={theme}>
      <div className={`${manrope.className} ${styles.panel}`}>{children}</div>
    </ConfigProvider>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className={styles.brand}>
      <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden>
        <rect width="40" height="40" rx="12" fill="#365BDB" />
        <path d="M6 17.5c5.2.5 9.4 2 12.9 5.1v10C15.5 30 11 28.3 6 28zm28 0c-5.2.5-9.4 2-12.9 5.1v10C24.5 30 29 28.3 34 28z" fill="#fff" />
        <path d="M20 5l1.7 5.7 4.9 2L21.7 15 20 20l-1.7-5-4.9-2.3 4.9-2z" fill="#fff" />
        <path d="M8.5 13.8l5.1 2.2M31.5 13.8 26.4 16" stroke="#B7D6FF" strokeLinecap="round" strokeWidth="1.8" />
      </svg>
      {!compact && <span>Obispado</span>}
    </span>
  );
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return ((parts[0][0] || "") + last).toUpperCase();
}
