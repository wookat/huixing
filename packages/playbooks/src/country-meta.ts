import type { CountryCode } from "./types";

export interface CountryTravelMeta {
  countryCode: CountryCode;
  plugTypeZh: string;
  voltageZh: string;
  dialingCode: string;
  drivingSideZh: "靠右行驶" | "靠左行驶";
  emergencyPolice: string;
  emergencyMedical: string;
  paymentCultureZh: string;
}

const DEFAULT_META: CountryTravelMeta = {
  countryCode: "XX",
  plugTypeZh: "请随身备全球万能转换插头",
  voltageZh: "100V–240V",
  dialingCode: "",
  drivingSideZh: "靠右行驶",
  emergencyPolice: "112 / 911",
  emergencyMedical: "112 / 911",
  paymentCultureZh: "优先备实体芯片 Visa / Mastercard，零货币转换费更省心。",
};

/**
 * 覆盖全球 47 个国际学术会议主办国/地区的真实电源制式、区号、急救与支付文化参数。
 */
export const COUNTRY_TRAVEL_META: Partial<Record<CountryCode, CountryTravelMeta>> = {
  CA: { countryCode: "CA", plugTypeZh: "美标 A / B 型（两扁或两扁一圆，国内两脚扁插可直插）", voltageZh: "120V · 60Hz", dialingCode: "+1", drivingSideZh: "靠右行驶", emergencyPolice: "911", emergencyMedical: "911", paymentCultureZh: "高度非接无现金，Tap Visa/Mastercard 畅行，堂食习惯给税前 15%–18% 小费。" },
  US: { countryCode: "US", plugTypeZh: "美标 A / B 型（国内两脚扁插可直插，三脚需转换器）", voltageZh: "120V · 60Hz", dialingCode: "+1", drivingSideZh: "靠右行驶", emergencyPolice: "911", emergencyMedical: "911", paymentCultureZh: "全程刷芯片信用卡与 Apple Pay，入住酒店需实体信用卡预授权押金。" },
  BR: { countryCode: "BR", plugTypeZh: "巴西 N 型三圆脚（兼容欧标双细圆 C 型，须带转换插头）", voltageZh: "127V / 220V · 60Hz（里约多为 127V）", dialingCode: "+55", drivingSideZh: "靠右行驶", emergencyPolice: "190", emergencyMedical: "192", paymentCultureZh: "商场与 Uber 全程刷 Visa/Mastercard 非接支付，切勿路边换汇或携带大额现金。" },
  JP: { countryCode: "JP", plugTypeZh: "日标 A 型双扁脚（国内两脚扁插直接通用，三脚需转换头）", voltageZh: "100V · 50/60Hz", dialingCode: "+81", drivingSideZh: "靠左行驶", emergencyPolice: "110", emergencyMedical: "119", paymentCultureZh: "iPhone 钱包直开 Suica/ICOCA 刷地铁与便利店，无小费文化，备少量日元现金用于小店。" },
  HK: { countryCode: "HK", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "220V · 50Hz", dialingCode: "+852", drivingSideZh: "靠左行驶", emergencyPolice: "999", emergencyMedical: "999", paymentCultureZh: "港铁与主流商户支持支付宝/微信、银联及 Visa/Mastercard 拍卡，部分老牌茶餐厅只收现金或八达通。" },
  MO: { countryCode: "MO", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "220V · 50Hz", dialingCode: "+853", drivingSideZh: "靠左行驶", emergencyPolice: "999", emergencyMedical: "999", paymentCultureZh: "澳门元（MOP）与港币普遍通用，主流酒店商场及公交支持支付宝/微信与银联。" },
  TW: { countryCode: "TW", plugTypeZh: "美/日标 A / B 型两扁脚（国内两脚扁插可直插，三脚需转换头）", voltageZh: "110V · 60Hz", dialingCode: "+886", drivingSideZh: "靠右行驶", emergencyPolice: "110", emergencyMedical: "119", paymentCultureZh: "大型酒店与捷运支持外币芯片卡与悠游卡，夜市及传统餐饮偏好新台币现金。" },
  RO: { countryCode: "RO", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+40", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "属申根区，当地通用罗马尼亚列伊（RON），市区刷 Visa/Mastercard 顺畅。" },
  LT: { countryCode: "LT", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+370", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "属欧元区与申根区，非接刷卡高度普及。" },
  LU: { countryCode: "LU", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+352", drivingSideZh: "靠右行驶", emergencyPolice: "113 / 112", emergencyMedical: "112", paymentCultureZh: "属欧元区与申根区，全境公共交通免费，刷卡极便捷。" },
  SI: { countryCode: "SI", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+386", drivingSideZh: "靠右行驶", emergencyPolice: "113 / 112", emergencyMedical: "112", paymentCultureZh: "属欧元区与申根区，主流商户均支持非接刷卡。" },
  SK: { countryCode: "SK", plugTypeZh: "欧标 C / E 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+421", drivingSideZh: "靠右行驶", emergencyPolice: "158 / 112", emergencyMedical: "155 / 112", paymentCultureZh: "属欧元区与申根区，布拉迪斯拉发往返维也纳仅约 1 小时。" },
  MT: { countryCode: "MT", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+356", drivingSideZh: "靠左行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "属欧元区与申根区，英标插头、靠左行驶，刷卡普及。" },
  CL: { countryCode: "CL", plugTypeZh: "意/欧标 C / L 型圆脚（双细圆欧标通用）", voltageZh: "220V · 50Hz", dialingCode: "+56", drivingSideZh: "靠右行驶", emergencyPolice: "133", emergencyMedical: "131", paymentCultureZh: "智利比索（CLP）结算，市区与 Uber 高度刷卡。" },
  EG: { countryCode: "EG", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "220V · 50Hz", dialingCode: "+20", drivingSideZh: "靠右行驶", emergencyPolice: "122", emergencyMedical: "123", paymentCultureZh: "正规酒店刷卡便捷，小店与打车备适量埃镑现金。" },
  UY: { countryCode: "UY", plugTypeZh: "意/澳/欧标 C / F / L / I 复合孔", voltageZh: "220V · 50Hz", dialingCode: "+598", drivingSideZh: "靠右行驶", emergencyPolice: "911", emergencyMedical: "911", paymentCultureZh: "乌拉圭比索（UYU），市区刷外币信用卡极普及。" },
  PA: { countryCode: "PA", plugTypeZh: "美标 A / B 型（国内两脚扁插可直插）", voltageZh: "120V · 60Hz", dialingCode: "+507", drivingSideZh: "靠右行驶", emergencyPolice: "911", emergencyMedical: "911", paymentCultureZh: "美元全境直接流通，酒店与 Uber 畅刷外币卡。" },
  BB: { countryCode: "BB", plugTypeZh: "美标 A / B 型", voltageZh: "115V · 50Hz", dialingCode: "+1-246", drivingSideZh: "靠左行驶", emergencyPolice: "211", emergencyMedical: "511", paymentCultureZh: "巴巴多斯元与美元广泛通用，主流酒店刷卡。" },
  SG: { countryCode: "SG", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+65", drivingSideZh: "靠左行驶", emergencyPolice: "999", emergencyMedical: "995", paymentCultureZh: "地铁公交直刷非接 Visa/Mastercard，熟食中心备少量新币现金或支付宝。" },
  GB: { countryCode: "GB", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+44", drivingSideZh: "靠左行驶", emergencyPolice: "999", emergencyMedical: "999", paymentCultureZh: "全城几乎无现金，地铁与公交直拍 Visa/Mastercard 并自动按日封顶。" },
  AU: { countryCode: "AU", plugTypeZh: "澳标 I 型三八字扁脚（与中国大陆三脚插头完全通用！）", voltageZh: "230V · 50Hz", dialingCode: "+61", drivingSideZh: "靠左行驶", emergencyPolice: "000", emergencyMedical: "000", paymentCultureZh: "高度无现金社会，机场线与地铁全线支持非接拍卡；周末部分餐厅加收 10%–15% 附加费。" },
  NZ: { countryCode: "NZ", plugTypeZh: "澳新 I 型三八字扁脚（与中国大陆三脚插头直接通用）", voltageZh: "230V · 50Hz", dialingCode: "+64", drivingSideZh: "靠左行驶", emergencyPolice: "111", emergencyMedical: "111", paymentCultureZh: "支持非接信用卡及银联，小费非强制。" },
  AT: { countryCode: "AT", plugTypeZh: "欧标 C / F 型双圆脚（必备欧标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+43", drivingSideZh: "靠右行驶", emergencyPolice: "133 / 112", emergencyMedical: "144 / 112", paymentCultureZh: "主流刷 Visa/Mastercard，传统咖啡馆/集市备少量欧元零钱；周日超市多停业。" },
  DE: { countryCode: "DE", plugTypeZh: "欧标 C / F 型双圆脚（必备欧标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+49", drivingSideZh: "靠右行驶", emergencyPolice: "110 / 112", emergencyMedical: "112", paymentCultureZh: "大型商户刷卡顺畅，部分餐馆或面包房偏好欧元现金，随身备 €50–100 更稳。" },
  FR: { countryCode: "FR", plugTypeZh: "法标 C / E 型双圆脚（欧标双圆转换头通用）", voltageZh: "230V · 50Hz", dialingCode: "+33", drivingSideZh: "靠右行驶", emergencyPolice: "17 / 112", emergencyMedical: "15 / 112", paymentCultureZh: "非接刷卡极普及，地铁票可用手机 NFC 购买，餐厅标价已含服务费。" },
  IT: { countryCode: "IT", plugTypeZh: "意标 C / F / L 型圆脚（欧标双圆细脚最通用）", voltageZh: "230V · 50Hz", dialingCode: "+39", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "118 / 112", paymentCultureZh: "刷卡普及；酒店入住常另收城市税（City Tax，€3–7/人/晚），记得单独要收据。" },
  ES: { countryCode: "ES", plugTypeZh: "欧标 C / F 型双圆脚（必备欧标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+34", drivingSideZh: "靠右行驶", emergencyPolice: "091 / 112", emergencyMedical: "061 / 112", paymentCultureZh: "几乎所有门店与地铁均支持非接 Visa/Mastercard，无需高额小费。" },
  NL: { countryCode: "NL", plugTypeZh: "欧标 C / F 型双圆脚（必备欧标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+31", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "全境支持 OVpay 拍 Visa/Mastercard 直接坐火车地铁；部分小超市不收现金只收卡。" },
  CH: { countryCode: "CH", plugTypeZh: "瑞士 J 型三细圆脚（双细圆 C 型可插，粗圆 F 型可能插不进！）", voltageZh: "230V · 50Hz", dialingCode: "+41", drivingSideZh: "靠右行驶", emergencyPolice: "117 / 112", emergencyMedical: "144 / 112", paymentCultureZh: "瑞士法郎结算，全境高度刷卡；注意务必选择瑞士本地货币 CHF 扣款避免 DCC 汇损。" },
  BE: { countryCode: "BE", plugTypeZh: "欧标 C / E 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+32", drivingSideZh: "靠右行驶", emergencyPolice: "101 / 112", emergencyMedical: "112", paymentCultureZh: "支持非接 Visa/Mastercard，公交地铁刷卡直通。" },
  PT: { countryCode: "PT", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+351", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "支持非接刷卡，部分街边小店仅限葡萄牙本地卡或现金，备 €50 零钱稳妥。" },
  IE: { countryCode: "IE", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+353", drivingSideZh: "靠左行驶", emergencyPolice: "999 / 112", emergencyMedical: "999 / 112", paymentCultureZh: "欧元区且高度无现金，全境刷 Visa/Mastercard 顺畅。" },
  SE: { countryCode: "SE", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+46", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "全球最彻底的无现金社会，绝大多数餐厅与公交拒收现金，必备芯片外币卡。" },
  DK: { countryCode: "DK", plugTypeZh: "丹麦 K / 欧标 C 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+45", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "高度无现金，全境刷外币卡（选当地货币 DKK 结算）。" },
  FI: { countryCode: "FI", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+358", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "欧元区高度无现金，公交 HSL App 绑定外币卡购票极便捷。" },
  NO: { countryCode: "NO", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+47", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "113", paymentCultureZh: "几乎完全无现金，用 NOK 结算免 DCC，小费非强制。" },
  CZ: { countryCode: "CZ", plugTypeZh: "欧标 C / E 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+420", drivingSideZh: "靠右行驶", emergencyPolice: "158 / 112", emergencyMedical: "155 / 112", paymentCultureZh: "使用捷克克朗（CZK），布拉格地铁电车支持刷非接卡购票，拒选街头高汇损换汇亭。" },
  PL: { countryCode: "PL", plugTypeZh: "欧标 C / E 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+48", drivingSideZh: "靠右行驶", emergencyPolice: "997 / 112", emergencyMedical: "999 / 112", paymentCultureZh: "波兰兹罗提（PLN），非接刷卡极普及，结账选 PLN 原币结算。" },
  GR: { countryCode: "GR", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+30", drivingSideZh: "靠右行驶", emergencyPolice: "100 / 112", emergencyMedical: "166 / 112", paymentCultureZh: "欧元区，法定要求全部商家支持刷卡，备少量现金乘出租车。" },
  HU: { countryCode: "HU", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+36", drivingSideZh: "靠右行驶", emergencyPolice: "107 / 112", emergencyMedical: "104 / 112", paymentCultureZh: "匈牙利福林（HUF），几乎处处支持非接刷卡，切勿在机场大额换现。" },
  HR: { countryCode: "HR", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+385", drivingSideZh: "靠右行驶", emergencyPolice: "192 / 112", emergencyMedical: "194 / 112", paymentCultureZh: "已加入欧元区与申根区，刷外币卡便捷。" },
  IS: { countryCode: "IS", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+354", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "全境几乎无现金（冰岛克朗 ISK），无需兑换现金。" },
  EE: { countryCode: "EE", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+372", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "高度数字化欧元区，非接刷卡全覆盖。" },
  CY: { countryCode: "CY", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+357", drivingSideZh: "靠左行驶", emergencyPolice: "112 / 199", emergencyMedical: "112 / 199", paymentCultureZh: "欧元区，刷卡普及。" },
  TR: { countryCode: "TR", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+90", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "112", paymentCultureZh: "土耳其里拉（TRY），市区刷外币卡便捷，公交需办 Istanbulkart。" },
  KR: { countryCode: "KR", plugTypeZh: "德/韩标 C / F 型双粗圆脚（必备欧标/韩标转换头）", voltageZh: "220V · 60Hz", dialingCode: "+82", drivingSideZh: "靠右行驶", emergencyPolice: "112", emergencyMedical: "119", paymentCultureZh: "高度刷卡且大量门店支持支付宝/微信；地铁公交用 T-money 交通卡（现金充值）。" },
  AE: { countryCode: "AE", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+971", drivingSideZh: "靠右行驶", emergencyPolice: "999", emergencyMedical: "998", paymentCultureZh: "阿联酋迪拉姆（AED），刷 Visa/Mastercard 及支付宝极普及。" },
  TH: { countryCode: "TH", plugTypeZh: "泰标 A / B / C 复合孔（国内两脚扁插直插通用）", voltageZh: "220V · 50Hz", dialingCode: "+66", drivingSideZh: "靠左行驶", emergencyPolice: "191", emergencyMedical: "1669", paymentCultureZh: "7-11 与大商场支持支付宝/微信及刷卡；夜市与轻轨备适量泰铢现金。" },
  MY: { countryCode: "MY", plugTypeZh: "英标 G 型三方脚（必备英标转换插头）", voltageZh: "240V · 50Hz", dialingCode: "+60", drivingSideZh: "靠左行驶", emergencyPolice: "999", emergencyMedical: "999", paymentCultureZh: "Grab 打车绑外币卡或支付宝极顺畅，大商户普遍支持支付宝/Visa。" },
  VN: { countryCode: "VN", plugTypeZh: "A / C 型复合孔（国内两脚扁插通用）", voltageZh: "220V · 50Hz", dialingCode: "+84", drivingSideZh: "靠右行驶", emergencyPolice: "113", emergencyMedical: "115", paymentCultureZh: "Grab 打车绑外币卡最稳，酒店商场刷卡，街头餐馆备少量越南盾现金。" },
  ID: { countryCode: "ID", plugTypeZh: "欧标 C / F 型双圆脚", voltageZh: "230V · 50Hz", dialingCode: "+62", drivingSideZh: "靠左行驶", emergencyPolice: "110", emergencyMedical: "118 / 119", paymentCultureZh: "Grab/Gojek 绑外币卡便捷，小店备印尼盾现金。" },
  IN: { countryCode: "IN", plugTypeZh: "印标 C / D / M 型三圆脚（建议带万能转换插头）", voltageZh: "230V · 50Hz", dialingCode: "+91", drivingSideZh: "靠左行驶", emergencyPolice: "112 / 100", emergencyMedical: "112 / 108", paymentCultureZh: "正规酒店、连锁餐厅与 Uber 支持外币信用卡，随身备适量卢比现金。" },
  KH: { countryCode: "KH", plugTypeZh: "A / C / G 型复合孔", voltageZh: "230V · 50Hz", dialingCode: "+855", drivingSideZh: "靠右行驶", emergencyPolice: "117", emergencyMedical: "119", paymentCultureZh: "美元现金与当地瑞尔通用，大型酒店支持 Visa/Mastercard。" },
  MX: { countryCode: "MX", plugTypeZh: "美标 A / B 型（国内两脚扁插可直插）", voltageZh: "127V · 60Hz", dialingCode: "+52", drivingSideZh: "靠右行驶", emergencyPolice: "911", emergencyMedical: "911", paymentCultureZh: "市区酒店、餐厅与 Uber 畅刷外币卡，堂食常给 10%–15% 小费。" },
  AR: { countryCode: "AR", plugTypeZh: "澳标 I 型（中国三脚通用）与欧标 C 型并存", voltageZh: "220V · 50Hz", dialingCode: "+54", drivingSideZh: "靠右行驶", emergencyPolice: "911", emergencyMedical: "107", paymentCultureZh: "外币 Visa/Mastercard 自动按 MEP 优惠汇率结算，刷卡远比换现划算。" },
  CR: { countryCode: "CR", plugTypeZh: "美标 A / B 型（国内两脚扁插可直插）", voltageZh: "120V · 60Hz", dialingCode: "+506", drivingSideZh: "靠右行驶", emergencyPolice: "911", emergencyMedical: "911", paymentCultureZh: "刷 Visa/Mastercard 普及，美元小钞亦可流通。" },
  MA: { countryCode: "MA", plugTypeZh: "欧标 C / E 型双圆脚", voltageZh: "220V · 50Hz", dialingCode: "+212", drivingSideZh: "靠右行驶", emergencyPolice: "19 / 112", emergencyMedical: "15 / 112", paymentCultureZh: "酒店与连锁商场刷卡，老城麦地那与出租车需当地迪拉姆现金。" },
  ZA: { countryCode: "ZA", plugTypeZh: "南非特有大三圆脚 M / N 型（务必自备南非专用转换插头！）", voltageZh: "230V · 50Hz", dialingCode: "+27", drivingSideZh: "靠左行驶", emergencyPolice: "10111", emergencyMedical: "10177", paymentCultureZh: "酒店、商场与 Uber 高度刷卡，出行优先用 Uber 避免晚间独行。" },
  CN: { countryCode: "CN", plugTypeZh: "国标 A / I 型（无需转换插头）", voltageZh: "220V · 50Hz", dialingCode: "+86", drivingSideZh: "靠右行驶", emergencyPolice: "110", emergencyMedical: "120", paymentCultureZh: "全程微信/支付宝支付与 12306 高铁电子客票无缝衔接。" },
};

export function resolveCountryTravelMeta(countryCode: CountryCode): CountryTravelMeta {
  return COUNTRY_TRAVEL_META[countryCode] ?? { ...DEFAULT_META, countryCode };
}
