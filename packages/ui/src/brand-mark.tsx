import React from "react";

interface BrandMarkProps {
  size?: number;
  className?: string;
  /**
   * "filled": 会印 · Meridian Pass 完整扁平品牌色实心标（推荐用于顶栏与独立图标）
   * "inverted": 白色反白通行证标（适合置于蓝色圆角 App 图标块内）
   */
  variant?: "filled" | "inverted";
}

/**
 * 会行 · HuiXing — 方案 C「会印 · Meridian Pass」
 * 纯扁平会议通行证/登机牌两侧票口轮廓 + 跨洋航线弧线与起止节点。
 * 零渐变、零投影，从 16px 标签页图标到大屏顶栏均保持锐利识别度。
 */
export function BrandMark({ size = 28, className, variant = "filled" }: BrandMarkProps) {
  const height = Math.round(size * 0.75);
  const bgFill = variant === "inverted" ? "#FFFFFF" : "var(--brand, #006CE4)";
  const fgFill = variant === "inverted" ? "var(--brand, #006CE4)" : "#FFFFFF";

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 40 30"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0 }}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M4.5 2C2.567 2 1 3.567 1 5.5V11.2C3.1 11.2 4.8 12.9 4.8 15C4.8 17.1 3.1 18.8 1 18.8V24.5C1 26.433 2.567 28 4.5 28H35.5C37.433 28 39 26.433 39 24.5V18.8C36.9 18.8 35.2 17.1 35.2 15C35.2 12.9 36.9 11.2 39 11.2V5.5C39 3.567 37.433 2 35.5 2H4.5Z"
        fill={bgFill}
      />
      <path
        d="M11 20.8C14.5 13 22 9.2 29.5 9.6"
        stroke={fgFill}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="11" cy="20.8" r="2.8" fill={fgFill} />
      <circle cx="29.5" cy="9.6" r="2.8" fill={fgFill} />
    </svg>
  );
}
