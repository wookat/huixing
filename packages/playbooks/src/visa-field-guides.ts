export type FieldSourceKind = "official" | "community_experience";

export interface CanadaCodeComparisonItem {
  codeNameEn: string;
  codeNameZh: string;
  example: string;
  whereFoundZh: string;
  whereUsedZh: string;
  pitfallZh: string;
}

export interface IrccSlotSpec {
  slotNameEn: string;
  slotNameZh: string;
  required: boolean;
  whatToUploadZh: string;
  cautionZh: string;
}

export interface PostSubmissionEvidenceItem {
  id: string;
  titleZh: string;
  codeHintEn: string;
  whyCriticalZh: string;
  actionZh: string;
}

export type PitfallCategory =
  | "identity_hukou"
  | "funding_chain"
  | "forms_scans"
  | "internship_agency";

export interface StudentVisaPitfallItem {
  id: string;
  category: PitfallCategory;
  sourceKind: FieldSourceKind;
  titleZh: string;
  symptomZh: string;
  fixZh: string;
  appliesToCountries: "CA_ONLY" | "ALL_OVERSEAS";
}

export interface AgencyRedLineItem {
  id: string;
  number: string;
  titleZh: string;
  detailZh: string;
}

export interface ConferenceFieldTip {
  id: string;
  topicZh: string;
  sourceKind: FieldSourceKind;
  titleZh: string;
  bulletsZh: string[];
}

export interface FieldGuideAttribution {
  id: string;
  nameZh: string;
  repoSlug?: string;
  author: string;
  licenseOrTypeZh: string;
  copyrightNotice?: string;
  url?: string;
  contributionZh: string;
}

/**
 * 加拿大备案学术会议 4 大编号防混淆对照表
 * 来源：IRCC 官方系统与 AAAI-27 官方 IRCC Info-Letter 核验
 */
export const CANADA_FOUR_CODES_TABLE: CanadaCodeComparisonItem[] = [
  {
    codeNameEn: "Special Event Code",
    codeNameZh: "大会特别活动码",
    example: "27AAAI",
    whereFoundZh: "大会官方签证邀请函 / IRCC Info-Letter",
    whereUsedZh: "IMM 5257 第 1a 选 Other，第 1b 栏必填 27AAAI（不可仅写在解释信中代替）",
    pitfallZh: "它不是你的个人签证申请号，不要拿 27AAAI 当 VAN 填进 AAAI 报送表。",
  },
  {
    codeNameEn: "Personal Reference Code",
    codeNameZh: "个人问卷参考码",
    example: "AB1234567890",
    whereFoundZh: "IRCC 资格问卷完成后生成",
    whereUsedZh: "导入 IRCC Secure Account（GCKey）生成你的个人材料上传清单",
    pitfallZh: "只是系统建档用的临时参考码，不是正式递签后的 Application Number。",
  },
  {
    codeNameEn: "Application Number / VAN",
    codeNameZh: "正式签证申请号（VAN）",
    example: "V3xxxxxxxx",
    whereFoundZh: "网申缴费提交后的 Submission Confirmation / IRCC 账户列表",
    whereUsedZh: "按大会通知填入 AAAI Wufoo 表格上报组委会，由 AAAI 汇总报送 IRCC 核验名单",
    pitfallZh: "切勿写错或漏报；若交中介代办，必须第一时间向中介索要完整 V3 开头编号与官方回执。",
  },
  {
    codeNameEn: "UCI",
    codeNameZh: "唯一客户识别号",
    example: "8 位或 10 位数字（首次申请常待生成）",
    whereFoundZh: "BIL 生物识别信 / 历史加签记录 / IRCC 账户更新后",
    whereUsedZh: "后续查询状态、提交 IRCC Webform 催签或补件时的个人唯一身份编号",
    pitfallZh: "首次申加签时刚提交可能暂无 UCI，收到 BIL 后立即留存。",
  },
];

/**
 * 加拿大 IRCC Secure Account (GCKey) 常见 9 栏上传结构（单栏保守上限 ≤ 4,000,000 Bytes，严禁 .zip）
 */
export const CANADA_SECURE_ACCOUNT_SLOTS: IrccSlotSpec[] = [
  {
    slotNameEn: "Application for Visitor Visa (IMM 5257)",
    slotNameZh: "主申请表 IMM 5257",
    required: true,
    whatToUploadZh: "在桌面版 Adobe Acrobat Reader 填写并点击 Validate 生成条码页的原始 XFA PDF。",
    cautionZh: "严禁 Print-to-PDF 压平！压平会破坏官方 XFA 条码结构导致上传报错。",
  },
  {
    slotNameEn: "Family Information (IMM 5645 / IMM 5707)",
    slotNameZh: "家庭信息表（按系统清单二选一）",
    required: true,
    whatToUploadZh: "只上传本人 IRCC 清单实际要求的那一张表；无配偶/无子女声明栏须按表内说明签署日期与姓名。",
    cautionZh: "不要同时盲目上传 5645 和 5707；父母离异须如实填 Divorced。",
  },
  {
    slotNameEn: "Passport",
    slotNameZh: "护照扫描件（单份合并 PDF）",
    required: true,
    whatToUploadZh: "信息页 + 全部有签证/出入境章的非空白页彩色清晰扫描合并（无需扫描几十页全空白页）。",
    cautionZh: "注意控制分辨率使合并文件 < 4,000,000 Bytes，页面方向统一竖向。",
  },
  {
    slotNameEn: "Digital Photo",
    slotNameZh: "近 6 个月无修图电子证件照",
    required: true,
    whatToUploadZh: "6 个月内白底正面免冠 JPG/JPEG 原始电子照（短边 ≥ 300px，面部清晰无阴影）。",
    cautionZh: "严禁使用美颜、瘦脸、AI 精修或超过半年的旧照片。",
  },
  {
    slotNameEn: "Proof of Means of Financial Support",
    slotNameZh: "资金与资助证明合并 PDF",
    required: true,
    whatToUploadZh: "导师/学校资助信 + 本人近 4–6 个月活期流水（无打开密码）+ 父母资助信/流水/在职收入 + 理财赎回转定期资金链说明。",
    cautionZh: "大额入账或赎回转定期须写清「防重复计算声明」，切勿把父母个税冒充本人。",
  },
  {
    slotNameEn: "Purpose of Travel - Other",
    slotNameZh: "访问目的合并 PDF",
    required: true,
    whatToUploadZh: "AAAI 官方签证邀请函 + 注册 3 件套（Paid Invoice / 确认邮件含图 PDF / 注册摘要）+ 论文录用通知 + 未出票英文行程单 + 免费取消酒店单。",
    cautionZh: "严禁 PS 或篡改任何官方邀请函；未购机票写明 Proposed / Planned (Unbooked)。",
  },
  {
    slotNameEn: "Proof of Next of Kin / Enrollment / Employment",
    slotNameZh: "在读/在职、学籍与归国绑定件",
    required: true,
    whatToUploadZh: "中英文在读准假证明 + 学信网英文学籍验证报告 + 官方中英文成绩单（如有导师栏更佳）+ 有效户籍证明。",
    cautionZh: "只读权限加密的高校电子证明无需去保护，IRCC 可正常读取。",
  },
  {
    slotNameEn: "Schedule 1 (IMM 5257B) / IMM 0104 (5884E)",
    slotNameZh: "补充背景表与教育就业明细（按清单提供）",
    required: false,
    whatToUploadZh: "如系统清单要求：按月连续填写教育、实习/工作与旅行史（考研/空窗期如实写，勿编造）。",
    cautionZh: "有薪实习须确保银行代发抬头、营业执照、双语证明与表格四方完全一致。",
  },
  {
    slotNameEn: "Client Information (Optional)",
    slotNameZh: "解释信与全套补充材料总包",
    required: false,
    whatToUploadZh: "归国约束力说明信（Cover Letter）+ 多源资金关系索引 + 户籍/离异/无个人社保个税等简明事实说明 + 辅助资产（如房产证、车辆大绿本翻译件）。",
    cautionZh: "遵循「清晰够用」原则，放目录页索引，不堆叠无关杂件，严格控制在 4 MB 以内。",
  },
];

/**
 * 加拿大网申递交当天 5 大必存凭证核对清单
 */
export const CANADA_POST_SUBMISSION_CHECKLIST: PostSubmissionEvidenceItem[] = [
  {
    id: "ca-ev-receipt",
    titleZh: "1. IRCC 官方缴费回执 PDF（Official Fee Receipt）",
    codeHintEn: "CAD $100 + $85 = $185",
    whyCriticalZh: "用于确认已足额支付签证费与生物识别费，同时也是高校科研经费报销签证费的唯一官方收据。",
    actionZh: "缴费成功页面立即下载/打印 PDF 并同步核对信用卡扣款通知。",
  },
  {
    id: "ca-ev-subconf",
    titleZh: "2. 递交确认信（Submission Confirmation PDF）",
    codeHintEn: "IRCC Messages · Day 0",
    whyCriticalZh: "证明网申已正式进入 IRCC 队列并载明完整递交时间戳，是日后核查或申诉的基础凭据。",
    actionZh: "在 IRCC 账户 Messages 列表下载官方 PDF 存档。",
  },
  {
    id: "ca-ev-van",
    titleZh: "3. 正式签证申请号 VAN（V3 开头）并上报大会",
    codeHintEn: "VAN: V3xxxxxxxx → AAAI Wufoo",
    whyCriticalZh: "AAAI 将已注册并上报 VAN 的参会者名单汇总提交 IRCC 核验；未在截止日前上报可能错过大会备案联动。",
    actionZh: "核对 V3 开头编号后立即填写大会官方 VAN 报送表单，并截图保存「提交成功」页面。",
  },
  {
    id: "ca-ev-uci",
    titleZh: "4. 唯一客户识别号（UCI）",
    codeHintEn: "8/10-digit Unique Client Identifier",
    whyCriticalZh: "后续通过 IRCC Webform 补件、更正信息或临近会期催签时的必填身份索引。",
    actionZh: "首次申签如递交当下暂无 UCI，在收到 BIL 后第一时间抄录存档。",
  },
  {
    id: "ca-ev-bil",
    titleZh: "5. 生物识别指引信（BIL）—— 警惕「Not applicable」假象！",
    codeHintEn: "Biometrics Instruction Letter (30 天有效)",
    whyCriticalZh: "刚提交时账户界面常短暂显示 Biometrics: Not applicable，这绝不代表免录指纹！在 VFS 实际采集指纹前，IRCC 不会启动实质审理。",
    actionZh: "提交后每日检查 IRCC Messages（通常 1–3 天内下发 BIL），收到当天立即预约全国 11 城最近 VFS 录指纹。",
  },
];

/**
 * 中国高校本硕博学术参会签证 13 条高频实操避坑（严格标注「官方硬规」与「社区实操」）
 */
export const STUDENT_VISA_PITFALLS: StudentVisaPitfallItem[] = [
  {
    id: "pit-channel-code",
    category: "forms_scans",
    sourceKind: "official",
    titleZh: "通道走错或漏填 27AAAI：AAAI-27 官方明确指路 IRCC Secure Account",
    symptomZh: "顺着 canada.ca 通用导航容易误进新版 IRCC Portal，或在 IMM 5257 漏填 1a=Other / 1b=27AAAI（只在解释信里提了一句）。",
    fixZh: "严格按大会官方 IRCC Info-Letter 走 IRCC Secure Account（GCKey）；在 IMM 5257 的 DETAILS OF VISIT TO CANADA 选 1a) Other 并填入 1b) 27AAAI。",
    appliesToCountries: "CA_ONLY",
  },
  {
    id: "pit-xfa-flatten",
    category: "forms_scans",
    sourceKind: "official",
    titleZh: "用浏览器/Mac 预览打开 IMM 5257，或 Print-to-PDF 压平破坏条码",
    symptomZh: "Chrome/Safari/macOS Preview 打开 IMM 5257 只显示 1 页 'Please wait...'；手动打印成 PDF 后动态 XFA 失效导致上传失败。",
    fixZh: "必须下载免费桌面版 Adobe Acrobat Reader 打开填表，完成后点击顶部 Validate 按钮生成条码页直接保存，切勿打印压平！",
    appliesToCountries: "CA_ONLY",
  },
  {
    id: "pit-no-tamper-invite",
    category: "forms_scans",
    sourceKind: "official",
    titleZh: "严禁 PS/改字官方邀请函（虚假陈述最高可致多年禁入）",
    symptomZh: "邀请函姓名拼写、日期或酒店名有误，或者想借用他人邀请函改名字应急。",
    fixZh: "AAAI 等备案会议会向 IRCC 报送官方注册名单与 VAN，任何私改 PDF 均构成 Misrepresentation（虚假陈述）。有误必须走大会官方表单重开或发邮件更正。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-pdf-encryption",
    category: "forms_scans",
    sourceKind: "official",
    titleZh: "区分「打开密码 PDF」与「只读权限加密 PDF」",
    symptomZh: "直接上传需要输入密码才能打开的银行加密电子流水（签证官打不开）；或者把高校电子章/学信网只读 PDF 用工具暴力解密反而破坏电子签章。",
    fixZh: "银行流水须导出「无打开密码」的官方 PDF 原件；学信网/高校电子证明虽带只读编辑锁但无需密码即可浏览，直接保留原件勿去保护。可用工作台本地预检器一键自检。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-unbooked-flight-photo",
    category: "forms_scans",
    sourceKind: "community_experience",
    titleZh: "未出票行程写成 confirmed、电子照用美颜/旧照、单人签证酒店写多人",
    symptomZh: "行程单把未买机票写成 Booked/Confirmed 引发前后矛盾；证件照用精修美颜或超 6 个月旧照；酒店预订单写着未同申签证的陌生人。",
    fixZh: "未购机票一律写明 Proposed / Planned (Unbooked)；拍 6 个月内无修图白底数码原照；递签用的免费取消酒店单尽量只填本人护照拼音（确认真出签后再按需换拼房单）。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-hukou-expired",
    category: "identity_hukou",
    sourceKind: "community_experience",
    titleZh: "过期《户口迁移证》不能当集体户口页用",
    symptomZh: "入学迁户口后手头只有一张已过有效期的户口迁移证，或户籍卡已遗失，导致亲属关系/家庭绑定材料不闭环。",
    fixZh: "向学校保卫处/户籍室开具在有效期内的集体户口首页+本人页盖章复印件；部分省市（如上海「随申办」）可直接线上开具带公安电子章的《户籍证明》PDF。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-parents-divorced",
    category: "identity_hukou",
    sourceKind: "community_experience",
    titleZh: "父母已离异但旧户口本「婚姻状况」未更新",
    symptomZh: "户口本仍印着「已婚」，怕前后对不上而在 IMM 家庭表里也跟着填 Married。",
    fixZh: "签证表格必须以客观法律事实为准，如实填写 Divorced，并在解释信（Client Information Letter）用一句话客观备注「户口本登记页尚未更新，实际以离异状态为准」。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-travel-history-12367",
    category: "identity_hukou",
    sourceKind: "community_experience",
    titleZh: "十年出入境史漏填/错填日期，或扫描了几十页空白护照页",
    symptomZh: "凭记忆填过去 10 年出入境日期与海关记录偏差；或把整本护照 48 页全扫导致单个 PDF 爆掉 4 MB 限制。",
    fixZh: "在微信/支付宝「移民局 12367」小程序免费一键拉取本人近 10 年官方出入境记录核对日期；护照扫描仅需信息页 + 全部非空白（有签证/章）页面。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-funding-split",
    category: "funding_chain",
    sourceKind: "community_experience",
    titleZh: "多源出资逻辑打架 & 理财赎回转定期被误算两遍",
    symptomZh: "一边说学校全额报销，一边又传父母几十万流水却不解释关系；或赎回理财转存定期后同时附两份证明，看起来像临时拆借或重复算钱。",
    fixZh: "清晰分层：「学校/课题组覆盖核心学术差旅 + 本人储蓄与父母资产提供补充兜底与家庭归国绑定」；涉及赎回转存必附《资金链与防重复计算说明》（可在下方一键生成 Word/PDF）。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-sponsor-tense-hr",
    category: "funding_chain",
    sourceKind: "community_experience",
    titleZh: "父母资助信时态写反 & 资助人公司英文在职证明漏改模板",
    symptomZh: "签资助信时钱还没转却写了 transferred；或父母单位 HR 套用常规英文模版，把开头写成了「for his/her own visa application（本人办签证）」！",
    fixZh: "未转账写 willing to provide / undertake，已转账写明转账日期与尾号；逐字核查父母在职收入证明的英文用途，明确写清「仅作为其子女 XXX 短期学术参会的资金担保，父母本人不随行」。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-student-notax-assets",
    category: "funding_chain",
    sourceKind: "community_experience",
    titleZh: "全日制学生纠结无社保个税，或拿驾驶证充财产、材料堆叠过重",
    symptomZh: "担心没个税社保记录而把父母税单混放进自己名下；把驾驶证当车辆资产交；或堆砌几十页股票明细反而稀释重点。",
    fixZh: "全日制学生无个人社保/个税属正常客观情况，在解释信如实写明即可，绝勿混用父母税单；证明名下车辆须用《机动车登记证书（大绿本）》而非驾照；资产坚持「清晰够用」原则。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-internship-4way",
    category: "internship_agency",
    sourceKind: "community_experience",
    titleZh: "有薪实习银行入账抬头与在职证明/表格不一致",
    symptomZh: "银行卡每月有企业代发实习补贴，但公司抬头、外包主体名称与在职证明或 IMM 0104 填报的公司名对不上。",
    fixZh: "严格对齐「四方一致」：银行工资入账交易对手 == 营业执照名称 == 双语实习/在职证明抬头 == 签证表格填写名称；如为校内助研/无薪经历须如实说明。可用下方「无下划线一页双语模板」。",
    appliesToCountries: "ALL_OVERSEAS",
  },
  {
    id: "pit-transcript-advisor",
    category: "internship_agency",
    sourceKind: "community_experience",
    titleZh: "忽视官方中英文成绩单与去敏版导师信",
    symptomZh: "研究生递交全英文在读证明却漏了带导师姓名/已修学分的官方成绩单；或在导师资助信里写了一堆涉敏技术缩写或内部经费卡号。",
    fixZh: "优先从校内自助机打印官方中英文成绩单（如有导师姓名字段更能印证师生指导关系）；导师资助信保持「简洁、纯公开学术表述」，无需暴露无关内部科研项目号。",
    appliesToCountries: "ALL_OVERSEAS",
  },
];

/**
 * 若选择中介/机构代办：必须守住的 5 条红线（来源：@Yuwangzhi MIT 开源实战总结）
 */
export const AGENCY_FIVE_RED_LINES: AgencyRedLineItem[] = [
  {
    id: "red-1",
    number: "红线 1",
    titleZh: "明确通道与活动码，禁止偷换材料口径",
    detailZh: "书面确认走大会官方指引通道（如 AAAI-27 走 IRCC Secure Account / GCKey）并在 IMM 5257 第 1a 选 Other、第 1b 填 27AAAI，不得擅自改成纯旅游话术或虚构行程。",
  },
  {
    id: "red-2",
    number: "红线 2",
    titleZh: "绝不接受「代做流水 / PS 邀请函 / 编造在职实习」",
    detailZh: "加拿大对虚假陈述（Misrepresentation）处罚极其严厉（可致 5 年拒入）；一切证明必须真实可核验，空窗期/全日制学生无个税均如实解释即可。",
  },
  {
    id: "red-3",
    number: "红线 3",
    titleZh: "提交前本人必须逐页核对全部终稿 PDF",
    detailZh: "要求中介在点击 Submit 缴费前，发回 IMM 5257、家庭表、解释信、行程单及每个上传槽的最终合并 PDF 供你逐字确认（尤其核对护照号、日期、父母婚姻状态与活动码）。",
  },
  {
    id: "red-4",
    number: "红线 4",
    titleZh: "提交当天必须拿回全部 5 大官方凭证与 VAN",
    detailZh: "缴费后 24 小时内向中介索要：① IRCC 官方 CAD $185 缴费回执 PDF；② Submission Confirmation PDF；③ V3 开头 VAN（立刻自己填进 AAAI 表单）；④ UCI；⑤ BIL 录指纹信。",
  },
  {
    id: "red-5",
    number: "红线 5",
    titleZh: "每日盯紧 BIL 下发与账号透明权",
    detailZh: "事先约定收到 IRCC 任何新站内信（特别是 BIL 与补件通知）须当天原样转发 PDF；切勿因刚交完看到 Biometrics: Not applicable 就放任不管耽误录指纹。",
  },
];

export const AGENCY_COPYABLE_WECHAT_PROMPT = `您好，为了确保我的学术会议加拿大访客签申请完全符合 IRCC 及大会官方要求，劳烦确认以下 5 项配合细节，确认无误我们立即推进：
1. 递交通道严格按大会官方 IRCC Info-Letter 要求走 IRCC Secure Account（GCKey），IMM 5257 的 Purpose 选 Other 且在 1b 栏准确填写 Special Event Code（如 27AAAI）；
2. 全部信息均如实申报（全日制学生/资金来源/家庭情况/行程日期均与真实证明一致），不编造任何经历或修改任何官方文件；
3. 正式点提交缴费前，请把所有填好的表格与各上传栏最终合并 PDF 发我逐页确认无误后再提交；
4. 递交缴费当天请发我全部官方原件 PDF：① 官方缴费回执（CAD $185，供学校报销）；② Submission Confirmation；③ V3 开头的 Application Number（VAN，我需按期上报给大会）；④ UCI；
5. 后续收到 BIL 生物识别信或 IRCC 任何站内信，请当天第一时间原样转发 PDF，我立刻预约就近 VFS 录指纹。感谢配合！`;

/**
 * AAAI-27 真实群聊与开源实战精华（约 6,200 条真实群聊 + 两大开源 Skill 交叉核验）
 */
export const AAAI_2027_COMMUNITY_FIELD_NOTES: ConferenceFieldTip[] = [
  {
    id: "aaai-cr",
    topicZh: "论文定稿",
    sourceKind: "official",
    titleZh: "12/14 (AoE) Camera-Ready 避坑（提交在 proceedings.aaai.org，非 OpenReview！）",
    bulletsZh: [
      "截止时间：2026-12-14 23:59 UTC-12（AoE），主会 7 页正文 + 最多 2 页致谢/参考文献/伦理声明；超正文页最多加 2 页且收费 $300/页。",
      "主论文 PDF 不可附 Appendix（需完整版请放 arXiv 并在正文引用）；必须使用官方 2027 模板、禁止 Type 3 字体（检查 Matplotlib/PDF 图表嵌字）、避免 \\vspace 与 \\resizebox 压行、邮箱用 \\texttt 而非 \\textit。",
      "OpenReview 仅同步评审记录，Camera-Ready 终稿与版权表务必在 proceedings.aaai.org 按邮件指引提交。",
    ],
  },
  {
    id: "aaai-reg-pay",
    topicZh: "注册与缴费",
    sourceKind: "community_experience",
    titleZh: "早鸟截止 12/15（学生 $390 含会员）· 保存「注册 3 件套」与刷卡避坑",
    bulletsZh: [
      "费用阶梯：学生早鸟总计 $390（已含学生会员），错过早鸟涨 +$125 至 $515；普通会员 $750 / 非会员 $870（中国大陆不在 AAAI 发展中国家减免名单内）。",
      "注册 3 件套务必全部存 PDF：① Paid Invoice 发票；② 注册确认邮件打印 PDF（关键坑：打印前务必先在邮箱点「显示图片 / Display Images」，确保 AAAI Logo 与入场 QR Ticket 渲染出来！）；③ 注册系统账户摘要页。",
      "外币卡实操：支持父母 Visa/Mastercard 代付；在校生急用时工行宇宙星座 0 额度 Visa 卡网点办卡较快；付款页若转圈超时，先关 VPN 再试；如遇 AVS mismatch 报错，银行仍可能先扣一笔临时预授权，先核对账单再重试。",
      "学生志愿者提醒：申请费 $10、抽签式录取、约 8 小时扫码工作；官方规则要求「先等结果再注册」（提前注册将自动丧失免注册费资格且不退款），课题组可报销者通常不建议折腾。",
    ],
  },
  {
    id: "aaai-van-underline",
    topicZh: "VAN 与报告",
    sourceKind: "official",
    titleZh: "1/10 上报 VAN 给 AAAI（注意官网漏印年份）· 1/16 上传 Underline.io",
    bulletsZh: [
      "AAAI 官方指南中 VAN 上报截止写的是 Jan 10（个别 PDF 漏改年份写成 2026，实际为 2027-01-10）；拿到 IRCC 正式 V3 开头 Application Number 后立刻填入大会指定 Wufoo 表格并截图留存。",
      "Oral / Poster / Session 预计 2026-12-21 前公布；Underline.io 展示材料（录屏/海报/幻灯片等）须于 2027-01-16 前按邮件要求上传。",
    ],
  },
  {
    id: "aaai-hotel-reimburse",
    topicZh: "酒店与报销",
    sourceKind: "community_experience",
    titleZh: "免费取消截止前先问清财务：认不认携程代订普票 vs 必交海外英文 Folio",
    bulletsZh: [
      "高校财务口径差异大：有的学校认可携程/Trip.com 国内「代订住宿费」增值税普票，有的学校强制要求退房时海外酒店前台出具的原版英文 Folio（含入住人姓名、每日房费税费明细、Zero Balance）+ 外币刷卡小票！务必在免费取消截止日前找学院财务老师确认。",
      "在万豪/威斯汀等北美官网或 App 看房时，务必勾选「Show prices with taxes & fees（含税价）」，魁北克住宿税 + 联邦/省税合计可上浮约 19%+。",
      "会期 2/18–2/28 恰逢蒙特利尔冬季灯光节（Montréal en Lumière），会场步行可达，但室外可达 -14°C，善用会场直连的 32 公里地下城 RESO 通勤。",
    ],
  },
  {
    id: "aaai-visa-route",
    topicZh: "签证路径",
    sourceKind: "community_experience",
    titleZh: "关于「学术会议（Business Visitor）」与「普通旅游」路径的客观说明",
    bulletsZh: [
      "按 IRCC 与 AAAI-27 官方指引，受邀出席备案国际会议应按实申报访客签并在 IMM 5257 填入 Special Event Code（27AAAI），由大会名单与官方邀请函直接背书真实参会目的。",
      "群聊中偶有讨论是否走普通旅游路线以规避理工科背景审查——请注意：无论任何路径，IRCC 核心底线都是「如实申报访问目的与背景」，严禁隐瞒真实参会目的、伪造行程或篡改官方文件，否则一旦触发 Misrepresentation 后果远重于审理延迟。",
    ],
  },
];

export const FIELD_GUIDE_ATTRIBUTIONS: FieldGuideAttribution[] = [
  {
    id: "attr-ircc",
    nameZh: "加拿大移民部 IRCC & AAAI-27 官方通知",
    author: "IRCC / AAAI",
    licenseOrTypeZh: "官方一手来源",
    url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/apply-visitor-visa.html",
    contributionZh: "IRCC Secure Account 通道规则、4 MB 槽位上限、IMM 5257/5645/5707 表格要求与 AAAI-27 Special Event Code (27AAAI)。",
  },
  {
    id: "attr-yuwangzhi",
    nameZh: "canada-conference-visa-skill（鱼丸子上海出发加签 AAAI 实战 Skill）",
    repoSlug: "Yuwangzhi/canada-conference-visa-skill",
    author: "@Yuwangzhi",
    licenseOrTypeZh: "MIT License",
    copyrightNotice: "Copyright (c) 2026 canada-conference-visa-skill contributors",
    url: "https://github.com/Yuwangzhi/canada-conference-visa-skill",
    contributionZh: "参考其上传预检检查项设计（已基于 TypeScript / pdf-lib 在浏览器端完全重写）、13 条学生避坑要点、中介把关 5 条红线、无下划线双语证明排版思路与递交 5 大凭证闭环。",
  },
  {
    id: "attr-taron",
    nameZh: "canada-visitor-visa-skill（鹈鹕哥加签 Skill）",
    repoSlug: "Taron0323/canada-visitor-visa-skill",
    author: "@Taron0323（鹈鹕哥）",
    licenseOrTypeZh: "原作者版权所有 · 公开参考引用",
    copyrightNotice: "原作者 @Taron0323 保留原仓库全部权利，本站仅作知识梳理参考与显式链接引用",
    url: "https://github.com/Taron0323/canada-visitor-visa-skill",
    contributionZh: "参考其 4 大编号防混思路、多源资金分层与防重复计算说明要点、父母资助信时态规范、去敏版导师信与未出票行程单表述要点。",
  },
  {
    id: "attr-group",
    nameZh: "AAAI-27 参会群聊信息整理（2026-12-03）",
    author: "@pZ7vk 及 AAAI-27 参会同学",
    licenseOrTypeZh: "社区公开整理 · 参考引用",
    copyrightNotice: "归属原作者 @pZ7vk 及 AAAI-27 参会群社区分享者",
    contributionZh: "参考其从约 6,200 条真实群聊中提炼的 Camera-Ready 细节、早鸟注册 3 件套与邮件「显示图片」提醒、外币卡实测、志愿者规则与高校报销实务。",
  },
];
