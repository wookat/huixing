import type { ConferencePlaybook, CountryCode } from "./types";

export type VisaDocTier = "official_mandatory" | "recommended_support";

export interface HardcoreVisaDocGroup {
  id: string;
  tier: VisaDocTier;
  /** 官方表号或法定条款名称，例如 IMM 5257 / DS-160 / EU Harmonised List */
  officialCode?: string;
  titleZh: string;
  detailZh: string;
  sourceRefZh: string;
  sourceUrl?: string;
  cautionZh?: string;
  /** @deprecated 保留向后兼容，等价于 tier === "official_mandatory" */
  critical?: boolean;
}

export interface VisaTimelineNode {
  id: string;
  stepLabel: string;
  badgeText: string;
  badgeTone: "brand" | "warn" | "ok" | "neutral";
  bodyZh: string;
  highlightsZh: string[];
}

export interface VisaWindowPlaybook {
  countryCode: CountryCode;
  isVisaFreeOrDomestic: boolean;
  cycleSummaryZh: string;
  deadlineHintZh: string;
  fileRuleZh: string;
  officialPortalLabel: string;
  officialPortalUrl: string;
  officialChecklistSourceZh: string;
  officialChecklistUrl: string;
  hardcoreDocs: HardcoreVisaDocGroup[];
  timelineNodes: VisaTimelineNode[];
  approvalBranchZh: string;
  lossCutBranchZh: string;
  vfsCentersHintZh: string;
}

const SCHENGEN_CODES = new Set<CountryCode>([
  "AT", "DE", "FR", "IT", "ES", "NL", "CH", "BE", "PT", "SE", "DK", "FI", "CZ", "PL", "GR",
  "HU", "HR", "NO", "IS", "EE", "RO", "LT", "LU", "SI", "SK", "MT",
]);

function schengenVendorNote(cc: CountryCode): { vendorZh: string; portalUrl: string; portalLabel: string } {
  if (cc === "FR") {
    return {
      vendorZh: "法国申根签由 TLScontact（中智签证）受理",
      portalUrl: "https://france-visas.gouv.fr/",
      portalLabel: "France-Visas 法国官方签证门户",
    };
  }
  if (cc === "NL") {
    return {
      vendorZh: "荷兰申根签由 TLScontact（中智签证）受理",
      portalUrl: "https://www.netherlandsworldwide.nl/visa-the-netherlands",
      portalLabel: "Netherlands Worldwide 荷兰官方签证门户",
    };
  }
  if (cc === "ES") {
    return {
      vendorZh: "西班牙申根签由 BLS International 受理",
      portalUrl: "https://china.blsspainvisa.com/",
      portalLabel: "BLS 西班牙驻华签证中心官网",
    };
  }
  if (cc === "DE") {
    return {
      vendorZh: "德国申根签由 VFS Global 受理（须先填 VIDEX 表）",
      portalUrl: "https://videx.diplo.de/",
      portalLabel: "德国外交部 VIDEX 官方网申表",
    };
  }
  if (cc === "IT") {
    return {
      vendorZh: "意大利申根签由 VFS Global 受理",
      portalUrl: "https://visa.vfsglobal.com/chn/en/ita/",
      portalLabel: "VFS 意大利驻华签证中心官网",
    };
  }
  if (cc === "AT") {
    return {
      vendorZh: "奥地利申根签由 VFS Global 受理",
      portalUrl: "https://visa.vfsglobal.com/chn/en/aut/",
      portalLabel: "VFS 奥地利驻华签证中心官网",
    };
  }
  return {
    vendorZh: "申根签按主办国驻华使领馆指定签证中心（VFS Global / TLScontact / BLS）预约递交",
    portalUrl: "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy_en",
    portalLabel: "欧盟官方申根签证政策门户",
  };
}

export function resolveVisaWindowPlaybook(
  conference: ConferencePlaybook,
  consulateDistrictNameZh?: string
): VisaWindowPlaybook {
  const cc = conference.countryCode;

  if (cc === "CN") {
    return {
      countryCode: "CN",
      isVisaFreeOrDomestic: true,
      cycleSummaryZh: "中国内地办会 · 无需签证",
      deadlineHintZh: "出发前完成校内出差审批即可",
      fileRuleZh: "仅需居民身份证、学生证/校园卡与学校出差审批单，无需外事签证材料。",
      officialPortalLabel: "大会官网注册入口",
      officialPortalUrl: conference.officialUrl || "https://ccf.org.cn",
      officialChecklistSourceZh: "国内学术会议常规报销与参会要求",
      officialChecklistUrl: conference.officialUrl || "https://ccf.org.cn",
      hardcoreDocs: [
        {
          id: "cn-id",
          tier: "official_mandatory",
          critical: true,
          titleZh: "居民身份证 + 学生证 / 校园卡",
          detailZh: "12306 高铁乘车、酒店实名入住及学生注册资格核验必需。",
          sourceRefZh: "大会报到与国内差旅要求",
        },
        {
          id: "cn-conf",
          tier: "official_mandatory",
          critical: true,
          titleZh: "论文录用通知 + 注册缴费电子发票",
          detailZh: "核对学校开票抬头与纳税人识别号，保存官方录用邮件与电子发票。",
          sourceRefZh: "高校财务报销基本要求",
        },
      ],
      timelineNodes: [
        {
          id: "cn-1",
          stepLabel: "节点 1 · 会议注册与校内出差审批",
          badgeText: "免签证",
          badgeTone: "ok",
          bodyZh: "国内举办的国际学术会议无需护照或签证，完成早鸟注册与学校国内出差申请后可直接进入定票与选房。",
          highlightsZh: ["确认酒店支持免费取消并能开具规范发票", "核对 12306 高铁车次或国内航班时刻"],
        },
      ],
      approvalBranchZh: "无需等签，直接进入「3. 定票与路线」锁定高铁/机票与酒店。",
      lossCutBranchZh: "若行程临时变动，在酒店免费取消截止日前退房，高铁按 12306 梯次退票规则办理。",
      vfsCentersHintZh: "国内会议无需前往签证中心或使领馆。",
    };
  }

  if (cc === "HK" || cc === "MO") {
    const isMo = cc === "MO";
    const placeZh = isMo ? "中国澳门" : "中国香港";
    return {
      countryCode: cc,
      isVisaFreeOrDomestic: false,
      cycleSummaryZh: "往来港澳通行证及签注：公安出入境常规 7 个工作日（因公签注须提前 3–4 周走校港澳台办）",
      deadlineHintZh: `建议至少提前 4 周启动校内因公赴${isMo ? "澳" : "港"}审批与通行证签注办理`,
      fileRuleZh: "公费报销须遵循本校港澳台办要求（通常须办理因公往来港澳通行证及对应签注，勿未经审批用个人旅游签注报销）。",
      officialPortalLabel: isMo ? "澳门特区政府门户" : "香港入境事务处访客许可指引",
      officialPortalUrl: isMo
        ? "https://www.gov.mo/"
        : "https://www.immd.gov.hk/eng/services/visas/permissible-activities.html",
      officialChecklistSourceZh: "国家移民管理局 (nia.gov.cn) & 香港入境事务处 (immd.gov.hk)",
      officialChecklistUrl: "https://www.nia.gov.cn/",
      hardcoreDocs: [
        {
          id: "hkmo-permit",
          tier: "official_mandatory",
          critical: true,
          officialCode: "往来港澳通行证",
          titleZh: `有效《往来港澳通行证》及赴${isMo ? "澳" : "港"}有效签注`,
          detailZh: `因公出访经高校港澳台办/省外办办理《因公往来港澳通行证》及任务签注；因私渠道在当地公安出入境大厅凭会议官方邀请函申请「其他」类学术交流签注、商务签注或人才签注（符合条件者）。`,
          sourceRefZh: "国家移民管理局 nia.gov.cn",
          sourceUrl: "https://www.nia.gov.cn/",
          cautionZh: "香港入境处官网明确：访客可无偿参加短期研讨会/学术会议并作演讲或论文汇报，但不得受雇取酬（报销差旅食宿不视为受酬）。",
        },
        {
          id: "hkmo-inv",
          tier: "official_mandatory",
          critical: true,
          titleZh: "会议官方邀请函 + 论文录用通知 + 校内批件",
          detailZh: "申办因公/学术签注及过关抽查时需出示官方邀请函、会议日程与学校同意赴港澳批件。",
          sourceRefZh: "高校港澳台办 & 入境核验实务",
        },
        {
          id: "hkmo-book",
          tier: "recommended_support",
          titleZh: "往返高铁/机票行程单 + 酒店确认单",
          detailZh: "过关及财务核销需保留入境标签小白条（Landing Slip）、交通票据与住宿水单。",
          sourceRefZh: "入境查验与高校报销实务",
        },
      ],
      timelineNodes: [
        {
          id: "hkmo-1",
          stepLabel: `节点 1 · 提交校内赴${isMo ? "澳" : "港"}审批（会前 4–6 周）`,
          badgeText: "校内批件先行",
          badgeTone: "warn",
          bodyZh: `向本校港澳台事务办公室提交${conference.shortName}邀请函、论文录用通知与经费来源，确认走因公通行证还是因私备案签注。`,
          highlightsZh: ["先确认学校财务处是否要求因公通行证才予报销", "核对通行证剩余有效期是否覆盖行程"],
        },
        {
          id: "hkmo-2",
          stepLabel: "节点 2 · 办理通行证与签注（约 7 个工作日）",
          badgeText: "就近出入境大厅 / 省外办",
          badgeTone: "brand",
          bodyZh: "因公渠道由校外事/港澳台办报省市外办出证；因私渠道在当地公安出入境办证大厅递交（或部分签注支持智能签注机办理）。",
          highlightsZh: ["取证后核对签注有效期与停留天数（常规 7–14 天）", "保存纸质/电子邀请函备口岸抽查"],
        },
      ],
      approvalBranchZh: `拿到有效通行证与赴${isMo ? "澳" : "港"}签注后，直接进入「3. 定票与路线」预订高铁/航班与酒店。`,
      lossCutBranchZh: "如因校内批件延误未能按期出行，在免费取消截止日前取消酒店并按规则退改车票。",
      vfsCentersHintZh: `赴${placeZh}无需驻华外国领馆，请前往学校所在地市公安局出入境接待大厅（或经本校港澳台办走省外办因公通道）。`,
    };
  }

  if (cc === "SG" || cc === "TH" || cc === "MY" || cc === "AE" || cc === "MA" || cc === "BR") {
    const isSg = cc === "SG";
    const isBr = cc === "BR";
    return {
      countryCode: cc,
      isVisaFreeOrDomestic: true,
      cycleSummaryZh: isBr
        ? "中国普通护照赴巴西免签 30 天（官方延至 2028-12-31）"
        : "中国普通护照免签入境（常规 30 天内）",
      deadlineHintZh: isSg
        ? "抵新前 3 天（72 小时内）在 ICA 官网免费填报 SGAC 电子入境卡"
        : isBr
          ? "30 天内短期学术会议/商务免签（不可延期）；转机请避开须过境签的美国机场"
          : "出发前核对护照剩余有效期 ≥ 6 个月，并提前办妥校内因公审批",
      fileRuleZh: isBr
        ? "免贴纸签（停留 ≤ 30 天且不可延期），但入境须备齐纸质邀请函、酒店预订单与往返机票；公费参会仍须先过校内因公审批。"
        : "免使领馆贴纸签，但入境须备纸质邀请函、免费取消酒店单与往返机票，公费参会仍须完成校内审批。",
      officialPortalLabel: isSg
        ? "ICA 新加坡电子入境卡 (SGAC) 官网"
        : isBr
          ? "巴西外交部 (gov.br/mre) 领事门户"
          : "中国领事服务网免签核验",
      officialPortalUrl: isSg
        ? "https://eservices.ica.gov.sg/sgarrivalcard/"
        : isBr
          ? "https://www.gov.br/mre/en"
          : "https://cs.mfa.gov.cn/",
      officialChecklistSourceZh: isSg
        ? "新加坡移民与关卡局 (ica.gov.sg)"
        : isBr
          ? "巴西外交部 (gov.br/mre)"
          : "中国领事服务网 (cs.mfa.gov.cn)",
      officialChecklistUrl: isSg
        ? "https://www.ica.gov.sg/enter-transit-depart/entering-singapore"
        : isBr
          ? "https://www.gov.br/mre/en"
          : "https://cs.mfa.gov.cn/",
      hardcoreDocs: [
        {
          id: "vf-pass",
          tier: "official_mandatory",
          critical: true,
          titleZh: "有效期 ≥ 6 个月的中国普通护照",
          detailZh: "核对护照有效期在计划离境日后仍余至少 6 个月，且至少有 2 页空白页。",
          sourceRefZh: "目的国边检法定入境条件",
        },
        {
          id: "vf-conf",
          tier: "official_mandatory",
          critical: true,
          titleZh: "大会官方邀请函 + 论文录用通知打印件",
          detailZh: "边检核查短期学术访问真实目的时出示，明确会议日期与非受雇性质。",
          sourceRefZh: "目的国边检抽查要求",
        },
        {
          id: "vf-booking",
          tier: "official_mandatory",
          critical: true,
          titleZh: "已确认往返机票行程单 + 酒店确认单",
          detailZh: "入境官员常核对明确离境日期、住宿地址及境外医疗险凭证。",
          sourceRefZh: "免签入境边检标准",
        },
        ...(isSg
          ? [
              {
                id: "vf-sgac",
                tier: "official_mandatory" as const,
                critical: true,
                officialCode: "SGAC",
                titleZh: "新加坡电子入境卡（SG Arrival Card）免费申报回执",
                detailZh: "须在抵达新加坡前 3 天内通过 ICA 官方网站或 MyICA App 免费提交。",
                sourceRefZh: "新加坡 ICA 官网",
                sourceUrl: "https://eservices.ica.gov.sg/sgarrivalcard/",
                cautionZh: "SGAC 完全免费，切勿在第三方收费钓鱼网站付费代填。",
              },
            ]
          : []),
      ],
      timelineNodes: [
        {
          id: "vf-1",
          stepLabel: "节点 1 · 核验护照有效期与校内因公审批",
          badgeText: "免签入境",
          badgeTone: "ok",
          bodyZh: "免办驻华使领馆贴纸签，但公费报销仍要求先获得本校外事/研院因公出国批件再出发。",
          highlightsZh: ["护照有效期 ≥ 6 个月", "保留大会注册 Paid Invoice 电子收据"],
        },
        {
          id: "vf-2",
          stepLabel: isSg ? "节点 2 · 抵新前 3 天内提交免费 SGAC" : "节点 2 · 出发前核验电子入境卡与转机政策",
          badgeText: "出发前 3 天",
          badgeTone: "brand",
          bodyZh: isSg
            ? "在 ICA 官网免费提交 SG Arrival Card 并保存邮件回执 PDF 离线备用。"
            : isBr
              ? "核对所选转机国免过境签要求（优先经马德里/迪拜/多哈中转，避开须美签的美国中转），打印邀请函与酒店单随身带。"
              : "出发前 3 天核查目的国电子入境卡要求并打印全部备查材料。",
          highlightsZh: ["随身携带纸质邀请函、酒店确认单与返程机票单"],
        },
      ],
      approvalBranchZh: "免签无需等签，校内审批通过后即可直接前往「3. 定票与路线」出票。",
      lossCutBranchZh: "若校内审批或行程有变，在免费取消截止日前取消酒店与可退境外险。",
      vfsCentersHintZh: "免签目的地无需赴签证中心递签或录指纹。",
    };
  }

  if (cc === "CA") {
    const isAaai = conference.id === "aaai-2027";
    return {
      countryCode: "CA",
      isVisaFreeOrDomestic: false,
      cycleSummaryZh: "IRCC 线上审理 + VFS 录指纹 + 寄护照贴签（常规共需 4 – 7 周）",
      deadlineHintZh: isAaai
        ? "递签拿到 V3 开头 VAN 后须于 2027-01-10 前上报 AAAI；并预留 2027 春节快递停运缓冲（护照回手死线 2027-02-04）"
        : "建议不晚于会前 7–8 周完成 IRCC 网申并尽快预约 VFS 采指纹",
      fileRuleZh: isAaai
        ? "铁律：AAAI-27 官方 IRCC Info-Letter 明确指示走 IRCC Secure Account（GCKey），不要误走新版 IRCC Portal！IMM 5257 须在桌面版 Adobe Acrobat Reader 填完点 Validate 生成条码（切勿压平），单栏保守 ≤ 4,000,000 Bytes（禁 .zip）；出签前切勿购买不可退机票。"
        : "IRCC 官方以你在门户内回答问卷后生成的个人 Document Checklist 为最终法律清单；IRCC Secure Account（GCKey）单栏严格 ≤ 4 MB（保守 4,000,000 Bytes，禁 .zip）；出签前切勿购买不可退机票。",
      officialPortalLabel: "IRCC 加拿大官方网申门户 (canada.ca)",
      officialPortalUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/business.html",
      officialChecklistSourceZh: "加拿大移民、难民及公民部 IRCC (canada.ca)",
      officialChecklistUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/apply-visitor-visa.html",
      hardcoreDocs: [
        {
          id: "ca-forms",
          tier: "official_mandatory",
          critical: true,
          officialCode: "IMM 5257 / 5645 or 5707 / 0104",
          titleZh: "官方申请表 IMM 5257 + 家庭信息表（5645/5707 二选一）+ 教育就业表 IMM 0104",
          detailZh:
            "IMM 5257 必须用桌面版 Adobe Acrobat Reader 打开填报并点 Validate 生成条码页（切勿用浏览器/Mac 预览或 Print-to-PDF 压平）；家庭信息表按本人 IRCC 清单提交 5645 或 5707 其中之一（无配偶/无子女声明须按实签字）；中国大陆申请常附 IMM 0104（原 5884E）逐月衔接教育、实习与出入境史。",
          sourceRefZh: "IRCC 官方必交表单 & AAAI-27 IRCC Info-Letter (canada.ca)",
          sourceUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/apply-visitor-visa.html",
          cautionZh: isAaai
            ? "关键防错：走 IRCC Secure Account（GCKey），问卷目的选 Other；IMM 5257 的 DETAILS OF VISIT TO CANADA 必须填 1a) Purpose = Other、1b) Other = 27AAAI（仅写在解释信不能替代 1b 栏！）。"
            : "确认会议是否获 IRCC 备案 Special Event Code，如有务必按官方 IRCC Info-Letter 走对应通道并在 1b 栏准确填入活动码。",
        },
        {
          id: "ca-passport",
          tier: "official_mandatory",
          critical: true,
          titleZh: "有效护照非空白页彩色扫描件 + 近 6 个月无修图白底电子照",
          detailZh: "护照仅需彩色扫描信息页 + 全部有签证/出入境章的非空白页合并为 < 4 MB 单 PDF（勿扫整本空白页，十年出入境史可在「移民局 12367」小程序精准查核）；电子照须 6 个月内无美颜/无 AI 精修原图。",
          sourceRefZh: "IRCC 官方身份材料要求 (canada.ca)",
        },
        {
          id: "ca-conf",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Purpose of Travel",
          titleZh: "大会官方签证邀请函 + 注册 3 件套（Paid Invoice / 含图邮件 PDF / 摘要）+ 录用通知",
          detailZh: isAaai
            ? "合并 AAAI 官方签证邀请函（含 27AAAI 与会期场馆）、Paid Invoice、注册确认邮件打印 PDF（打印前必点「显示图片」出 Logo 与 QR Ticket）、注册系统摘要页、录用邮件与去匿名论文首页。"
            : `合并 ${conference.shortName} 官方签证邀请函、Paid Receipt 注册缴费收据、录用通知与论文首页（证明纯短期学术交流，不进入加拿大劳动力市场）。`,
          sourceRefZh: "IRCC Business Visitor 官方清单 (canada.ca)",
          cautionZh: "严禁 PS 或篡改任何官方邀请函（AAAI 会向 IRCC 报送注册与 VAN 名单，私改即虚假陈述）；信息有误须走大会官方渠道重开。",
        },
        {
          id: "ca-funds",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Proof of Financial Support",
          titleZh: "分层资金证明（去敏导师/学校资助函 + 无打开密码银行流水 + 父母补充资助与资金链）",
          detailZh: "建议采用「学校/课题组覆盖核心学术差旅 + 本人活期流水与父母资产提供补充兜底」清晰分层；银行流水必须导出「无打开密码」PDF；若涉及理财赎回转存定期或大额入账，附《资金链与防重复计算说明》；全日制学生无个人社保/个税如实写明即可，切勿冒用父母税单。",
          sourceRefZh: "IRCC Financial Support 官方要求 (canada.ca)",
        },
        {
          id: "ca-biometrics",
          tier: "official_mandatory",
          critical: true,
          officialCode: "BIL Biometrics",
          titleZh: "生物识别采集（切勿被初期「Biometrics: Not applicable」误导！）",
          detailZh: "在线缴费 CAD $185（签证费 $100 + 指纹费 $85）后账户初期常短暂显示 Biometrics: Not applicable，这绝不代表免指纹！通常 1–3 天内下发 BIL（30 天有效），须本人携带护照原件、BIL、预约信与同意书赴全国 11 城任一 VFS 录指纹（未录指纹前 IRCC 不会开始实质审理）。",
          sourceRefZh: "IRCC Biometrics & VFS Global (vfsglobal.ca)",
          sourceUrl: "https://visa.vfsglobal.com/chn/en/can/",
        },
        {
          id: "ca-ties-study",
          tier: "recommended_support",
          officialCode: "Proof of Ties",
          titleZh: "在读/在职准假证明 + 学信网英文学籍报告 + 官方双语成绩单 + 有效户籍证明",
          detailZh: "IRCC 审理重点核查归国约束力：高校盖章中英文在读准假信 + 学信网英文报告 + 官方中英文成绩单（如有导师姓名更佳）+ 有效集体户籍证明（过期户口迁移证不可代替，上海等城市可用「随申办」电子户籍证明）；只读权限 PDF 切勿去保护。",
          sourceRefZh: "IRCC 审理评估标准 · 高校本硕博实务核验",
        },
        {
          id: "ca-cil-itinerary",
          tier: "recommended_support",
          officialCode: "Client Information",
          titleZh: "归国约束力说明信 (Client Information Letter) + 未出票英文行程单 + 免费取消酒店单",
          detailZh: "可在下方直接生成 Word/PDF 合并上传至 Client Information 栏；行程单对未购机票一律标注 Proposed / Planned (Unbooked)；单人递签的免费取消酒店单尽量只填本人护照拼音。",
          sourceRefZh: "IRCC Client Information 补充材料实务",
          cautionZh: "IRCC 明确不要求提前购买不可退机票，切勿把未购航班写成 Booked/Confirmed。",
        },
      ],
      timelineNodes: [
        {
          id: "ca-n1",
          stepLabel: "节点 1 · IRCC Secure Account 提交网申、本地预检与缴费（CAD $185）",
          badgeText: isAaai ? "GCKey · 1b 填 27AAAI" : "IRCC Secure Account",
          badgeTone: "brand",
          bodyZh: isAaai
            ? "按 AAAI-27 官方 IRCC Info-Letter 登录 IRCC Secure Account（GCKey，切勿走错到新版 Portal）；IMM 5257 桌面 Adobe 点 Validate 后选 1a=Other / 1b=27AAAI；上传前先用上方「纯本地预检器」查清 ≤ 4,000,000 B、无打开密码、无压平；缴 CAD $185 后立即存齐 5 大凭证并上报 VAN！"
            : "在 canada.ca 完成在线填报，上传前用上方本地预检器确认单栏 ≤ 4,000,000 B 且无打开密码；外币卡缴 CAD $185（签证 $100 + 指纹 $85）后立刻保存缴费回执、Submission Confirmation 与申请编号（VAN）。",
          highlightsZh: [
            "单栏文件严格 ≤ 4,000,000 Bytes（禁 .zip），IMM 5257 切勿打印压平",
            isAaai
              ? "递交当天即拿到 V3 开头 VAN，务必于 2027-01-10 前填报 AAAI Wufoo 表单并截图存档"
              : "保存官方缴费回执、Submission Confirmation、VAN 与后续 UCI",
          ],
        },
        {
          id: "ca-n2",
          stepLabel: "节点 2 · 紧盯 BIL 下发并赴就近 VFS 录指纹（递签后 1–3 天）",
          badgeText: "未录指纹不启动审理",
          badgeTone: "warn",
          bodyZh: "切勿被刚交完显示的「Biometrics: Not applicable」迷惑！每天登录 IRCC Messages 查收 BIL（30 天有效），收到当天按右侧地图选择全国 11 城最近一家 VFS 现场录指纹（不限户籍）。",
          highlightsZh: [
            "必带：护照原件+首页复印件、BIL 打印件、VFS 预约信、服务同意书",
            "录完务必保管好 ICR 收据与护照背面条码贴纸（后续寄护照贴签必需），同时记录下发的 UCI",
          ],
        },
        {
          id: "ca-n3",
          stepLabel: "节点 3 · 等待审理、收到 OPR 后寄护照贴签（约 3 – 5 周）",
          badgeText: "出签前勿买不可退机票",
          badgeTone: "neutral",
          bodyZh: "在 IRCC 账户跟踪审理状态；收到 Original Passport Request (OPR) 后将护照 + OPR + ICR 收据寄往「录指纹同一家 VFS 中心」贴签（约 1–2 周寄回）。",
          highlightsZh: [
            "如临近会前 3 周仍无进展，可通过 IRCC Webform 附官方邀请函与注册收据申请加急备注",
            "务必留意免费取消酒店截止日与大会注册退费死线",
          ],
        },
      ],
      approvalBranchZh: "收到 OPR 贴签信并完成护照贴签核对无误后，立即进入「3. 定票与路线」实付买机票并锁房。",
      lossCutBranchZh: "若临近免费取消截止日仍未下签或拒签：先在截止日前免费取消酒店与可退险，再在大会注册退费死线前发邮件申请退注册费。",
      vfsCentersHintZh: "全国 11 个官方加拿大 VFS 签证中心（北京/上海/广州/成都/重庆/杭州/济南/昆明/南京/沈阳/武汉）均支持跨省就近录指纹；右侧地图已标注全部官方精确地址。",
    };
  }

  if (cc === "US") {
    return {
      countryCode: "US",
      isVisaFreeOrDomestic: false,
      cycleSummaryZh: "面签常规 1–2 周；AI/CS/理工科 221(g) 行政审查常达 3–8 周",
      deadlineHintZh: "录用当天立即填 DS-160 并预约面签位，务必为 221(g) Check 预留充足缓冲",
      fileRuleZh: "面签全程携带原件与纸质材料（禁止带手机、蓝牙耳机与大背包入馆），建议用透明拉链文件袋分类装好。",
      officialPortalLabel: "CEAC DS-160 官方填报入口 (ceac.state.gov)",
      officialPortalUrl: "https://ceac.state.gov/genniv/",
      officialChecklistSourceZh: "美国国务院 (travel.state.gov) & 美国驻华使领馆 (china.usembassy-china.org.cn)",
      officialChecklistUrl: "https://china.usembassy-china.org.cn/visas/",
      hardcoreDocs: [
        {
          id: "us-ds160",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Form DS-160",
          titleZh: "DS-160 确认页（带条形码）+ 面签预约单 + 有效护照 + 51×51mm 白底彩照",
          detailZh: "在 ceac.state.gov 准确填报教育科研与出行史，缴 MRV 费（USD $185）并在 ustraveldocs.com 锁定面签位，纸质打印确认页。",
          sourceRefZh: "美国国务院 & 美驻华使领馆官网",
          sourceUrl: "https://ceac.state.gov/genniv/",
        },
        {
          id: "us-inv",
          tier: "official_mandatory",
          critical: true,
          officialCode: "B-1 Purpose Proof",
          titleZh: "会议官方签证邀请函 + 论文录用通知 + 注册缴费确认单",
          detailZh: "明确参会性质为短期学术宣讲（B-1 Business/Conference），与 DS-160 填写的日期与联系人一致。",
          sourceRefZh: "travel.state.gov B-1 Visitor 官方要求",
        },
        {
          id: "us-cv-stem",
          tier: "recommended_support",
          officialCode: "221(g) STEM Pack",
          titleZh: "英文学术 CV + 导师官网公开简历 + 论文摘要与发表列表（理工科防 Check 关键）",
          detailZh: "AI/CS/电子/自动化等本硕博面签几乎必查；使用清晰公开的基础算法表述，提前备好纸质版及同内容电子 PDF（遇 221(g) 可第一时间邮件补交）。",
          sourceRefZh: "美驻华使领馆 221(g) 行政审查实务",
          cautionZh: "不要在 CV 中使用模糊缩略词，导师姓名、单位与公开主页链接保持完全一致。",
        },
        {
          id: "us-study-funds",
          tier: "recommended_support",
          titleZh: "中英文在读/在职与准假资助证明 + 近 6 个月银行流水 + 英文行程表",
          detailZh: "证明费用承担方（课题组经费或本人/家庭承担）以及国内在读学籍/职位等明确回国约束力。",
          sourceRefZh: "美签非移民倾向核验实务",
        },
      ],
      timelineNodes: [
        {
          id: "us-n1",
          stepLabel: "节点 1 · 填报 DS-160、缴 MRV 费并预约美领馆面签",
          badgeText: "录用当天即抢号",
          badgeTone: "warn",
          bodyZh: `在 ceac.state.gov 填写 DS-160 后，于 ustraveldocs.com 缴约 USD $185 并预约美驻华 5 馆（北京/上海/广州/沈阳/武汉）最早面签位；美签支持合法跨领区就近或择早预约。`,
          highlightsZh: ["护照有效期须 ≥ 6 个月", "留存缴费收据号与预约确认单 PDF"],
        },
        {
          id: "us-n2",
          stepLabel: "节点 2 · 携带纸质材料包赴使领馆现场面谈",
          badgeText: "禁带电子设备入馆",
          badgeTone: "brand",
          bodyZh: `按右侧地图前往所预约使领馆（当前参考：${consulateDistrictNameZh || "就近驻华美领馆"}），仅用透明文件袋携带全部纸质材料，简短如实回答学术参会目的。`,
          highlightsZh: ["随身带齐邀请函、英文 CV、导师简历与资助信", "若当场收到 221(g) 补料单，按指示邮件速传电子版 CV 与摘要"],
        },
        {
          id: "us-n3",
          stepLabel: "节点 3 · 跟踪 CEAC 状态至 Issued 与取护照",
          badgeText: "Issued 前勿买不可退机票",
          badgeTone: "neutral",
          bodyZh: "在 ceac.state.gov/CEACStatTracker 查询签证状态，待转为 Issued 后约 3–5 个工作日经中信银行网点自取或 EMS 寄回。",
          highlightsZh: ["如获批 10 年期 B1/B2 签证，出发前须在 evus.gov 完成 EVUS 登记"],
        },
      ],
      approvalBranchZh: "CEAC 显示 Issued 并拿回贴签护照后，立即前往「3. 定票与路线」实付购买机票并锁房。",
      lossCutBranchZh: "若临近会期仍处于 221(g) Administrative Processing：先免费取消酒店与可退险，并联系大会申请转为线上展示或退还注册费。",
      vfsCentersHintZh: `美国驻华 5 处官方签证面谈点（北京使馆 / 上海 / 广州 / 沈阳 / 武汉总领馆）均支持合法跨领区择早预约；右侧地图已标注精确地址与交通路线。`,
    };
  }

  if (cc === "GB") {
    return {
      countryCode: "GB",
      isVisaFreeOrDomestic: false,
      cycleSummaryZh: "UKVI 标准审理 15 个工作日（约 3 周，另加 VFS 预约与寄返）",
      deadlineHintZh: "建议不晚于会前 6–8 周完成 GOV.UK 网申并预约 VFS 采指纹（可选 5 工作日加急服务）",
      fileRuleZh: "依据 GOV.UK 官方指南：所有非英文材料须附正规英文翻译件（含译者声明、日期、签名与联系方式）；GOV.UK 明确建议出签前不要提交已付款机票或酒店单。",
      officialPortalLabel: "GOV.UK 标准访客签官方入口 (gov.uk)",
      officialPortalUrl: "https://www.gov.uk/standard-visitor",
      officialChecklistSourceZh: "英国政府内政部 UKVI (gov.uk/government/publications/visitor-visa-guide-to-supporting-documents)",
      officialChecklistUrl: "https://www.gov.uk/government/publications/visitor-visa-guide-to-supporting-documents",
      hardcoreDocs: [
        {
          id: "gb-app",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Standard Visitor",
          titleZh: "GOV.UK 在线申请表 + 有效护照原件 + VFS 生物识别预约单",
          detailZh: "在 gov.uk 填报 Standard Visitor（Academic / Business Conference）并缴官费 £135（覆盖 6 个月及中国大陆 2 年多次特惠），随后赴全国 15 城任一 VFS 中心采指纹。",
          sourceRefZh: "GOV.UK 官方要求 (gov.uk/standard-visitor)",
          sourceUrl: "https://www.gov.uk/standard-visitor",
        },
        {
          id: "gb-inv",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Conference Organiser Letter",
          titleZh: "会议主办方官方邀请函（及注册确认 / 论文录用函）",
          detailZh: "GOV.UK「Attendees of business-related events or conferences」明确要求提供主办方邀请函，说明会议日期、地点、你的发言/参会身份及费用承担情况。",
          sourceRefZh: "GOV.UK Visitor Supporting Documents Guide",
          sourceUrl: "https://www.gov.uk/government/publications/visitor-visa-guide-to-supporting-documents",
        },
        {
          id: "gb-inst",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Institution Letter",
          titleZh: "所在高校/单位抬头纸出具的在读/在职与准假信（附完整英文版）",
          detailZh: "写明在校学籍/职位、就读年限或薪资、批准参会起止日期及返校继续学业/工作；非英文原件必须附带正规译者声明的英文翻译。",
          sourceRefZh: "GOV.UK Visitor Supporting Documents Guide",
        },
        {
          id: "gb-funds",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Financial Evidence",
          titleZh: "资金证明（近 6 个月银行流水 / 资助方经费信与资金证明）",
          detailZh: "清晰体现合理资金来源与足够支付往返食宿的能力；如由高校课题组或父母出资，附资助信及出资方资金证明。",
          sourceRefZh: "GOV.UK Visitor Supporting Documents Guide",
          cautionZh: "GOV.UK 官方指南明确提示：不要提交超 1 年的旧账单、个人名片，也无须提前购买机票或提交酒店预订单。",
        },
      ],
      timelineNodes: [
        {
          id: "gb-n1",
          stepLabel: "节点 1 · GOV.UK 线上填报、缴费并上传清晰扫描件",
          badgeText: "UKVI 官费 £135",
          badgeTone: "brand",
          bodyZh: "在 gov.uk 完成 Standard Visitor 网申后跳转 VFS Global 预约录指纹时段，可免费线上自助上传全部英文/翻译件 PDF。",
          highlightsZh: ["非英文文件务必附合规英文翻译声明", "中国大陆访客默认可享 2 年多次标准访客签同价政策"],
        },
        {
          id: "gb-n2",
          stepLabel: "节点 2 · 赴全国 15 城就近 VFS 英国签证中心采指纹",
          badgeText: "跨省就近不限户籍",
          badgeTone: "brand",
          bodyZh: "携带护照原件、VFS 预约确认单及 Checklist 赴右侧地图标注的最近 VFS 英国签证中心完成生物信息采集。",
          highlightsZh: ["2026 英国全面推进数字 eVisa 体系，留意 UKVI 邮件账号指引"],
        },
        {
          id: "gb-n3",
          stepLabel: "节点 3 · 等待 UKVI 审理（标准 15 个工作日）与结果分流",
          badgeText: "出签前勿锁不可退机票",
          badgeTone: "neutral",
          bodyZh: "标准审理约 15 个工作日；如会期临近，可在 VFS 预约阶段加购 5 工作日 Priority 优先服务。",
          highlightsZh: ["出签并核对 eVisa / 贴签信息无误后再正式出票"],
        },
      ],
      approvalBranchZh: "收到 UKVI 获批通知并核对 eVisa/签证信息无误后，立即前往「3. 定票与路线」出票。",
      lossCutBranchZh: "若临近会期仍未出签：及时在免费取消截止日前退酒店，并联系大会申请退费或转线上。",
      vfsCentersHintZh: "英国 VFS Global 在北京/上海/广州/深圳/杭州/武汉/成都/南京/沈阳/济南/昆明/西安/长沙/福州等 15 城设有签证中心，支持跨省就近录指纹；右侧地图已标注精确地址。",
    };
  }

  if (cc === "JP") {
    return {
      countryCode: "JP",
      isVisaFreeOrDomestic: false,
      cycleSummaryZh: "经指定代办机构递交使领馆后约 4–7 个工作日审理（含邮寄共预留 2–3 周）",
      deadlineHintZh: "建议不晚于会前 5–6 周备齐日方邀请资料并通过所属领区指定代办机构递交",
      fileRuleZh: "日本驻华使领馆严格划分领区，原则上不接受个人窗口直递（须经指定代办旅行社/机构或校外事因公通道）；除护照外证明文件均须 3 个月内开具。",
      officialPortalLabel: "日本驻华大使馆签证官方说明 (cn.emb-japan.go.jp)",
      officialPortalUrl: "https://www.cn.emb-japan.go.jp/itpr_zh/visa.html",
      officialChecklistSourceZh: "日本国驻华大使馆短期商务/学术签证官方清单 (cn.emb-japan.go.jp)",
      officialChecklistUrl: "https://www.cn.emb-japan.go.jp/itpr_zh/visa.html",
      hardcoreDocs: [
        {
          id: "jp-app",
          tier: "official_mandatory",
          critical: true,
          officialCode: "赴日签证申请表",
          titleZh: "赴日签证申请表 + 4.5cm × 3.5cm 白底彩照 + 有效护照原件",
          detailZh: "按日本使领馆最新带二维码电子版表格填写打印并本人签字，贴 6 个月内 4.5×3.5cm 白底免冠照。",
          sourceRefZh: "日本驻华大使馆官网 (cn.emb-japan.go.jp)",
          sourceUrl: "https://www.cn.emb-japan.go.jp/itpr_zh/visa.html",
        },
        {
          id: "jp-cn-side",
          tier: "official_mandatory",
          critical: true,
          officialCode: "中方在读/在职与户籍件",
          titleZh: "在职/在读证明原件 + 户口本复印件 + 单位法人证书复印件（盖章）+（跨领区需）居住证",
          detailZh: "持因私护照者须提交所在高校/学院出具的在读或营业执照/事业单位法人证书复印件（盖章）；户籍不在当前领区的须提供有效居住证或居住确认单。",
          sourceRefZh: "日本驻华大使馆短期商务签证清单",
          cautionZh: "除护照与居住证原件外，所有证明材料签发日期距递签日不得超过 3 个月。",
        },
        {
          id: "jp-invite",
          tier: "official_mandatory",
          critical: true,
          officialCode: "招聘理由书 + 滞在予定表",
          titleZh: "日方邀请机构出具的《招聘理由书》+《滞在予定表》+ 机构概要资料",
          detailZh: "联系会议日方本地承办方索取官方标准格式的招聘理由书、逐日滞在予定表及机构简介（复印件/PDF 打印件通常可接受；2 人以上另附名单表）。",
          sourceRefZh: "日本驻华大使馆官网 (cn.emb-japan.go.jp)",
        },
        {
          id: "jp-guarantor",
          tier: "recommended_support",
          officialCode: "身元保证书（特定情形豁免）",
          titleZh: "《身元保证书》+ 会议官方邀请函与议程手册",
          detailZh: "日使馆规定：若邀请人为日本大学教授/副教授、国家科研机构课长以上或中央/地方政府官员并因公务学术邀请，可豁免提交身元保证书；建议一并附大会录用通知与议程。",
          sourceRefZh: "日本驻华大使馆豁免条款",
        },
      ],
      timelineNodes: [
        {
          id: "jp-n1",
          stepLabel: "节点 1 · 向大会日方组委会索取招聘理由书与滞在予定表",
          badgeText: "3 个月内有效",
          badgeTone: "warn",
          bodyZh: "完成注册后第一时间联系会议 Visa Chair，确认是否提供日签标准三件套（招聘理由书、滞在予定表、主办方简介）；同时核对本校是否统一走外事因公渠道。",
          highlightsZh: ["确认护照有效期并核对所属日本驻华领区（严格按户籍/学校所在地居住证划分）"],
        },
        {
          id: "jp-n2",
          stepLabel: "节点 2 · 通过所属领区指定代办机构递交申请",
          badgeText: "不接受个人窗口直递",
          badgeTone: "brand",
          bodyZh: `日本使领馆不接受个人窗口递交；请通过 ${consulateDistrictNameZh || "对应日本驻华使领馆"} 官网公布的指定代办机构提交全套纸质材料。`,
          highlightsZh: ["核对代办机构是否在使领馆官网最新名录内", "进馆后常规审理约 4 个工作日"],
        },
        {
          id: "jp-n3",
          stepLabel: "节点 3 · 拿到贴签护照 + 行前填报 Visit Japan Web",
          badgeText: "出发前完成 VJW",
          badgeTone: "ok",
          bodyZh: "核对签证有效期与停留天数无误后正式买票，出发前在 Visit Japan Web 填写入境与海关申报二维码加速通关。",
          highlightsZh: ["Visit Japan Web 官方免费，切勿付费代填"],
        },
      ],
      approvalBranchZh: "收到贴签护照并核对信息无误后，立即前往「3. 定票与路线」锁机票与酒店。",
      lossCutBranchZh: "如材料补件延误，及时在免费取消截止日前调整酒店，避免产生扣款。",
      vfsCentersHintZh: `日本驻华设有北京大使馆及上海/广州/沈阳/大连/重庆/青岛总领馆（严格划分领区，须经官网指定代办机构或高校外事处送签）；右侧地图已标注全部使领馆精确位置。`,
    };
  }

  if (SCHENGEN_CODES.has(cc)) {
    const sv = schengenVendorNote(cc);
    return {
      countryCode: cc,
      isVisaFreeOrDomestic: false,
      cycleSummaryZh: "递签后使领馆法定审理 15 个自然日（旺季预约签证中心号需额外预留 2–4 周）",
      deadlineHintZh: "建议不晚于会前 6–8 周预约签证中心递签位（最早可提前 6 个月递交）",
      fileRuleZh: `遵循欧盟驻华申根统一材料清单（EU Harmonised List China Annex）：强制要求覆盖全程且医疗保额 ≥ €30,000 的申根医疗险；${sv.vendorZh}。`,
      officialPortalLabel: sv.portalLabel,
      officialPortalUrl: sv.portalUrl,
      officialChecklistSourceZh: "欧盟委员会驻华申根统一材料清单 (EU Harmonised List - China)",
      officialChecklistUrl: "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy_en",
      hardcoreDocs: [
        {
          id: "sh-app",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Schengen Form C",
          titleZh: "申根 C 类短期签证申请表 + 有效护照（10 年内签发、离境后有效 ≥ 3 月、≥ 2 页空白）+ 35×45mm 白底照",
          detailZh: "在目的国官方系统填报并打印签名（德国须用 VIDEX，法国用 France-Visas），准备近期 ICAO 标准白底彩照。",
          sourceRefZh: "EU Visa Code & Harmonised List (China)",
          sourceUrl: sv.portalUrl,
        },
        {
          id: "sh-ins",
          tier: "official_mandatory",
          critical: true,
          officialCode: "€30,000 Medical Insurance",
          titleZh: "申根境外医疗保险彩色保单（法定保额 ≥ €30,000，覆盖医疗与紧急遣返）",
          detailZh: "须覆盖在申根区全部停留天数（建议首尾各多保 2 天），务必购买「拒签可全额退保」的正规彩色中英文保单。",
          sourceRefZh: "EU Visa Code Article 15 法定强制项",
        },
        {
          id: "sh-inv",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Business/Conference Invitation",
          titleZh: "主办方抬头纸官方邀请函 + 会议注册确认收据",
          detailZh: "欧盟驻华清单要求邀请函载明主办方联络方式、会议日期、参会目的与费用承担方；多个申根领馆实务中严查手写原笔签名扫描件或官方盖章件。",
          sourceRefZh: "EU Harmonised List (China Annex - Business/Conference)",
        },
        {
          id: "sh-inst",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Sending Institution Proof",
          titleZh: "高校/单位盖章中英文在读/在职准假信 + 单位法人证书/营业执照复印件盖章",
          detailZh: "抬头纸打印并盖学院/学校鲜章，写明学籍或职务、批准假期与按期返校保障；学生常须附学生证复印件与高校事业单位法人证书复印件（盖章）。",
          sourceRefZh: "EU Harmonised List (China Annex)",
        },
        {
          id: "sh-funds",
          tier: "official_mandatory",
          critical: true,
          officialCode: "3-Month Bank Statements",
          titleZh: "本人近 3 个月借记卡银行流水原件 + 全程酒店预订单 + 往返机票行程预订单",
          detailZh: "欧盟清单明确要求近 3 个月储蓄/借记卡对账单（不接受信用卡账单作为主流水）；如单位/课题组全额出资，同步附单位资助函及费用凭证；酒店单须覆盖每一晚并写全入住人护照拼音。",
          sourceRefZh: "EU Harmonised List (China Annex)",
          cautionZh: "申根对领区划分较严格（在读学生凭高校在读证明按学校所在省领区预约）；出签前切勿买不可退特价机票。",
        },
      ],
      timelineNodes: [
        {
          id: "sh-n1",
          stepLabel: "节点 1 · 填报官方申请表并预约对应签证中心递签",
          badgeText: sv.vendorZh.split("由 ")[1]?.split(" ")[0] || "签证中心预约",
          badgeTone: "warn",
          bodyZh: `按学校/常住地所属领区（${consulateDistrictNameZh || "参考右侧地图"}）完成填表并尽早抢号；注意核对办理机构（${sv.vendorZh}）。`,
          highlightsZh: ["确认邀请函与酒店单日期无缝衔接", "买好保额 ≥ €30,000 且拒签可退的申根保险"],
        },
        {
          id: "sh-n2",
          stepLabel: "节点 2 · 现场递交纸质材料并采集生物识别指纹",
          badgeText: "59 个月内免重录",
          badgeTone: "brand",
          bodyZh: "携带全套纸质原件与复印件赴右侧地图选定的签证中心递交，缴纳官费 €90 + 签证中心服务费（约 ¥150–250）。",
          highlightsZh: ["保留缴费与护照追踪编号", "可在中心现场选 EMS 快递寄回护照"],
        },
        {
          id: "sh-n3",
          stepLabel: "节点 3 · 使领馆审理等待（约 15 个自然日）与结果分流",
          badgeText: "保持电话畅通",
          badgeTone: "neutral",
          bodyZh: "审理期保持手机畅通以防领馆电调核实论文与行程；紧盯免费取消酒店与注册退费死线。",
          highlightsZh: ["出签并核对签证生效日与停留天数无误后再正式购票"],
        },
      ],
      approvalBranchZh: "收到贴签护照并核对生效日期、停留天数与入境次数无误后，立即前往「3. 定票与路线」出票。",
      lossCutBranchZh: "若临期未出签或拒签：在截止日前免费取消酒店与可退医疗险，并按大会规定申请退注册费。",
      vfsCentersHintZh: `${sv.vendorZh}；右侧地图已精确标注该机构在华主要城市签证中心街道地址与从您所在地出发的交通路线。`,
    };
  }

  if (cc === "AU") {
    return {
      countryCode: "AU",
      isVisaFreeOrDomestic: false,
      cycleSummaryZh: "Subclass 600 全程 ImmiAccount 网申电子签（常规 3 – 5 周，免寄护照）",
      deadlineHintZh: "建议不晚于会前 6–8 周在 ImmiAccount 在线提交 Subclass 600 (Business Visitor Stream)",
      fileRuleZh: "澳大利亚实行全程无纸化电子签（eVisa），无须寄交护照；中文文件须附完整英文翻译。",
      officialPortalLabel: "澳大利亚内政部 ImmiAccount 官网",
      officialPortalUrl: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600/business-visitor-stream",
      officialChecklistSourceZh: "澳大利亚内政部 (immi.homeaffairs.gov.au)",
      officialChecklistUrl: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600/business-visitor-stream",
      hardcoreDocs: [
        {
          id: "au-app",
          tier: "official_mandatory",
          critical: true,
          officialCode: "Subclass 600",
          titleZh: "ImmiAccount 在线申请表（Business Visitor Stream）+ 护照/身份证/户口本彩扫",
          detailZh: "在 online.immi.gov.au 创建账号在线填报并缴官费 AUD $250，上传清晰护照信息页及历次签证页彩扫。",
          sourceRefZh: "Department of Home Affairs (immi.homeaffairs.gov.au)",
        },
        {
          id: "au-conf",
          tier: "official_mandatory",
          critical: true,
          titleZh: "会议官方签证邀请函 + 注册回执 + 论文录用通知",
          detailZh: "明确学术会议名称、日期、汇报身份与不从事有偿雇佣活动。",
          sourceRefZh: "Subclass 600 Business Visitor 官方要求",
        },
        {
          id: "au-inst-funds",
          tier: "official_mandatory",
          critical: true,
          titleZh: "中英文在读/在职准假证明 + 近 6 个月银行流水 / 资助函 + 英文学术 CV",
          detailZh: "充分证明资金覆盖能力与在读/在职归国约束力，理工科在读生建议一并附英文学术 CV。",
          sourceRefZh: "immi.homeaffairs.gov.au 审理清单",
        },
      ],
      timelineNodes: [
        {
          id: "au-n1",
          stepLabel: "节点 1 · ImmiAccount 全程线上上传材料与缴费",
          badgeText: "纯电子签免寄护照",
          badgeTone: "brand",
          bodyZh: "在 online.immi.gov.au 提交 Subclass 600 (Business Visitor Stream)，所有文件均上传 PDF 扫描件。",
          highlightsZh: ["如系统下发生物识别采集要求，可赴北京/上海/广州/成都 AVAC 中心补采"],
        },
        {
          id: "au-n2",
          stepLabel: "节点 2 · 跟踪审理（约 3 – 5 周）与查收 Visa Grant Notice",
          badgeText: "邮件直发电子准签信",
          badgeTone: "neutral",
          bodyZh: "在 ImmiAccount 与邮箱查收 Visa Grant Notice PDF，打印随身携带即可登机通关。",
          highlightsZh: ["拿到准签信后再正式出不可退机票"],
        },
      ],
      approvalBranchZh: "收到 Visa Grant Notice 电子准签信并核对护照号无误后，立即前往「3. 定票与路线」出票。",
      lossCutBranchZh: "若临近会期仍未出签：及时取消免费取消酒店与可退险，并联系大会退注册费。",
      vfsCentersHintZh: "澳签以全程线上网申为主；如需生物信息/线下协助，右侧地图已标注北京/上海/广州/成都 4 处官方 AVAC 中心。",
    };
  }

  return {
    countryCode: cc,
    isVisaFreeOrDomestic: false,
    cycleSummaryZh: "常规审理 2 – 5 周（旺季预约递签位建议额外预留 2 周）",
    deadlineHintZh: "建议不晚于会前 6–8 周核验目的国驻华使领馆官网最新清单并预约递签",
    fileRuleZh: "最终提交材料请严格以目的国驻华使领馆官网实时清单为准；确保酒店单、行程单与邀请函日期首尾对齐。",
    officialPortalLabel: `${conference.cityZh} 对应目的国官方门户`,
    officialPortalUrl: conference.officialUrl || "https://cs.mfa.gov.cn/",
    officialChecklistSourceZh: "中国领事服务网 & 目的国驻华使领馆",
    officialChecklistUrl: "https://cs.mfa.gov.cn/",
    hardcoreDocs: [
      {
        id: "gen-pass",
        tier: "official_mandatory",
        critical: true,
        titleZh: "签证申请表 + 有效护照原件（有效期 ≥ 6 个月）+ 合规白底照片",
        detailZh: "按目的国驻华使领馆官方要求填写并打印签名。",
        sourceRefZh: "各国驻华使领馆通用基础要求",
      },
      {
        id: "gen-conf",
        tier: "official_mandatory",
        critical: true,
        titleZh: "会议官方签证邀请函 + 注册缴费收据 + 论文录用通知",
        detailZh: "核对姓名拼音与护照完全一致、会议起止日期与场馆准确无误。",
        sourceRefZh: "短期商务/学术签证核心证明",
      },
      {
        id: "gen-inst",
        tier: "official_mandatory",
        critical: true,
        titleZh: "高校/单位盖章中英文在读/在职证明与准假信 + 资金流水 / 资助函",
        detailZh: "提供近 3–6 个月银行流水及导师/学校资助证明，体现回国约束力。",
        sourceRefZh: "短期访客签证资金与约束力标准",
      },
      {
        id: "gen-trip",
        tier: "recommended_support",
        titleZh: "英文逐日行程单 + 可免费取消酒店确认单 + 可退境外医疗险",
        detailZh: "出签前切勿付款锁定不可退机票；酒店与行程日期须严格对齐邀请函。",
        sourceRefZh: "学术出访签证稳妥实务",
      },
    ],
    timelineNodes: [
      {
        id: "gen-n1",
        stepLabel: "节点 1 · 核验驻华使领馆官网最新清单并预约递签",
        badgeText: "尽早抢号",
        badgeTone: "warn",
        bodyZh: `核对所属领区（${consulateDistrictNameZh || "按学校/常住地所在省匹配"}），完成线上填表并预约就近签证中心或使领馆递交。`,
        highlightsZh: ["核对邀请函姓名拼音与会期", "备好覆盖全程的可退境外医疗险"],
      },
      {
        id: "gen-n2",
        stepLabel: "节点 2 · 现场递交纸质原件与采集指纹",
        badgeText: "保留回执",
        badgeTone: "brand",
        bodyZh: "按预约时间携齐材料原件与复印件赴使领馆/签证中心递交并留存追踪编号。",
        highlightsZh: ["保留缴费收据与护照追踪号"],
      },
      {
        id: "gen-n3",
        stepLabel: "节点 3 · 等待审理与结果分流",
        badgeText: "出签前勿锁不可退机票",
        badgeTone: "neutral",
        bodyZh: "审理期保持手机畅通，紧盯免费取消酒店与注册退费死线。",
        highlightsZh: ["收到签证并核对信息无误后再正式购票"],
      },
    ],
    approvalBranchZh: "收到出签护照并核对签证有效期与入境次数无误后，立即前往「3. 定票与路线」正式出票。",
    lossCutBranchZh: "若临期未出签或拒签：在截止日前免费取消酒店与可退境外险，并按大会规定申请退注册费。",
    vfsCentersHintZh: `当前按所在城市参考领区：${consulateDistrictNameZh || "就近驻华使领馆与签证中心"}。`,
  };
}
