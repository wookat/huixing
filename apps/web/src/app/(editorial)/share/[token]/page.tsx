"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { CopyButton } from "@/components/CopyButton";
import { Collapsible, LoadingButton } from "@/components/MotionPrimitives";
import { useTrip } from "@/lib/trip-store";
import type { SanitizedSharePayload } from "@anchorpass/server/types";

export default function SafeSharePage() {
  const params = useParams<{ token?: string }>();
  const token = params?.token || "preview";
  const { ctx, selectedRoute, selectedHotel, identity, hydratedDocs, showToast } = useTrip();

  const [remoteCard, setRemoteCard] = useState<SanitizedSharePayload | null>(null);
  const [loadingRemote, setLoadingRemote] = useState<boolean>(Boolean(token && token !== "preview"));
  const [notFound, setNotFound] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [revokeConfirmOpen, setRevokeConfirmOpen] = useState(false);

  useEffect(() => {
    if (!token || token === "preview") {
      setLoadingRemote(false);
      return;
    }
    let active = true;
    setLoadingRemote(true);
    fetch(`/api/share/${encodeURIComponent(token)}`)
      .then(async (r) => {
        if (!active) return;
        if (!r.ok) {
          setNotFound(true);
          return;
        }
        const data = await r.json();
        if (data?.payload) setRemoteCard(data.payload as SanitizedSharePayload);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoadingRemote(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const card: SanitizedSharePayload = remoteCard ?? {
    conferenceId: ctx.conference.id,
    conferenceShortName: ctx.conference.shortName,
    cityZh: ctx.conference.cityZh,
    venueName: ctx.conference.venueName,
    checkin: ctx.conference.recommendedCheckin,
    checkout: ctx.conference.recommendedCheckout,
    travelerName: identity.fullNameZh || "参会学者",
    schoolShortZh: ctx.policy.shortNameZh,
    departCityZh: ctx.departCity.nameZh,
    returnCityZh: ctx.returnCity.nameZh,
    routeTitleZh: selectedRoute.route.titleZh,
    hotelName: selectedHotel.name,
    hotelAddress: selectedHotel.address,
    hotelPhone: selectedHotel.phone,
    walkMinutes: selectedHotel.walkMinutes,
    emergencyPolice: ctx.conference.emergency.police,
    consulateName: ctx.conference.emergency.consulateName,
    consulatePhone: ctx.conference.emergency.consulatePhone,
    mfaHotline: ctx.conference.emergency.mfaHotline,
  };

  const shareCardText = remoteCard
    ? [
        `${card.conferenceShortName} 参会行程报备卡（脱敏安心版）`,
        `------------------------------------`,
        `参会人：${card.travelerName}（${card.schoolShortZh}）`,
        `会议与会场：${card.conferenceShortName} · ${card.venueName}（${card.cityZh}）`,
        `行程日期：${card.checkin} 至 ${card.checkout}`,
        `出行路线：${card.departCityZh} → ${card.cityZh} → ${card.returnCityZh}（${card.routeTitleZh}）`,
        `入住酒店：${card.hotelName}（${card.hotelAddress}）`,
        `紧急联络：当地报警 ${card.emergencyPolice} / ${card.consulateName} ${card.consulatePhone} / 外交部全球领保 ${card.mfaHotline}`,
      ].join("\n")
    : hydratedDocs.safeParentShareCardZh;

  const handleCreateLink = async () => {
    setCreating(true);
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(card),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setShareUrl(data.url);
        setShareToken(data.token || null);
        navigator.clipboard?.writeText(data.url);
        showToast("已生成 90 天有效脱敏分享链接并复制");
      } else {
        showToast("生成分享链接失败，请先使用文本版");
      }
    } catch {
      showToast("网络异常，请稍后重试");
    } finally {
      setCreating(false);
    }
  };

  const handleRevokeLink = async () => {
    if (!shareToken || revoking) return;
    setRevoking(true);
    try {
      await fetch(`/api/share?token=${encodeURIComponent(shareToken)}`, { method: "DELETE" });
      setShareUrl(null);
      setShareToken(null);
      setRevokeConfirmOpen(false);
      showToast("已立即吊销该脱敏报备链接，外部将无法继续访问");
    } catch {
      showToast("吊销失败，请稍后重试");
    } finally {
      setRevoking(false);
    }
  };

  if (loadingRemote) {
    return (
      <div style={{ maxWidth: 680, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="hx-skeleton" style={{ height: 28, width: "55%" }} />
        <div className="panel" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="hx-skeleton" style={{ height: 22, width: "42%" }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div className="hx-skeleton" style={{ height: 56 }} />
            <div className="hx-skeleton" style={{ height: 56 }} />
          </div>
          <div className="hx-skeleton" style={{ height: 72 }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <h1 className="page-title">{card.conferenceShortName} · 行程安全报备卡</h1>
        <p className="caption" style={{ margin: "4px 0 0", fontSize: 13 }}>
          专供发给导师与家人留底：已自动剔除酒店订单 PIN 码、护照号与个人经费明细。
        </p>
      </div>

      <Collapsible open={notFound}>
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 8,
            background: "var(--warn-bg)",
            border: "1px solid var(--warn-border)",
            color: "var(--warn-ink)",
            fontSize: 13,
          }}
        >
          该报备卡分享链接已过期或已被吊销，以下展示默认示例数据。
        </div>
      </Collapsible>

      <article className="panel" style={{ overflow: "hidden" }}>
        <div
          style={{
            padding: "16px 20px",
            background: "var(--bg-app)",
            borderBottom: "1px dashed var(--border-strong)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div>
            <div className="caption">参会人与所属单位</div>
            <strong style={{ fontSize: 17, color: "var(--ink)" }}>
              {card.travelerName} · {card.schoolShortZh}
            </strong>
          </div>
          <span className="badge badge-info num" style={{ fontSize: 12 }}>
            {card.checkin} — {card.checkout}
          </span>
        </div>

        <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div>
              <div className="caption" style={{ marginBottom: 4 }}>出发与返程路线</div>
              <strong style={{ fontSize: 14.5 }}>
                {card.departCityZh} → {card.cityZh} → {card.returnCityZh}
              </strong>
              <div className="caption" style={{ marginTop: 4, color: "var(--ink-2)" }}>
                拟选航线：{card.routeTitleZh}
              </div>
            </div>
            <div>
              <div className="caption" style={{ marginBottom: 4 }}>入住酒店（不含隐私 PIN）</div>
              <strong style={{ fontSize: 14.5 }}>{card.hotelName}</strong>
              <div className="caption" style={{ marginTop: 4, color: "var(--ink-2)" }}>
                {card.hotelAddress}
                {card.hotelPhone ? ` · 前台 ${card.hotelPhone}` : ""}
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            <div className="caption" style={{ marginBottom: 6 }}>会场与 24 小时紧急联络</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.75, color: "var(--ink)" }}>
              会议场馆：{card.venueName}（酒店步行约 {card.walkMinutes} 分钟）
              <br />
              当地报警急救：<strong className="num">{card.emergencyPolice}</strong> · {card.consulateName}：
              <strong className="num">{card.consulatePhone}</strong> · 中国外交部领保：
              <strong className="num">{card.mfaHotline}</strong>
            </div>
          </div>

          <Collapsible open={Boolean(shareUrl)}>
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                background: "var(--brand-soft)",
                border: "1px solid var(--brand-border)",
                fontSize: 12.5,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <span style={{ wordBreak: "break-all" }}>
                专属分享链接（90 天有效，已复制）：<strong className="num">{shareUrl}</strong>
              </span>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setRevokeConfirmOpen(true)}>
                吊销链接
              </button>
            </div>
          </Collapsible>
        </div>

        <div
          style={{
            padding: "12px 20px",
            background: "var(--bg-app)",
            borderTop: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <span className="caption">已自动隐藏酒店 PIN 码与经费金额</span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {!remoteCard ? (
              <LoadingButton
                type="button"
                className="btn btn-sm btn-secondary"
                loading={creating}
                loadingLabel="生成中…"
                onClick={handleCreateLink}
              >
                生成在线分享链接
              </LoadingButton>
            ) : null}
            <CopyButton
              text={shareCardText}
              label="复制微信文本版"
              toastLabel="脱敏行程报备文本（可直接发给导师或家人）"
              className="btn btn-sm btn-primary"
            />
          </div>
        </div>
      </article>

      <AdaptiveModal
        open={revokeConfirmOpen}
        onClose={() => setRevokeConfirmOpen(false)}
        title="确定吊销这个在线分享链接？"
        footer={
          <>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setRevokeConfirmOpen(false)}>
              取消
            </button>
            <LoadingButton
              type="button"
              className="btn btn-sm btn-danger"
              loading={revoking}
              loadingLabel="吊销中…"
              onClick={handleRevokeLink}
            >
              确认立即吊销
            </LoadingButton>
          </>
        }
      >
        <p className="caption" style={{ fontSize: 13.5, color: "var(--ink-2)", margin: 0, lineHeight: 1.6 }}>
          吊销后，此前已经发给导师或家人的这条分享链接将立即失效且无法恢复访问（你可以随时重新生成一条新链接）。
        </p>
      </AdaptiveModal>
    </div>
  );
}
