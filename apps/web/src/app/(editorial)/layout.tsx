"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@anchorpass/ui";
import { ThemeToggleButton } from "@/components/MotionPrimitives";
import { useTrip } from "@/lib/trip-store";

export default function EditorialUnifiedLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const { intent } = useTrip();

  // Share cards are opened by advisors & parents externally — keep a clean standalone frame
  if (pathname.startsWith("/share")) {
    return (
      <div style={{ minHeight: "100dvh", background: "var(--bg-app)", display: "flex", flexDirection: "column" }}>
        <header
          style={{
            height: "var(--topbar-h)",
            background: "var(--bg-surface)",
            borderBottom: "1px solid var(--border)",
            padding: "0 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              color: "var(--ink)",
              fontWeight: 700,
              fontSize: 15,
              textDecoration: "none",
            }}
          >
            <span className="hx-brand-tile" style={{ width: 28, height: 28, borderRadius: 8 }}>
              <BrandMark size={15} />
            </span>
            <span>会行</span>
            <span className="badge badge-info" style={{ fontWeight: 600 }}>
              脱敏行程报备凭证
            </span>
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <ThemeToggleButton />
            <Link href={`/c/${intent.conferenceId}`} className="btn btn-sm btn-secondary">
              返回工作台
            </Link>
          </div>
        </header>
        <main style={{ flex: 1, padding: "28px 16px 56px" }}>{children}</main>
      </div>
    );
  }

  return <>{children}</>;
}
