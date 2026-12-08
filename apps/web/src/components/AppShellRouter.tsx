"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { WorkspaceShell } from "@/components/WorkspaceShell";

function usesWorkspaceShell(pathname: string): boolean {
  return (
    pathname.startsWith("/c/") ||
    pathname.startsWith("/wiki/") ||
    pathname === "/verify" ||
    pathname === "/auth"
  );
}

/**
 * Root-mounted persistent shell router so WorkspaceShell + Leaflet map stay alive
 * across /c/[conf]/**, /wiki/**, /verify, and /auth without tearing down map tiles
 * or cutting off wide-overlay modal enter/exit animations.
 */
export function AppShellRouter({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  if (usesWorkspaceShell(pathname)) {
    return <WorkspaceShell>{children}</WorkspaceShell>;
  }
  return <>{children}</>;
}
