import type { BudgetSummary, DerivedContext, HydrationIdentity } from "@anchorpass/domain";
import type { HotelOption } from "@anchorpass/playbooks";

export type SchoolFormKind = "outbound_apply" | "conference_approval" | "enrollment_leave";

export interface SchoolFormDescriptor {
  kind: SchoolFormKind;
  code: string;
  titleZh: string;
  subtitleZh: string;
  filenameSuffix: string;
}

export type AcademicFormRole = "undergrad" | "master" | "phd" | "postdoc_faculty";

export function getSchoolFormCatalog(role: AcademicFormRole = "master"): SchoolFormDescriptor[] {
  if (role === "undergrad") {
    return [
      {
        kind: "outbound_apply",
        code: "01",
        titleZh: "本科生出国（境）交流申请表（通用参考稿）",
        subtitleZh: "预填会期与当前预算；若本校国际处/教务处系统有专用表，请优先使用本校原表",
        filenameSuffix: "本科生出国境申请表-参考稿",
      },
      {
        kind: "conference_approval",
        code: "02",
        titleZh: "本科生外出参加国际学术会议审批表（通用参考稿）",
        subtitleZh: "包含论文信息、导师/指导教师与学院教务意见栏；如本校有在线审批系统请直接走校内系统",
        filenameSuffix: "本科生参加学术会议审批表-参考稿",
      },
      {
        kind: "enrollment_leave",
        code: "03",
        titleZh: "本科生中英文在读与准假证明（签证用通用参考稿）",
        subtitleZh: "仅作排版参考：优先使用本校自助机/教务处出具的带章中英文在读证明，无模板时可改此稿交学院盖鲜章",
        filenameSuffix: "本科生中英文在读与准假证明-参考稿",
      },
    ];
  }

  if (role === "postdoc_faculty") {
    return [
      {
        kind: "outbound_apply",
        code: "01",
        titleZh: "教职工/博士后因公临时出国（境）任务申请表（通用参考稿）",
        subtitleZh: "预填会期与当前预算；公派/因公出访请优先通过本校国际处/人事处因公出国系统填报",
        filenameSuffix: "教职工博士后因公出国申请表-参考稿",
      },
      {
        kind: "conference_approval",
        code: "02",
        titleZh: "教职工/青年学者外出参加国际学术会议审批表（通用参考稿）",
        subtitleZh: "包含论文宣讲任务、经费来源与学院/人事处意见栏；优先按本校 OA 流程提交",
        filenameSuffix: "教职工博士后参加学术会议审批表-参考稿",
      },
      {
        kind: "enrollment_leave",
        code: "03",
        titleZh: "中英文在职与因公出访准假证明（签证用通用参考稿）",
        subtitleZh: "适用于博士后与青年教师递签：优先使用本校人事处/学院出具的正式英文在职证明抬头纸",
        filenameSuffix: "中英文在职与准假证明-参考稿",
      },
    ];
  }

  return [
    {
      kind: "outbound_apply",
      code: "01",
      titleZh: "研究生出国（境）申请表（通用参考稿）",
      subtitleZh: "预填会期与当前预算；若本校国际处/外事系统有专用表，请优先使用本校原表",
      filenameSuffix: "研究生出国境申请表-参考稿",
    },
    {
      kind: "conference_approval",
      code: "02",
      titleZh: "研究生外出参加国际学术会议审批表（通用参考稿）",
      subtitleZh: "包含论文信息、导师与学院意见栏；如本校研院有在线审批系统请直接走校内系统",
      filenameSuffix: "研究生参加学术会议审批表-参考稿",
    },
    {
      kind: "enrollment_leave",
      code: "03",
      titleZh: "中英文在读与准假证明（签证用通用参考稿）",
      subtitleZh: "仅作排版参考：优先使用本校自助机/档案馆出具的带章中英文在读证明，无模板时可改此稿交学院盖鲜章",
      filenameSuffix: "中英文在读与准假证明-参考稿",
    },
  ];
}

export const SCHOOL_FORM_CATALOG: SchoolFormDescriptor[] = getSchoolFormCatalog("master");

function escHtml(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function buildWordHtml(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${escHtml(title)}</title>
<style>
  @page { size: A4; margin: 22mm 20mm; }
  body { font-family: "SimSun", "Songti SC", "Microsoft YaHei", serif; font-size: 11pt; line-height: 1.65; color: #111; }
  h1 { text-align: center; font-size: 16pt; margin: 0 0 6pt; font-family: "SimHei", "Microsoft YaHei", sans-serif; }
  .sub { text-align: center; font-size: 10pt; color: #555; margin-bottom: 14pt; }
  table { width: 100%; border-collapse: collapse; margin: 8pt 0 12pt; }
  td, th { border: 1px solid #333; padding: 6pt 8pt; vertical-align: top; text-align: left; }
  th { background: #f3f5f8; font-weight: bold; width: 22%; }
  .sign-box { height: 58pt; }
  .note { font-size: 9.5pt; color: #555; margin-top: 10pt; }
  hr { border: 0; border-top: 1px dashed #999; margin: 18pt 0; }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

export function downloadSchoolFormDoc(params: {
  kind: SchoolFormKind;
  ctx: DerivedContext;
  fundingMode: "reimbursed" | "self";
  hotel: HotelOption;
  budget: BudgetSummary;
  identity: HydrationIdentity;
  isPartyMember: boolean;
}) {
  const { kind, ctx, fundingMode, hotel, budget, identity, isPartyMember } = params;
  const hasRealSchool = ctx.policy.scopeLevel === "university" && ctx.policy.id !== "cn-mof-default";
  const schoolZh = hasRealSchool ? ctx.policy.universityNameZh : "（请填写所在学校全称）";
  const schoolShort = hasRealSchool ? ctx.policy.shortNameZh : "通用";
  // Never leak Chinese fallback strings into English visa letters!
  const schoolEn = hasRealSchool
    ? `[Official English Name of ${ctx.policy.universityNameZh}]`
    : "[Official English Name of Your University]";

  const conf = ctx.conference;
  const nameZh = identity.fullNameZh.trim() || "（请填写本人姓名）";
  const nameEn = identity.fullNameEn.trim() || "[Applicant Full Name in Passport Order]";
  const paperIdZh = identity.paperId.trim() || "（请填写 Paper ID）";
  const paperIdEn = identity.paperId.trim() || "[Paper ID]";
  const paperTitleZh = identity.paperTitle.trim() || "（请填写录用论文标题）";
  const paperTitleEn = identity.paperTitle.trim() || "[Accepted Paper Title]";
  const advisor = identity.advisorName?.trim() || "（请填写导师姓名）";
  const grant = identity.grantCode?.trim() || "（科研课题经费 / 学院专项 / 自费）";
  const fundingLabelZh = fundingMode === "self" ? "个人自费" : "学校/导师科研经费资助";
  const fundingLabelEn =
    fundingMode === "self" ? "personal and family funds" : "university / advisor research funding";
  const roleLabelMap = {
    undergrad: {
      titlePrefixZh: "本科生",
      enrollmentZh: "全日制在读本科生",
      enrollmentEn: "full-time undergraduate student",
      deptStampZh: "学院/教务处盖章",
      categoryZh: "本科生",
    },
    master: {
      titlePrefixZh: "学生",
      enrollmentZh: "全日制在读硕士研究生",
      enrollmentEn: "full-time master's graduate student",
      deptStampZh: "学院/研究生院盖章",
      categoryZh: "硕士研究生",
    },
    phd: {
      titlePrefixZh: "学生",
      enrollmentZh: "全日制在读博士研究生",
      enrollmentEn: "full-time Ph.D. candidate",
      deptStampZh: "学院/研究生院盖章",
      categoryZh: "博士研究生",
    },
    postdoc_faculty: {
      titlePrefixZh: "青年学者",
      enrollmentZh: "在职博士后/科研人员",
      enrollmentEn: "full-time postdoctoral researcher / faculty member",
      deptStampZh: "学院/人事处盖章",
      categoryZh: "博士后/教职工",
    },
  } as const;
  const roleMeta = roleLabelMap[ctx.role] ?? roleLabelMap.master;

  let docTitle = "";
  let body = "";

  if (kind === "outbound_apply") {
    const isFaculty = ctx.role === "postdoc_faculty";
    docTitle = `${hasRealSchool ? schoolZh : ""}${isFaculty ? "教职工/博士后因公临时出国（境）申请表" : `${roleMeta.titlePrefixZh}出国（境）申请表`}（参考稿）`;
    body = `
      <h1>${escHtml(hasRealSchool ? schoolZh : "________大学")}${isFaculty ? "教职工/博士后因公临时出国（境）申请表" : `${escHtml(roleMeta.titlePrefixZh)}出国（境）申请表`}</h1>
      <div class="sub">通用参考草稿（非官方统一表；若本校国际处/外事系统有本校专用表或线上系统，请优先使用本校原表）</div>
      <table>
        <tr><th>申请人姓名</th><td>${escHtml(nameZh)}</td><th>英文/护照拼音</th><td>${escHtml(nameEn)}</td></tr>
        <tr><th>所在学院与${isFaculty ? "职务/工号" : "专业学号"}</th><td>${isFaculty ? "（请填写所在学院、职称/博士后及工号）" : `（${escHtml(roleMeta.categoryZh)} · 请填写学院、年级及学号）`}</td><th>联系电话</th><td>（请填写本人及紧急联系人电话）</td></tr>
        <tr><th>政治面貌</th><td>${isPartyMember ? "中共党员（短期参会出发前同步向所在党支部提交书面请假报备）" : "（共青团员 / 群众 / 其他）"}</td><th>经费来源</th><td>${escHtml(fundingLabelZh)}（${escHtml(grant)}）</td></tr>
        <tr><th>出访国家/城市</th><td>${escHtml(conf.cityZh)}（${escHtml(conf.cityEn)}）</td><th>拟出访起止日期</th><td>${escHtml(conf.recommendedCheckin)} 至 ${escHtml(conf.recommendedCheckout)}</td></tr>
        <tr><th>参加会议名称</th><td colspan="3">${escHtml(conf.fullName)}（${escHtml(conf.shortName)}），正式会期 ${escHtml(conf.startDate)} 至 ${escHtml(conf.endDate)}</td></tr>
        <tr><th>录用论文与任务</th><td colspan="3">Paper ID：${escHtml(paperIdZh)}；题目：${escHtml(paperTitleZh)}（拟作学术汇报/海报展示）</td></tr>
        <tr><th>拟入住酒店</th><td colspan="3">${escHtml(hotel.name)}（${escHtml(hotel.address)}）</td></tr>
        <tr><th>费用预算明细</th><td colspan="3">
          会议注册费约 ¥${budget.registrationCny.toLocaleString("en-US")}；
          往返交通约 ¥${budget.transportCny.toLocaleString("en-US")}；
          住宿费约 ¥${budget.hotelCny.toLocaleString("en-US")}（每晚折合 ¥${budget.hotelNightlyCny.toLocaleString("en-US")}，国家分城上限参考 ¥${budget.hotelCapCnyPerNight.toLocaleString("en-US")}/晚）；
          签证/保险及当地交通约 ¥${budget.miscCny.toLocaleString("en-US")}；
          当地餐饮与日常估算约 ¥${budget.allowanceCny.toLocaleString("en-US")}；
          <strong>预计总计约 ¥${budget.grandTotalCny.toLocaleString("en-US")}</strong>。
        </td></tr>
        <tr><th>${isFaculty ? "课题组/合作导师意见" : "导师意见"}</th><td colspan="3" class="sign-box">同意按期赴外参加上述国际学术会议并按期返校。<br/><br/>签字：${escHtml(advisor)} &nbsp;&nbsp;&nbsp;&nbsp; 日期：____年__月__日</td></tr>
        <tr><th>${escHtml(roleMeta.deptStampZh)}意见</th><td colspan="3" class="sign-box">负责人签字（盖公章）：________________ &nbsp;&nbsp;&nbsp;&nbsp; 日期：____年__月__日</td></tr>
      </table>
      <div class="note">提示：附件请随表提交大会官方论文录用通知、官方签证邀请函、会议日程与经费来源说明。</div>
    `;
  } else if (kind === "conference_approval") {
    docTitle = `${hasRealSchool ? schoolZh : ""}${roleMeta.titlePrefixZh}外出参加学术会议审批表（参考稿）`;
    body = `
      <h1>${escHtml(hasRealSchool ? schoolZh : "________大学")}${escHtml(roleMeta.titlePrefixZh)}外出参加学术会议审批表</h1>
      <div class="sub">通用参考草稿（若本校教务处/研究生院/人事处已有专用表格或 OA 流程，请优先按本校表格提交）</div>
      <table>
        <tr><th>申请人姓名</th><td>${escHtml(nameZh)}</td><th>学号/工号与类别</th><td>（${escHtml(roleMeta.categoryZh)} · 学号/工号）</td></tr>
        <tr><th>导师/合作导师</th><td>${escHtml(advisor)}</td><th>经费卡号/来源</th><td>${escHtml(grant)}</td></tr>
        <tr><th>会议全称与简称</th><td colspan="3">${escHtml(conf.fullName)}（${escHtml(conf.shortName)}）</td></tr>
        <tr><th>举办地点与场馆</th><td colspan="3">${escHtml(conf.cityZh)} · ${escHtml(conf.venueName)}</td></tr>
        <tr><th>离校与返校日期</th><td>${escHtml(conf.recommendedCheckin)} — ${escHtml(conf.recommendedCheckout)}</td><th>预计总经费</th><td>¥${budget.grandTotalCny.toLocaleString("en-US")}</td></tr>
        <tr><th>宣讲论文信息</th><td colspan="3">${escHtml(paperIdZh)} — ${escHtml(paperTitleZh)}</td></tr>
        <tr><th>本人安全与按期返校承诺</th><td colspan="3">本人承诺遵守外事纪律与当地法律法规，按批准日期出访并按期返校工作/学习，抵离及时向导师与学院报平安。<br/>申请人签字：________________ &nbsp;&nbsp; 日期：____年__月__日</td></tr>
        <tr><th>导师/部门审核意见</th><td colspan="3" class="sign-box">签字：________________ &nbsp;&nbsp; 日期：____年__月__日</td></tr>
        <tr><th>学院分管领导审核</th><td colspan="3" class="sign-box">签字（盖章）：________________ &nbsp;&nbsp; 日期：____年__月__日</td></tr>
      </table>
    `;
  } else if (ctx.role === "postdoc_faculty") {
    docTitle = `${hasRealSchool ? schoolZh : ""}中英文在职与准假证明（签证用参考稿）`;
    body = `
      <h1>在职及因公出访准假证明</h1>
      <div class="sub">${escHtml(schoolZh)}（通用排版参考稿，打印前请替换为本校抬头纸或优先使用本校人事处/学院正式英文在职证明）</div>
      <p>兹证明 <strong>${escHtml(nameZh)}</strong>（护照号：________________，工号：________________）系我校${escHtml(roleMeta.enrollmentZh)}。现因本人学术论文（${escHtml(paperIdZh)}）被国际学术会议 <strong>${escHtml(conf.shortName)}</strong> 录用，学校批准其于 <strong>${escHtml(conf.recommendedCheckin)} 至 ${escHtml(conf.recommendedCheckout)}</strong> 赴 ${escHtml(conf.cityZh)} 参加学术会议并进行论文交流。</p>
      <p>会议结束后，其将按期返回中国并继续在我校履职从事教学科研工作，我校为其保留职位与薪酬待遇。相关差旅及参会费用由 ${escHtml(fundingLabelZh)} 承担。</p>
      <p>特此证明。</p>
      <p style="text-align:right;">${escHtml(schoolZh)}（${escHtml(roleMeta.deptStampZh)}）<br/>日期：____年__月__日</p>
      <hr />
      <h1>CERTIFICATE OF EMPLOYMENT &amp; ACADEMIC LEAVE</h1>
      <div class="sub">${escHtml(schoolEn)}</div>
      <p>To Whom It May Concern,</p>
      <p>This is to certify that <strong>${escHtml(nameEn)}</strong> (Passport No.: ________________, Staff/Postdoc ID: ________________) is employed as a ${escHtml(roleMeta.enrollmentEn)} at ${escHtml(schoolEn)}, China.</p>
      <p>Their research paper (${escHtml(paperIdEn)}: "${escHtml(paperTitleEn)}") has been officially accepted to <strong>${escHtml(conf.fullName)} (${escHtml(conf.shortName)})</strong>, held in ${escHtml(conf.cityEn)} from ${escHtml(conf.startDate)} to ${escHtml(conf.endDate)}. Our institution has approved their academic leave from <strong>${escHtml(conf.recommendedCheckin)} to ${escHtml(conf.recommendedCheckout)}</strong> to attend and present at the conference. All related travel and attendance expenses are covered by ${escHtml(fundingLabelEn)}.</p>
      <p>Upon conclusion of the conference, they will return to China immediately to resume their full-time research and academic duties, and their position at our institution is fully guaranteed during this period.</p>
      <p style="text-align:right;">Authorized Signature &amp; Official Stamp<br/>${escHtml(schoolEn)}<br/>Date: ____ / ____ / ________</p>
    `;
  } else {
    docTitle = `${hasRealSchool ? schoolZh : ""}中英文在读与准假证明（签证用参考稿）`;
    body = `
      <h1>在读及准假证明</h1>
      <div class="sub">${escHtml(schoolZh)}（通用排版参考稿，打印前请替换为本校抬头纸或优先使用本校自助机/学院模板）</div>
      <p>兹证明 <strong>${escHtml(nameZh)}</strong>（护照号：________________，学号：________________）系我校${escHtml(roleMeta.enrollmentZh)}。现因本人学术论文（${escHtml(paperIdZh)}）被国际学术会议 <strong>${escHtml(conf.shortName)}</strong> 录用，学校同意其于 <strong>${escHtml(conf.recommendedCheckin)} 至 ${escHtml(conf.recommendedCheckout)}</strong> 赴 ${escHtml(conf.cityZh)} 参加学术会议并进行论文交流。</p>
      <p>会议结束后，该生将按期返回中国并在我校继续完成全日制学业，我校为其保留学籍。相关差旅及参会费用由 ${escHtml(fundingLabelZh)} 承担。</p>
      <p>特此证明。</p>
      <p style="text-align:right;">${escHtml(schoolZh)}（${escHtml(roleMeta.deptStampZh)}）<br/>日期：____年__月__日</p>
      <hr />
      <h1>CERTIFICATE OF ENROLLMENT &amp; LEAVE PERMISSION</h1>
      <div class="sub">${escHtml(schoolEn)}</div>
      <p>To Whom It May Concern,</p>
      <p>This is to certify that <strong>${escHtml(nameEn)}</strong> (Passport No.: ________________, Student ID: ________________) is a ${escHtml(roleMeta.enrollmentEn)} enrolled at ${escHtml(schoolEn)}, China.</p>
      <p>Their research paper (${escHtml(paperIdEn)}: "${escHtml(paperTitleEn)}") has been officially accepted to <strong>${escHtml(conf.fullName)} (${escHtml(conf.shortName)})</strong>, held in ${escHtml(conf.cityEn)} from ${escHtml(conf.startDate)} to ${escHtml(conf.endDate)}. Our institution has approved their academic leave from <strong>${escHtml(conf.recommendedCheckin)} to ${escHtml(conf.recommendedCheckout)}</strong> to attend and present at the conference. All related travel and attendance expenses are covered by ${escHtml(fundingLabelEn)}.</p>
      <p>Upon conclusion of the conference, the student is expected to return to China immediately to resume their full-time degree program, and their student status is fully maintained during this period.</p>
      <p style="text-align:right;">Authorized Signature &amp; Official Stamp<br/>${escHtml(schoolEn)}<br/>Date: ____ / ____ / ________</p>
    `;
  }

  const html = buildWordHtml(docTitle, body);
  const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const meta = getSchoolFormCatalog(ctx.role).find((x) => x.kind === kind);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${meta?.code || "01"}-${schoolShort}-${meta?.filenameSuffix || "参考稿"}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
