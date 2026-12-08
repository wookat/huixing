"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { isAllowedAcademicDomain } from "@anchorpass/playbooks";
import { EduOtpModal } from "@/components/EduOtpModal";
import { EngravingProgress, type VerifyPhase } from "@/components/EngravingProgress";
import { AnimatedCheck, Collapsible, ErrorShakeAlert } from "@/components/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { useTrip } from "@/lib/trip-store";

export default function VerifyPage() {
  const {
    auth,
    ctx,
    intent,
    identity,
    updateIdentity,
    selectUniversity,
    publishMate,
    refreshMates,
    showToast,
  } = useTrip();
  const [eduEmail, setEduEmail] = useState("");
  const [contactWechat, setContactWechat] = useState("");
  const [openreviewUrl, setOpenreviewUrl] = useState("");
  const [abstractText, setAbstractText] = useState("");
  const [gender, setGender] = useState<"M" | "F">("M");
  const [postType, setPostType] = useState<"roommate" | "companion" | "poster_help" | "oral_proxy">("roommate");
  const [needFolio, setNeedFolio] = useState(intent.fundingMode === "reimbursed");
  const [phase, setPhase] = useState<VerifyPhase>("idle");
  const [resultInfo, setResultInfo] = useState<{
    headline: string;
    detail: string;
    trackLabel: string;
  } | null>(null);
  const [errInfo, setErrInfo] = useState<{ headline: string; consequence: string } | null>(null);
  const [preErr, setPreErr] = useState("");
  const [preErrField, setPreErrField] = useState<"email" | "title" | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [otpModalOpen, setOtpModalOpen] = useState(false);

  const emailRef = useRef<HTMLInputElement | null>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);

  const handleRunVerify = async () => {
    // Hard client check matching server-side .edu OTP gate
    if (!auth.eduVerified) {
      setOtpModalOpen(true);
      return;
    }

    const cleanedEmail =
      eduEmail.trim().toLowerCase() || (auth.eduDomain ? `verified@${auth.eduDomain}` : "");
    const domain = cleanedEmail.split("@")[1] ?? "";

    if (!cleanedEmail || !isAllowedAcademicDomain(domain)) {
      setPreErr(
        "请填写有效的高校或科研院所邮箱（支持 512+ 国内外 .edu.cn / .edu.hk / .edu / cas.cn 等域名），您填写的其他内容已保留。"
      );
      setPreErrField("email");
      setShakeKey((k) => k + 1);
      emailRef.current?.focus();
      return;
    }
    if (!identity.paperTitle || identity.paperTitle.trim().length < 6) {
      setPreErr("请填写录用论文完整标题（至少 6 个字符），用于匹配研究方向并生成英文讲稿。");
      setPreErrField("title");
      setShakeKey((k) => k + 1);
      titleRef.current?.focus();
      return;
    }

    setPreErr("");
    setPreErrField(null);
    setPhase("running");
    setErrInfo(null);
    setResultInfo(null);

    try {
      const [res] = await Promise.all([
        fetch("/api/verify/paper", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: identity.fullNameZh || "认证参会作者",
            eduEmail: cleanedEmail,
            conferenceId: intent.conferenceId,
            paperTitle: identity.paperTitle,
            abstractOrRef: abstractText,
            openreviewUrl,
            gender,
            postType,
            needSplitFolio: needFolio,
            contactWechat,
            publishPost: true,
          }),
        }).then((r) => r.json()),
        new Promise((r) => setTimeout(r, 950)),
      ]);

      if (!res.ok) {
        if (res.error?.code === "EDU_AUTH_REQUIRED") {
          setPhase("idle");
          setOtpModalOpen(true);
          return;
        }
        setPhase("error");
        setErrInfo({
          headline: res.error?.message ?? "请补全必填项",
          consequence: res.error?.consequence ?? "草稿已保留，修改后可再次核验。",
        });
        return;
      }

      const d = res.data;
      if (d.schoolId) selectUniversity(d.schoolId, { bindCity: true });
      setPhase("done");
      setResultInfo({
        headline: `${d.schoolShortZh} · ${d.trackLabelZh} 已核验`,
        detail: `${d.crossCheckedApi ? "已自动核对公开论文标题信息 · " : ""}识别关键词：${d.domainTags.join(" / ")} · 置信度 ${Math.round(d.confidence * 100)}%（不留存任何敏感原图）`,
        trackLabel: d.trackLabelZh,
      });

      publishMate({
        id: d.postId || `user-${Date.now()}`,
        isDemo: false,
        isOwner: true,
        name: identity.fullNameZh || "认证参会作者",
        schoolShortZh: d.schoolShortZh,
        eduDomainHint: auth.eduDomain ? `@${auth.eduDomain}` : undefined,
        verifiedLabelZh: `校邮已认 · ${ctx.conference.shortName} 方向已核`,
        paperVerified: true,
        trackId: d.trackId,
        trackLabelZh: d.trackLabelZh,
        tags: d.domainTags,
        gender,
        postType,
        checkin: ctx.conference.recommendedCheckin,
        checkout: ctx.conference.recommendedCheckout,
        needSplitFolio: needFolio,
        habitZh: "作息规律 · 已通过学术方向校验",
        routeHintZh: `${ctx.departCity.nameZh}出发`,
        noteZh: identity.paperTitle.slice(0, 80),
      });
      refreshMates().catch(() => {});
      showToast(d.persisted ? "认证通过并已发布至搭子与互助广场" : "认证通过，已自动同步至广场与文书模板");
    } catch {
      setPhase("error");
      setErrInfo({
        headline: "网络请求中断",
        consequence: "您填写的内容已保留，可稍后点击重试。",
      });
    }
  };

  return (
    <div className="mx-auto flex max-w-[740px] flex-col gap-5">
      <div>
        <h1 className="page-title">学术方向核验与发布组队卡</h1>
        <p className="mt-1 text-[13px] text-ink-2">
          完成高校邮箱 6 位验证码核验与论文方向匹配后，即可发布带「论文已核」徽章的卡片，并同步填充英文简介与签证文书。绝不留存任何证件原图。
        </p>
      </div>

      {/* Step 1: Mandatory .edu OTP Status Bar */}
      <section
        className={
          auth.eduVerified
            ? "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ok-border bg-ok-bg/60 px-4 py-3.5 text-[13px]"
            : "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-brand-soft/60 px-4 py-3.5 text-[13px]"
        }
      >
        <div className="flex items-center gap-2.5">
          {auth.eduVerified ? (
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-ok" />
          ) : (
            <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-brand" />
          )}
          <div>
            <strong className="text-ink">
              {auth.eduVerified
                ? `第 1 步已完成：${auth.schoolShortZh || "高校学者"}（@${auth.eduDomain}）`
                : "第 1 步（必选）：先通过高校/科研院所邮箱 6 位验证码认证"}
            </strong>
            <div className="text-[12px] text-ink-2">
              {auth.eduVerified
                ? "您已通过真实校邮核验，下方可继续补充论文标题或 OpenReview 链接点亮论文认证徽章。"
                : "防止校外人员冒用他人高校邮箱发布卡片，认证一次 30 天内免重复验证。"}
            </div>
          </div>
        </div>
        {!auth.eduVerified ? (
          <Button size="sm" onClick={() => setOtpModalOpen(true)}>
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>立即验证校邮</span>
          </Button>
        ) : null}
      </section>

      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ver-name" className="field-label">
              称呼或姓名
            </label>
            <input
              id="ver-name"
              className="field"
              placeholder="例：陈同学 · 本科/研二/博三"
              value={identity.fullNameZh}
              onChange={(e) => updateIdentity({ fullNameZh: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="ver-email" className="field-label">
              高校邮箱{auth.eduVerified && auth.eduDomain ? ` · 已认 @${auth.eduDomain}` : ""}
            </label>
            <input
              ref={emailRef}
              id="ver-email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              aria-invalid={preErrField === "email"}
              className="field"
              placeholder={auth.eduDomain ? `已认证 @${auth.eduDomain}（可留空自动沿用）` : "name@university.edu.cn"}
              value={eduEmail}
              onChange={(e) => {
                setEduEmail(e.target.value);
                if (preErrField === "email") {
                  setPreErr("");
                  setPreErrField(null);
                }
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="ver-conf" className="field-label">
              当前目标会议
            </label>
            <input
              id="ver-conf"
              className="field"
              readOnly
              value={`${ctx.conference.shortName} · ${ctx.conference.cityZh}`}
            />
          </div>
          <div>
            <label htmlFor="ver-gender" className="field-label">
              性别（同性拼房约束）
            </label>
            <select
              id="ver-gender"
              className="field"
              value={gender}
              onChange={(e) => setGender(e.target.value as "M" | "F")}
            >
              <option value="M">男生</option>
              <option value="F">女生</option>
            </select>
          </div>
          <div>
            <label htmlFor="ver-type" className="field-label">
              发布类型
            </label>
            <select
              id="ver-type"
              className="field"
              value={postType}
              onChange={(e) =>
                setPostType(e.target.value as "roommate" | "companion" | "poster_help" | "oral_proxy")
              }
            >
              <option value="roommate">寻找拼房室友</option>
              <option value="companion">学术 / 同行搭子</option>
              <option value="poster_help">Poster 代贴 / 打印互助</option>
              <option value="oral_proxy">Oral 应急代讲互助</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="ver-title" className="field-label">
            录用论文标题（同步用于生成签证文书与审批表）
          </label>
          <input
            ref={titleRef}
            id="ver-title"
            aria-invalid={preErrField === "title"}
            className="field"
            placeholder="例：Anchor Then Repair: Test-Time Adaptation for Multimodal Reasoning"
            value={identity.paperTitle}
            onChange={(e) => {
              updateIdentity({ paperTitle: e.target.value });
              if (preErrField === "title") {
                setPreErr("");
                setPreErrField(null);
              }
            }}
          />
        </div>

        <div>
          <label htmlFor="ver-contact" className="field-label">
            用于双向互换的微信号（AES-256 加密保管，仅在双方同意后才对彼此可见）
          </label>
          <input
            id="ver-contact"
            className="field"
            placeholder="仅在你手动同意对方的意向后才会解锁展示"
            value={contactWechat}
            onChange={(e) => setContactWechat(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="ver-or" className="field-label">
            OpenReview / arXiv / DOI 链接（选填，将实时核对公开论文标题）
          </label>
          <input
            id="ver-or"
            type="text"
            spellCheck={false}
            autoComplete="off"
            className="field"
            placeholder="https://openreview.net/forum?id=… 或 https://arxiv.org/abs/… 或 10.1609/…"
            value={openreviewUrl}
            onChange={(e) => setOpenreviewUrl(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="ver-abs" className="field-label">
            研究方向摘要或关键词（选填）
          </label>
          <textarea
            id="ver-abs"
            rows={3}
            className="field"
            placeholder="可粘贴中英文摘要，系统将自动提取细分研究方向标签…"
            value={abstractText}
            onChange={(e) => setAbstractText(e.target.value)}
          />
        </div>

        <Collapsible open={postType === "roommate"}>
          <AnimatedCheck
            checked={needFolio}
            onChange={() => setNeedFolio((v) => !v)}
            strikethrough={false}
            label="需酒店分开开具两张 50/50 报销账单（方便各自报销）"
          />
        </Collapsible>

        <ErrorShakeAlert message={preErr} shakeKey={shakeKey} />

        <div className="pt-1">
          <EngravingProgress
            phase={phase}
            buttonLabel={
              auth.eduVerified ? "开始学术方向核验并发布卡片" : "先验证高校邮箱再发布卡片"
            }
            onStart={handleRunVerify}
            resultHeadline={resultInfo?.headline}
            resultDetail={resultInfo?.detail}
            errorHeadline={errInfo?.headline}
            errorConsequence={errInfo?.consequence}
          />
        </div>

        <Collapsible open={phase === "done"}>
          <div className="flex justify-end pt-1">
            <Link href={`/c/${intent.conferenceId}/mates`} className="btn btn-primary no-underline">
              前往搭子与互助广场查看我的卡片 →
            </Link>
          </div>
        </Collapsible>
      </div>

      <EduOtpModal
        open={otpModalOpen}
        onClose={() => setOtpModalOpen(false)}
        contextHintZh="完成高校邮箱 6 位验证码认证后，即可继续核验论文方向并发布至广场。"
      />
    </div>
  );
}
