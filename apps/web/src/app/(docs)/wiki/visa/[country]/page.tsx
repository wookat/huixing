"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  OFFICIAL_COUNTRY_STANDARDS,
  resolveConsulateDistrict,
  resolveVisaGuide,
  VISA_GUIDES,
  type CountryCode,
} from "@anchorpass/playbooks";
import { CopyButton } from "@/components/CopyButton";
import { AnimatedCheck } from "@/components/MotionPrimitives";
import { downloadConferenceCalendar } from "@/lib/ics-export";
import { useVisaLiveQuery } from "@/lib/query-provider";
import { useTrip } from "@/lib/trip-store";

export default function VisaCountryPage() {
  const params = useParams<{ country: string }>();
  const code = (params?.country ?? "CA").toUpperCase();
  const { intent, ctx, hydratedDocs, checkState, toggleCheck, showToast } = useTrip();

  const guide = useMemo(() => {
    const upper = (code in OFFICIAL_COUNTRY_STANDARDS ? code : "CA") as CountryCode;
    return resolveVisaGuide(upper);
  }, [code]);

  const liveVisaQuery = useVisaLiveQuery(guide.countryCode);
  const liveVisa = liveVisaQuery.data ?? null;

  const consulate = useMemo(
    () => resolveConsulateDistrict(guide.countryCode, ctx.policy.provinceZh),
    [ctx.policy.provinceZh, guide.countryCode]
  );

  const doneCount = guide.materialsZh.filter((_, idx) => checkState[`visa-${guide.countryCode}-${idx}`]).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
        <div>
          <h1 className="page-title">{guide.countryNameZh} 学术参会签证手册</h1>
          <p className="caption" style={{ margin: "3px 0 0", fontSize: 13 }}>
            常见顶会：{guide.typicalConferences} · {liveVisa ? liveVisa.processingLabelZh : `审理周期：${guide.processingWeeks}`} · 官方费用：{liveVisa ? `${liveVisa.officialFeeLocal}${liveVisa.officialFeeCnyEst > 0 ? `（≈ ¥${liveVisa.officialFeeCnyEst}）` : ""}` : `约 ¥${guide.feeRmbEstimate}`}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a href={liveVisa?.sourceUrl || guide.officialPortalUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-primary">
            打开官方入口：{guide.officialPortalLabel} ↗
          </a>
          {liveVisa?.waitTimesCheckUrl ? (
            <a href={liveVisa.waitTimesCheckUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary">
              查询官方实时排期 ↗
            </a>
          ) : null}
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => {
              downloadConferenceCalendar(ctx.conference);
              showToast("已导出关键截止日期 (.ics)");
            }}
          >
            导出日历 (.ics)
          </button>
          <Link href={`/c/${intent.conferenceId}/visa`} className="btn btn-sm btn-ghost">
            返回递签工作台
          </Link>
        </div>
      </div>

      {/* Country switcher */}
      <div className="seg-group" style={{ alignSelf: "flex-start", flexWrap: "wrap" }}>
        {!VISA_GUIDES.some((g) => g.countryCode === guide.countryCode) ? (
          <Link
            href={`/wiki/visa/${guide.countryCode}`}
            className="seg-btn"
            data-active={true}
            style={{ textDecoration: "none" }}
          >
            {guide.countryNameZh.split("（")[0]}
          </Link>
        ) : null}
        {VISA_GUIDES.map((g) => (
          <Link
            key={g.countryCode}
            href={`/wiki/visa/${g.countryCode}`}
            className="seg-btn"
            data-active={g.countryCode === guide.countryCode}
            style={{ textDecoration: "none" }}
          >
            {g.countryNameZh.split("（")[0]}
          </Link>
        ))}
      </div>

      {/* Live Official Visa Intelligence Banner */}
      {liveVisa ? (
        <div
          className="panel panel-pad"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            fontSize: 13.5,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <strong style={{ color: "var(--ink)" }}>
              {liveVisa.isLiveOfficial ? "● 官网实时接口：" : "2026 官方标准："}
              {liveVisa.sourceLabelZh}
            </strong>
            <span className="caption num">更新于 {liveVisa.officialUpdatedAt}</span>
          </div>
          <div style={{ color: "var(--ink-2)", lineHeight: 1.6 }}>{liveVisa.policyNoteZh}</div>
        </div>
      ) : null}

      {/* Matched Consulate District Banner */}
      <div
        className="panel panel-pad"
        style={{
          background: "var(--brand-soft)",
          borderColor: "var(--brand-border)",
          display: "flex",
          flexDirection: "column",
          gap: 4,
          fontSize: 13.5,
        }}
      >
        <strong style={{ color: "var(--brand)" }}>
          已按您的所在高校（{ctx.policy.universityNameZh} · {ctx.policy.provinceZh}）自动匹配领区：{consulate.districtNameZh}
        </strong>
        <div style={{ color: "var(--ink-2)" }}>
          办理地点/中心：<strong>{consulate.cityZh}</strong> · 递交方式：{consulate.submissionModeZh}
        </div>
        <div className="caption">{consulate.tipZh}</div>
      </div>

      {guide.securityCheckWarningZh ? (
        <div
          role="alert"
          style={{
            padding: "12px 16px",
            borderRadius: 10,
            border: "1px solid var(--warn-border)",
            background: "var(--warn-bg)",
            color: "var(--warn-ink)",
            fontSize: 13.5,
          }}
        >
          <strong style={{ display: "block", marginBottom: 3 }}>
            {guide.countryCode === "US"
              ? "使馆补充审查（221g Check，理工科常耗时 3–8 周）预警"
              : "使领馆安全背景审查与高敏方向预警"}
          </strong>
          {guide.securityCheckWarningZh}
        </div>
      ) : null}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, alignItems: "start" }}>
        <div className="panel" style={{ overflow: "hidden" }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 14 }}>递签必备材料清单</strong>
            <span className="badge badge-info num">
              {doneCount} / {guide.materialsZh.length}
            </span>
          </div>
          <div>
            {guide.materialsZh.map((item, idx) => {
              const key = `visa-${guide.countryCode}-${idx}`;
              const checked = Boolean(checkState[key]);
              return (
                <div
                  key={key}
                  style={{
                    padding: "11px 16px",
                    borderBottom: idx === guide.materialsZh.length - 1 ? 0 : "1px solid var(--border)",
                    background: checked ? "var(--bg-app)" : "transparent",
                    transition: "background-color var(--dur-fast) var(--ease-apple)",
                  }}
                >
                  <AnimatedCheck checked={checked} onChange={() => toggleCheck(key)} label={item} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel panel-pad" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 14 }}>
              自动生成英文逐日参会行程单（{ctx.conference.shortName} · {ctx.conference.cityZh}）
            </strong>
            <CopyButton text={hydratedDocs.visaItineraryEn} label="一键复制" toastLabel="英文逐日行程单" />
          </div>
          {ctx.conference.countryCode !== guide.countryCode ? (
            <div className="caption" style={{ color: "var(--warn-ink)", background: "var(--warn-bg)", borderRadius: 8, padding: "6px 10px" }}>
              提示：当前行程单依据您工作台选定的会议（{ctx.conference.shortName} · {ctx.conference.cityZh}）生成，与上方浏览的「{guide.countryNameZh.split("（")[0]}」签证手册所属国家不同；如需切换会议，可从顶部会议目录进入对应会议。
            </div>
          ) : null}
          <pre
            style={{
              margin: 0,
              padding: 12,
              borderRadius: 8,
              background: "var(--bg-app)",
              border: "1px solid var(--border)",
              fontFamily: "var(--f-mono)",
              fontSize: 12,
              lineHeight: 1.65,
              whiteSpace: "pre-wrap",
            }}
          >
            {hydratedDocs.visaItineraryEn}
          </pre>
        </div>
      </div>
    </div>
  );
}
