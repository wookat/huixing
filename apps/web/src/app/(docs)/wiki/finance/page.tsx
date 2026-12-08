"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { InlineSpinner } from "@/components/MotionPrimitives";
import { useTrip } from "@/lib/trip-store";

export default function FinanceRedirectPage() {
  const router = useRouter();
  const { intent } = useTrip();

  useEffect(() => {
    router.replace(`/c/${intent.conferenceId}/cards`);
  }, [intent.conferenceId, router]);

  return (
    <div className="panel panel-pad" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <InlineSpinner size={14} />
      <span className="caption">正在前往学生外币卡办理专区…</span>
    </div>
  );
}
