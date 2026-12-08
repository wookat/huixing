"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  OFFICIAL_COUNTRY_STANDARDS,
  UNIVERSITY_CATALOG_STATS,
  UNIVERSITY_POLICIES,
  type CountryCode,
} from "@anchorpass/playbooks";
import { Collapsible, LoadingButton, SlidingTabs } from "@/components/MotionPrimitives";
import { useTrip } from "@/lib/trip-store";

const ALL_COUNTRY_CODES = (Object.keys(OFFICIAL_COUNTRY_STANDARDS) as CountryCode[]).filter((c) => c !== "XX");
const REGION_GROUPS: Record<"popular" | "all" | "americas_oceania" | "europe" | "asia_africa", CountryCode[]> = {
  popular: ["CA", "US", "AT", "SG", "GB", "JP", "HK"],
  all: ALL_COUNTRY_CODES,
  americas_oceania: ["CA", "US", "AU", "NZ", "BR", "MX", "AR", "CR", "CL", "UY", "PA", "BB"],
  europe: [
    "AT", "DE", "FR", "GB", "IT", "ES", "NL", "CH", "BE", "PT", "IE", "SE", "DK", "FI", "CZ", "PL", "GR", "HU", "HR",
    "NO", "IS", "EE", "CY", "TR", "RO", "LT", "LU", "SI", "SK", "MT",
  ],
  asia_africa: ["SG", "JP", "KR", "AE", "TH", "MY", "VN", "ID", "IN", "KH", "MA", "ZA", "EG", "HK", "MO", "TW", "CN"],
};

interface CommunityPolicySubmission {
  id: string;
  universityName: string;
  provinceZh: string;
  countryCode: string;
  lodgingUsd: number;
  foodUsd: number;
  incidentalUsd: number;
  requireGovProcurement: boolean;
  sourceDocRef: string;
  createdAt: string;
}

export default function PoliciesWikiPage() {
  const { intent, selectUniversity, ctx, fxRates, showToast } = useTrip();
  const [regionTab, setRegionTab] = useState<keyof typeof REGION_GROUPS>("all");
  const [search, setSearch] = useState("");
  const [govFilter, setGovFilter] = useState<"all" | "gov_required" | "standard">("all");
  const [visibleSchools, setVisibleSchools] = useState(40);
  const [country, setCountry] = useState<CountryCode>(ctx.conference.countryCode);

  const [communityItems, setCommunityItems] = useState<CommunityPolicySubmission[]>([]);
  const [showCrowdForm, setShowCrowdForm] = useState(false);
  const [subSchool, setSubSchool] = useState("");
  const [subProv, setSubProv] = useState("");
  const [subLodging, setSubLodging] = useState(
    String(OFFICIAL_COUNTRY_STANDARDS[ctx.conference.countryCode]?.lodging ?? 210)
  );
  const [subDocRef, setSubDocRef] = useState("");
  const [subGov, setSubGov] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const selectedStd = OFFICIAL_COUNTRY_STANDARDS[country] ?? OFFICIAL_COUNTRY_STANDARDS.CA;

  useEffect(() => {
    setSubLodging(String(selectedStd.lodging));
  }, [country, selectedStd.lodging]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
    fetch("/api/policies/submissions")
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (Array.isArray(res?.items)) setCommunityItems(res.items);
      })
      .catch(() => {});
  }, []);

  const handleSubmitPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/policies/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          universityName: subSchool,
          provinceZh: subProv || "全国",
          countryCode: country,
          lodgingUsd: Number(subLodging) || selectedStd.lodging,
          foodUsd: selectedStd.food,
          incidentalUsd: selectedStd.incidental,
          requireGovProcurement: subGov,
          sourceDocRef: subDocRef || "本校财务处最新通知",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        const errMsg = typeof data?.error === "string" ? data.error : data?.error?.message;
        showToast(errMsg || "提交失败，请检查填写内容");
        return;
      }
      setCommunityItems((prev) => [data.item as CommunityPolicySubmission, ...prev]);
      setSubSchool("");
      setSubDocRef("");
      setShowCrowdForm(false);
      showToast("已收录您提交的高校实操标准补充，感谢共建");
    } catch {
      showToast("网络异常，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  const countryList = REGION_GROUPS[regionTab];

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return UNIVERSITY_POLICIES.filter((p) => {
      if (govFilter === "gov_required" && !p.requireGovProcurement) return false;
      if (govFilter === "standard" && p.requireGovProcurement) return false;
      if (!q) return true;
      return (
        p.universityNameZh.toLowerCase().includes(q) ||
        p.shortNameZh.toLowerCase().includes(q) ||
        p.provinceZh.toLowerCase().includes(q) ||
        (p.cityZh && p.cityZh.toLowerCase().includes(q)) ||
        (p.abbr && p.abbr.toLowerCase().includes(q)) ||
        p.sourceDocRef.toLowerCase().includes(q) ||
        p.studentAllowanceRuleZh.toLowerCase().includes(q)
      );
    });
  }, [govFilter, search]);

  const shownRows = rows.slice(0, visibleSchools);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0, maxWidth: "100%" }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
        <div>
          <h1 className="page-title">全国 {UNIVERSITY_CATALOG_STATS.total} 所高校出国报销制度与 {ALL_COUNTRY_CODES.length} 国法定差标库</h1>
          <p className="caption" style={{ margin: "4px 0 0", fontSize: 13, color: "var(--ink-2)" }}>
            法定金额上限全国统一按「国家 + 城市 + 原币种」执行；各高校与学生/教师之间真正不同的是补助口径、政采机票与水单细则。
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href="/universities" className="btn btn-sm btn-secondary">
            独立高校名录页 ↗
          </Link>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setShowCrowdForm((v) => !v)}
          >
            {showCrowdForm ? "收起补充表单" : "+ 补充本校财务实操细则"}
          </button>
        </div>
      </div>

      {/* Key Truth Callout */}
      <div
        className="panel panel-pad"
        style={{
          background: "var(--brand-soft)",
          borderColor: "var(--brand-border)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 12,
        }}
      >
        <div>
          <strong style={{ fontSize: 13.5, display: "block", marginBottom: 3 }}>1. 为什么各高校最高上限数字一致？</strong>
          <p className="caption" style={{ margin: 0, color: "var(--ink-2)" }}>
            全国公办高校走因公临时出国均锚定财政部《财行〔2013〕516 号》及《财行〔2017〕434 号》分城市原币种上限，按目的城市而非学校划分。
          </p>
        </div>
        <div>
          <strong style={{ fontSize: 13.5, display: "block", marginBottom: 3 }}>2. 学生与教师的核心差别在哪？</strong>
          <p className="caption" style={{ margin: 0, color: "var(--ink-2)" }}>
            教职工通常按天全额领伙食+公杂包干；学生走「导师纵向科研经费」多参照国标或按 50%–70% 折算，而走「研究生院会议专项」通常只报机票/注册费、不发伙食与公杂。
          </p>
        </div>
        <div>
          <strong style={{ fontSize: 13.5, display: "block", marginBottom: 3 }}>3. 实报实销 vs 定额包干</strong>
          <p className="caption" style={{ margin: 0, color: "var(--ink-2)" }}>
            住宿费凭正规发票上限内实报实销（超标自理）；伙食与公杂包干（注册费含餐须按比例扣减，境外市内交通/小费已含在公杂内）。
          </p>
        </div>
      </div>

      {/* TIER 1: All Countries Multi-Currency Statutory Cap Table */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0, maxWidth: "100%" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 10, minWidth: 0 }}>
          <div style={{ minWidth: 0 }}>
            <h2 className="sec-title">一、国家法定分城市原币种上限（覆盖全球 {ALL_COUNTRY_CODES.length} 国/地区）</h2>
            <p className="caption" style={{ margin: "2px 0 0" }}>
              数据溯源：财政部、外交部《财行〔2013〕516 号》及《财行〔2017〕434 号》调整表 · 右列按实时汇率折算人民币参考。
            </p>
          </div>
          <div style={{ maxWidth: "100%", overflowX: "auto" }}>
            <SlidingTabs
              items={[
                { id: "all", label: `全部 ${ALL_COUNTRY_CODES.length} 国` },
                { id: "popular", label: "热门 7 地" },
                { id: "americas_oceania", label: "美洲/大洋洲" },
                { id: "europe", label: "欧洲" },
                { id: "asia_africa", label: "亚太/非洲/港澳内地" },
              ]}
              value={regionTab}
              onChange={setRegionTab}
              layoutId="hx-policy-region-seg"
              ariaLabel="按地区筛选目的国"
            />
          </div>
        </div>

        <div className="data-table-wrap" style={{ maxWidth: "100%", overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>目的国家 / 会议城市</th>
                <th>法定币种</th>
                <th>住宿上限 / 晚</th>
                <th>折合人民币参考</th>
                <th>伙食 + 公杂 / 天（包干）</th>
                <th>制度文号与城市分档说明</th>
              </tr>
            </thead>
            <tbody>
              {countryList.map((code) => {
                const st = OFFICIAL_COUNTRY_STANDARDS[code];
                const isCurrentConf = ctx.conference.countryCode === code;
                const rate = fxRates.cnyPerUnit[st.currency] ?? fxRates.cnyPerUnit.USD;
                const lodgingCny = Math.round(st.lodging * rate);
                return (
                  <tr key={code} style={{ background: isCurrentConf ? "var(--brand-soft)" : undefined }}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <strong>{st.countryNameZh}</strong>
                        {isCurrentConf ? <span className="badge badge-info">当前会议</span> : null}
                      </div>
                      <div className="caption">{st.cityScopeZh}</div>
                    </td>
                    <td className="num" style={{ fontWeight: 600 }}>
                      {st.currency}
                    </td>
                    <td className="num" style={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                      {st.currencySymbol}
                      {st.lodging.toLocaleString("en-US")} / 晚
                    </td>
                    <td className="num" style={{ color: "var(--ink-2)", whiteSpace: "nowrap" }}>
                      ≈ ¥{lodgingCny.toLocaleString("en-US")} / 晚
                    </td>
                    <td className="num" style={{ whiteSpace: "nowrap" }}>
                      {st.currencySymbol}
                      {st.food.toLocaleString("en-US")} + {st.currencySymbol}
                      {st.incidental.toLocaleString("en-US")}
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--ink-2)", lineHeight: 1.55 }}>
                      <strong style={{ color: "var(--ink)", fontWeight: 600 }}>{st.docRefZh}</strong>：{st.noteZh}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Community policy submission form (smooth Collapsible) */}
      <Collapsible open={showCrowdForm}>
        <form onSubmit={handleSubmitPolicy} className="panel panel-pad" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <strong className="sec-title">补充本校财务处实操细则</strong>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            <div>
              <label htmlFor="pol-name" className="field-label">高校全称</label>
              <input
                id="pol-name"
                required
                className="field"
                placeholder="如：湖南大学"
                value={subSchool}
                onChange={(e) => setSubSchool(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="pol-prov" className="field-label">所在省份</label>
              <input
                id="pol-prov"
                className="field"
                placeholder="如：湖南省"
                value={subProv}
                onChange={(e) => setSubProv(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="pol-country" className="field-label">涉及目的国</label>
              <select
                id="pol-country"
                className="field"
                value={country}
                onChange={(e) => setCountry(e.target.value as CountryCode)}
              >
                {ALL_COUNTRY_CODES.map((c) => (
                  <option key={c} value={c}>
                    {OFFICIAL_COUNTRY_STANDARDS[c].countryNameZh}（{OFFICIAL_COUNTRY_STANDARDS[c].currency}）
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pol-cap" className="field-label">
                住宿参考上限（{selectedStd.currency} · {selectedStd.currencySymbol}）
              </label>
              <input
                id="pol-cap"
                type="number"
                className="field num"
                value={subLodging}
                onChange={(e) => setSubLodging(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="pol-ref" className="field-label">文件出处或学生补助说明</label>
              <input
                id="pol-ref"
                className="field"
                placeholder="如：本校 2026 研究生会议资助通知…"
                value={subDocRef}
                onChange={(e) => setSubDocRef(e.target.value)}
              />
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={subGov} onChange={(e) => setSubGov(e.target.checked)} />
              <span>本校要求财政资金机票须经政府采购机票管理网（gpticket.org）出票</span>
            </label>
            <LoadingButton type="submit" loading={submitting} loadingLabel="正在提交…" className="btn btn-sm btn-primary">
              提交细则补充
            </LoadingButton>
          </div>
        </form>
      </Collapsible>

      {/* TIER 2: All National Universities */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0, maxWidth: "100%" }}>
        <div>
          <h2 className="sec-title">二、全国 {UNIVERSITY_CATALOG_STATS.total} 所高校与科研院所实操口径对照表</h2>
          <p className="caption" style={{ margin: "2px 0 0" }}>
            点击「套用学校」将自动同步工作台的高校标准、审批表抬头，并将出发/返程城市定位至该校所在城市。
          </p>
        </div>

        <div className="panel" style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleSchools(40);
              }}
              placeholder="按高校名、简称、城市或省份检索（如 浙大 / THU / 武汉 / 江苏）…"
              aria-label="检索高校报销细则"
              className="field"
              style={{ flex: "1 1 240px", maxWidth: 400, height: 34, minHeight: 34 }}
            />

            <div style={{ maxWidth: "100%", overflowX: "auto" }}>
              <div className="seg-group" role="tablist" aria-label="按政采机票要求筛选">
              {(
                [
                  { id: "all", label: "全部口径" },
                  { id: "gov_required", label: "需政采机票网" },
                  { id: "standard", label: "常规电子客票" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={govFilter === f.id}
                  className="seg-btn"
                  data-active={govFilter === f.id}
                  onClick={() => {
                    setGovFilter(f.id);
                    setVisibleSchools(40);
                  }}
                >
                  {f.label}
                </button>
              ))}
              </div>
            </div>
          </div>
        </div>

        <div className="caption">
          匹配 <strong className="num" style={{ color: "var(--ink)" }}>{rows.length}</strong> 条记录
          {rows.length > shownRows.length ? `（当前展示前 ${shownRows.length} 条）` : ""}
        </div>

        <div className="data-table-wrap" style={{ maxWidth: "100%", overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>高校名称与所在城市</th>
                <th>学生伙食 / 公杂实操口径</th>
                <th>机票政采与外航要求</th>
                <th>双人拼房水单要求</th>
                <th style={{ textAlign: "right" }}>应用到工作台</th>
              </tr>
            </thead>
            <tbody>
              {shownRows.map((p) => {
                const isSelected = intent.schoolId === p.id;
                return (
                  <tr key={p.id} style={{ background: isSelected ? "var(--brand-soft)" : undefined }}>
                    <td style={{ minWidth: 190 }}>
                      <div style={{ fontWeight: 600, color: "var(--ink)" }}>{p.universityNameZh}</div>
                      <div className="caption" style={{ marginTop: 2 }}>{p.cityZh || p.provinceZh} · {p.provinceZh}</div>
                      <div className="caption" style={{ marginTop: 2 }}>{p.sourceDocRef}</div>
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--ink-2)", lineHeight: 1.55, maxWidth: 260 }}>
                      {p.studentAllowanceRuleZh}
                    </td>
                    <td style={{ fontSize: 12.5, minWidth: 185 }}>
                      {p.requireGovProcurement ? (
                        <span className="badge badge-warn" style={{ marginBottom: 4 }}>
                          财政资金需走政府采购机票网
                        </span>
                      ) : (
                        <span className="badge badge-ok" style={{ marginBottom: 4 }}>
                          常规电子客票 + 登机牌即可
                        </span>
                      )}
                      <div className="caption">
                        {p.preferDomesticCarrier ? "优先国内航司（外航须事前 OA 说明）" : "内外航按实审批"}
                      </div>
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--ink-2)", lineHeight: 1.55, maxWidth: 230 }}>
                      {p.splitFolioPolicyZh}
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${isSelected ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => {
                          selectUniversity(p.id, { bindCity: true });
                          showToast(`已切换为「${p.shortNameZh}」并定位出发地 ${p.cityZh || p.provinceZh}`);
                        }}
                      >
                        {isSelected ? "当前生效" : "套用学校"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length > shownRows.length ? (
          <div style={{ display: "flex", justifyContent: "center" }}>
            <button
              type="button"
              className="btn btn-sm btn-secondary btn-pill"
              onClick={() => setVisibleSchools((v) => v + 60)}
            >
              加载更多高校（剩余 {rows.length - shownRows.length} 所）
            </button>
          </div>
        ) : null}
      </section>

      {communityItems.length > 0 ? (
        <section className="panel panel-pad">
          <strong className="sec-title" style={{ display: "block", marginBottom: 10 }}>
            同学近期提交的实操细则补充（共 {communityItems.length} 条）
          </strong>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
            {communityItems.map((it) => (
              <div key={it.id} className="panel-subtle" style={{ padding: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <strong style={{ fontSize: 13.5 }}>{it.universityName}</strong>
                  <span className="badge badge-info num">
                    {it.countryCode}{" "}
                    {OFFICIAL_COUNTRY_STANDARDS[it.countryCode as CountryCode]?.currencySymbol ?? "$"}
                    {it.lodgingUsd}/晚
                  </span>
                </div>
                <div className="caption" style={{ marginTop: 4 }}>
                  {it.provinceZh} · {it.sourceDocRef}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
