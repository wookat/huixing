"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import {
  CHINA_CITIES,
  OFFICIAL_COUNTRY_STANDARDS,
  resolveConferencePlaybook,
  resolvePolicy,
  resolveUniversityCampus,
  UNIVERSITY_CATALOG_STATS,
} from "@anchorpass/playbooks";
import { Collapsible } from "@/components/MotionPrimitives";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { VisaStatusToggle } from "@/components/VisaStatusToggle";
import { Button } from "@/components/ui/button";
import { CampusSelectorPills, CityCombobox, ConferenceCombobox, SchoolCombobox } from "@/components/ui/combobox";
import { AppleSwitch } from "@/components/ui/switch";
import { useTrip, type ConferenceVisaStatus } from "@/lib/trip-store";
import { useTripStore } from "@/stores/trip-store";
import { cn } from "@/lib/cn";

const ROLE_OPTIONS = [
  { id: "master", label: "硕士研究生" },
  { id: "phd", label: "博士研究生" },
  { id: "undergrad", label: "本科生" },
  { id: "postdoc_faculty", label: "博士后 / 青年教师" },
] as const;

export default function QuickStartWizardPage() {
  const router = useRouter();
  const { intent, updateIntent, visaStatus, setVisaStatus, markPlanStarted } = useTrip();

  const [confId, setConfId] = useState(intent.conferenceId);
  const [schoolId, setSchoolId] = useState(intent.schoolId);
  const [campusId, setCampusId] = useState<string | undefined>(intent.campusId);
  const [customCityMode, setCustomCityMode] = useState(intent.departCityCode !== intent.returnCityCode);
  const [departCode, setDepartCode] = useState(intent.departCityCode);
  const [diffReturn, setDiffReturn] = useState(intent.departCityCode !== intent.returnCityCode);
  const [returnCode, setReturnCode] = useState(intent.returnCityCode);
  const [fundingMode, setFundingMode] = useState<"reimbursed" | "self">(intent.fundingMode);
  const [role, setRole] = useState<"undergrad" | "master" | "phd" | "postdoc_faculty">(intent.role);
  const [hasUsVisa, setHasUsVisa] = useState(intent.visasHeld.includes("US"));
  const [confVisaStatus, setConfVisaStatus] = useState<ConferenceVisaStatus>(visaStatus);

  const selectedConf = useMemo(() => resolveConferencePlaybook(confId), [confId]);
  const selectedPolicy = useMemo(() => resolvePolicy(schoolId), [schoolId]);
  const activeCampus = useMemo(
    () => resolveUniversityCampus(selectedPolicy, campusId),
    [selectedPolicy, campusId]
  );
  const selectedNeedsVisa = !["SG", "AE", "TH", "MY", "MA", "BR", "CN", "XX"].includes(selectedConf.countryCode);
  const selectedCountryZh =
    OFFICIAL_COUNTRY_STANDARDS[selectedConf.countryCode]?.countryNameZh ?? selectedConf.cityZh;

  const autoCityCode = activeCampus?.cityCode ?? selectedPolicy.cityCode;
  const effectiveDepartCode = customCityMode ? departCode : autoCityCode || departCode;
  const effectiveReturnCode = customCityMode
    ? diffReturn
      ? returnCode
      : departCode
    : autoCityCode || departCode;

  const departCity = CHINA_CITIES.find((c) => c.code === effectiveDepartCode) ?? CHINA_CITIES[0]!;
  const hasRealSchool = selectedPolicy.scopeLevel === "university" && selectedPolicy.id !== "cn-mof-default";

  const handleSelectSchool = (nextId: string, nextCampusId?: string) => {
    setSchoolId(nextId);
    const p = resolvePolicy(nextId);
    const c = resolveUniversityCampus(p, nextCampusId);
    setCampusId(c?.id);
    const targetCity = c?.cityCode ?? p.cityCode;
    if (!customCityMode && targetCity && nextId !== "cn-mof-default") {
      setDepartCode(targetCity);
      setReturnCode(targetCity);
    }
  };

  const handleSelectConf = (nextConfId: string) => {
    setConfId(nextConfId);
    const savedStatus = useTripStore.getState().byConf[nextConfId]?.visaStatus;
    setConfVisaStatus(savedStatus === "approved" ? "approved" : "not_ready");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateIntent({
      conferenceId: confId,
      schoolId,
      campusId,
      departCityCode: effectiveDepartCode,
      returnCityCode: effectiveReturnCode,
      fundingMode,
      role,
      priority: fundingMode === "reimbursed" ? "compliant" : "cheapest",
      visasHeld: hasUsVisa ? ["US"] : [],
    });
    if (selectedNeedsVisa) {
      setVisaStatus(confVisaStatus, confId);
    }
    markPlanStarted();
    router.push(`/c/${confId}`);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <SiteHeader />

      <main className="mx-auto w-full max-w-[820px] flex-1 px-5 py-8 pb-16">
        <form onSubmit={handleSubmit} className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--sh-sm)]">
          <div className="border-b border-line px-6 py-5">
            <h1 className="text-[21px] font-bold tracking-tight text-ink">3 步定制你的参会工作台</h1>
            <p className="mt-1 text-[13.5px] text-ink-2">
              选好会议与学校，系统静默推算出发城市、驻华领区与合理预算口径，不再弹出多余表单。
            </p>
          </div>

          <div className="flex flex-col gap-7 p-6">
            {/* Step 1: Conference & School */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-[13px] font-semibold text-ink">1. 目标国际学术会议</label>
                  <Link href="/conferences" className="text-[12px] font-medium text-brand no-underline hover:underline">
                    目录总览 →
                  </Link>
                </div>
                <ConferenceCombobox value={confId} onChange={handleSelectConf} />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-[13px] font-semibold text-ink">2. 所在高校（自动配城市与领区）</label>
                  <Link href="/universities" className="text-[12px] font-medium text-brand no-underline hover:underline">
                    {UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所名录 →
                  </Link>
                </div>
                <SchoolCombobox value={schoolId} campusId={campusId} onChange={handleSelectSchool} />
              </div>
            </section>

            <CampusSelectorPills
              schoolId={schoolId}
              campusId={campusId}
              onSelectCampus={(c) => {
                setCampusId(c.id);
                if (!customCityMode) {
                  setDepartCode(c.cityCode);
                  setReturnCode(c.cityCode);
                }
              }}
              className="-mt-3"
            />

            {/* Optional Custom Departure/Return City Disclosure */}
            <section className="rounded-xl border border-line bg-subtle/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-[13.5px] text-ink-2">
                  出发地：
                  <strong className="text-ink">
                    {departCity.nameZh}
                    {diffReturn && effectiveReturnCode !== effectiveDepartCode
                      ? ` → ${CHINA_CITIES.find((c) => c.code === effectiveReturnCode)?.nameZh ?? ""}`
                      : "往返"}
                  </strong>
                  {!customCityMode && hasRealSchool ? (
                    <span className="ml-2 rounded-full bg-ok-bg px-2 py-0.5 text-[11px] font-medium text-ok">
                      已自动跟随高校城市
                    </span>
                  ) : null}
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-ink-2">
                  <span>寒暑假异地出发 / 返程</span>
                  <AppleSwitch
                    checked={customCityMode}
                    onCheckedChange={(checked) => {
                      setCustomCityMode(checked);
                      if (!checked && selectedPolicy.cityCode) {
                        setDepartCode(selectedPolicy.cityCode);
                        setReturnCode(selectedPolicy.cityCode);
                        setDiffReturn(false);
                      }
                    }}
                  />
                </label>
              </div>

              <Collapsible open={customCityMode}>
                <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1.5 text-[12px] font-medium text-ink-3">去程出发城市</div>
                      <CityCombobox
                        value={departCode}
                        onChange={(code) => {
                          setDepartCode(code);
                          if (!diffReturn) setReturnCode(code);
                        }}
                      />
                    </div>
                    {diffReturn ? (
                      <div>
                        <div className="mb-1.5 text-[12px] font-medium text-ink-3">返程返回城市</div>
                        <CityCombobox value={returnCode} onChange={setReturnCode} />
                      </div>
                    ) : null}
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-ink-2">
                    <AppleSwitch
                      checked={diffReturn}
                      onCheckedChange={(checked) => {
                        setDiffReturn(checked);
                        if (!checked) setReturnCode(departCode);
                      }}
                    />
                    <span>去返程城市不同（例如从家乡出发、会后直接回学校）</span>
                  </label>
                </div>
              </Collapsible>
            </section>

            {/* Step 3: Funding & Role */}
            <section className="flex flex-col gap-4 border-t border-line pt-6">
              <div className="text-[13px] font-semibold text-ink">3. 经费方式与身份</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    id: "reimbursed" as const,
                    title: "高校 / 导师经费报销",
                    desc: "自动对齐国家法定原币种住宿上限与合规航线",
                  },
                  {
                    id: "self" as const,
                    title: "个人自费参会",
                    desc: "优先低价航线，默认试算双人拼房均摊房费",
                  },
                ].map((opt) => {
                  const active = fundingMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFundingMode(opt.id)}
                      className={cn(
                        "hx-tactile flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors",
                        active ? "border-brand bg-brand-soft/60" : "border-line bg-surface hover:border-line-strong"
                      )}
                    >
                      <div>
                        <div className={cn("text-[14px] font-semibold", active ? "text-brand" : "text-ink")}>
                          {opt.title}
                        </div>
                        <p className="mt-1 text-[12.5px] text-ink-2">{opt.desc}</p>
                      </div>
                      {active ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ROLE_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="hx-chip"
                    data-active={role === r.id}
                    onClick={() => setRole(r.id)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              {selectedNeedsVisa ? (
                <div className="flex flex-col gap-2">
                  <div className="text-[12.5px] font-semibold text-ink">
                    目的国签证办理状态（{selectedCountryZh}）
                  </div>
                  <VisaStatusToggle
                    variant="card"
                    value={confVisaStatus}
                    countryLabelZh={selectedCountryZh}
                    onChange={setConfVisaStatus}
                  />
                </div>
              ) : null}

              {selectedConf.countryCode !== "CN" &&
              selectedConf.countryCode !== "US" &&
              selectedConf.routes.some((r) => r.transitCountries.includes("US")) ? (
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-subtle/40 px-4 py-3 text-[13px] text-ink-2">
                  <span>我已持有有效美国签证（未开启时自动避开经美国转机航班）</span>
                  <AppleSwitch checked={hasUsVisa} onCheckedChange={setHasUsVisa} />
                </label>
              ) : null}
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-subtle/40 px-6 py-4">
            <div className="text-[13px] text-ink-2">
              即将进入：<strong className="text-ink">{selectedConf.shortName}</strong>（{selectedConf.cityZh}）·{" "}
              {hasRealSchool ? selectedPolicy.shortNameZh : "未选学校"} · {departCity.nameZh}出发
            </div>
            <Button type="submit" size="lg">
              <span>进入会行工作台</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </main>

      <SiteFooter />
    </div>
  );
}
