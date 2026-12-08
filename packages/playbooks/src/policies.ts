import type {
  CountryAllowanceCap,
  CountryCode,
  OfficialCountryStandard,
  UniversityCatalogRecord,
  UniversityPolicy,
} from "./types";
import { EXTRA_VERIFIED_EDU_DOMAINS, UNIVERSITY_CATALOG, UNIVERSITY_CATALOG_STATS } from "./universities.generated";
import { getUniversityCampuses } from "./university-campuses";

export { EXTRA_VERIFIED_EDU_DOMAINS, UNIVERSITY_CATALOG, UNIVERSITY_CATALOG_STATS };

/**
 * 财政部、外交部《因公临时出国经费管理办法》（财行〔2013〕516 号）及《财行〔2017〕434 号》
 * 厅局级以下分国家、分城市、原币种法定上限（覆盖全球 28 个主要顶会主办国及港澳/内地参考）。
 */
export const OFFICIAL_COUNTRY_STANDARDS: Record<CountryCode, OfficialCountryStandard> = {
  CA: { countryCode: "CA", countryNameZh: "加拿大", cityScopeZh: "蒙特利尔 / 多伦多 / 渥太华 / 卡尔加里（温哥华 $240 / 其他 $190）", currency: "USD", currencySymbol: "$", lodging: 210, food: 55, incidental: 45, docRefZh: "财行〔2017〕434 号调整", noteZh: "温哥华 $240/晚，渥太华/多伦多/蒙特利尔/卡尔加里 $210/晚，其余城市 $190/晚；住宿凭发票上限内实报实销。" },
  US: { countryCode: "US", countryNameZh: "美国", cityScopeZh: "美国其他城市档（纽约 $270 / 华盛顿芝加哥 $260 / 旧金山洛杉矶 $250 / 波士顿 $230）", currency: "USD", currencySymbol: "$", lodging: 200, food: 55, incidental: 45, docRefZh: "财行〔2017〕434 号调整", noteZh: "纽约 $270、华盛顿/芝加哥 $260、洛杉矶/旧金山 $250、波士顿 $230；西雅图/丹佛/圣地亚哥等其余城市执行 $200/晚。" },
  AT: { countryCode: "AT", countryNameZh: "奥地利", cityScopeZh: "维也纳", currency: "EUR", currencySymbol: "€", lodging: 140, food: 60, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "法定计价币种为欧元（EUR）；超额部分须个人自理或事前审批。" },
  DE: { countryCode: "DE", countryNameZh: "德国", cityScopeZh: "柏林/汉堡 €150（法兰克福 €180 / 慕尼黑 €170 / 其他 €120）", currency: "EUR", currencySymbol: "€", lodging: 150, food: 60, incidental: 38, docRefZh: "财行〔2017〕434 号调整", noteZh: "法兰克福 €180/晚、慕尼黑 €170/晚、柏林/汉堡 €150/晚、其余城市 €120/晚，属申根签证体系。" },
  FR: { countryCode: "FR", countryNameZh: "法国", cityScopeZh: "巴黎 €180（里昂/马赛/尼斯/斯特拉斯堡 €160 / 其他 €150）", currency: "EUR", currencySymbol: "€", lodging: 180, food: 60, incidental: 38, docRefZh: "财行〔2017〕434 号调整", noteZh: "巴黎 €180/晚、马赛/里昂/尼斯/斯特拉斯堡 €160/晚、其余城市 €150/晚；巴黎展会季建议尽早锁房或拼房。" },
  IT: { countryCode: "IT", countryNameZh: "意大利", cityScopeZh: "罗马 / 米兰 / 威尼斯", currency: "EUR", currencySymbol: "€", lodging: 140, food: 65, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "法定原币种欧元 €140/晚，需注意意大利城市税（City Tax）常要求前台另付并单独开票。" },
  ES: { countryCode: "ES", countryNameZh: "西班牙", cityScopeZh: "巴塞罗那 / 马德里", currency: "EUR", currencySymbol: "€", lodging: 135, food: 60, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "法定原币种欧元 €135/晚，巴塞罗那会议旺季建议拼房控在红线内。" },
  NL: { countryCode: "NL", countryNameZh: "荷兰", cityScopeZh: "阿姆斯特丹 / 鹿特丹", currency: "EUR", currencySymbol: "€", lodging: 150, food: 60, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "法定原币种欧元 €150/晚，阿姆斯特丹市区房价偏高可沿地铁线选房。" },
  CH: { countryCode: "CH", countryNameZh: "瑞士", cityScopeZh: "苏黎世 / 日内瓦 / 洛桑", currency: "USD", currencySymbol: "$", lodging: 230, food: 90, incidental: 50, docRefZh: "财行〔2017〕434 号调整", noteZh: "财政部调整表按美元计价 $230/晚；当地物价极高，优先确认拼房与学生资助。" },
  BE: { countryCode: "BE", countryNameZh: "比利时", cityScopeZh: "布鲁塞尔 / 安特卫普", currency: "EUR", currencySymbol: "€", lodging: 150, food: 55, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "法定原币种欧元 €150/晚，申根区内乘高铁往返巴黎/阿姆斯特丹极便捷。" },
  PT: { countryCode: "PT", countryNameZh: "葡萄牙", cityScopeZh: "里斯本 / 波尔图", currency: "EUR", currencySymbol: "€", lodging: 130, food: 55, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "法定原币种欧元 €130/晚，欧洲性价比高，住宿容易控制在红线内。" },
  IE: { countryCode: "IE", countryNameZh: "爱尔兰", cityScopeZh: "都柏林", currency: "EUR", currencySymbol: "€", lodging: 140, food: 60, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "注意爱尔兰不属于申根区，须单独办理爱尔兰签证（不可凭申根签入境）。" },
  GB: { countryCode: "GB", countryNameZh: "英国", cityScopeZh: "伦敦 £200（曼彻斯特/爱丁堡 £140 / 其他 £125）", currency: "GBP", currencySymbol: "£", lodging: 200, food: 45, incidental: 35, docRefZh: "财行〔2017〕434 号调整", noteZh: "伦敦住宿费调增至 £200/晚，曼彻斯特/爱丁堡 £140/晚，其余城市 £125/晚；法定币种为英镑（GBP）。" },
  SE: { countryCode: "SE", countryNameZh: "瑞典", cityScopeZh: "斯德哥尔摩 / 哥德堡", currency: "USD", currencySymbol: "$", lodging: 200, food: 80, incidental: 45, docRefZh: "财行〔2013〕516 号", noteZh: "北欧无现金社会普及，出境务必备好实体芯片 Visa/Mastercard。" },
  DK: { countryCode: "DK", countryNameZh: "丹麦", cityScopeZh: "哥本哈根", currency: "USD", currencySymbol: "$", lodging: 190, food: 70, incidental: 45, docRefZh: "财行〔2013〕516 号", noteZh: "申根签证体系，哥本哈根机场地铁 15 分钟直达市中心。" },
  FI: { countryCode: "FI", countryNameZh: "芬兰", cityScopeZh: "赫尔辛基", currency: "EUR", currencySymbol: "€", lodging: 150, food: 60, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "法定原币种欧元 €150/晚，冬季参会需备极寒防滑鞋与保暖层。" },
  CZ: { countryCode: "CZ", countryNameZh: "捷克", cityScopeZh: "布拉格", currency: "EUR", currencySymbol: "€", lodging: 120, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区，当地流通捷克克朗但财政部差标以欧元结算。" },
  PL: { countryCode: "PL", countryNameZh: "波兰", cityScopeZh: "华沙 / 克拉科夫", currency: "EUR", currencySymbol: "€", lodging: 120, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区，食宿成本在欧洲偏低，容易满足高校报销标准。" },
  GR: { countryCode: "GR", countryNameZh: "希腊", cityScopeZh: "雅典 / 塞萨洛尼基", currency: "EUR", currencySymbol: "€", lodging: 125, food: 55, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区，夏季海滨旺季酒店涨价明显，务必提前锁定免费取消房。" },
  SG: { countryCode: "SG", countryNameZh: "新加坡", cityScopeZh: "新加坡全境", currency: "USD", currencySymbol: "$", lodging: 220, food: 55, incidental: 40, docRefZh: "财行〔2013〕516 号", noteZh: "免签入境 30 天内参会，仍须走完本校因公审批及出入境记录留存方可报销。" },
  JP: { countryCode: "JP", countryNameZh: "日本", cityScopeZh: "东京 ¥20,000（大阪/京都 ¥18,000 / 福冈札幌名古屋 ¥14,000）", currency: "JPY", currencySymbol: "¥", lodging: 20000, food: 10000, incidental: 5000, docRefZh: "财行〔2017〕434 号调整", noteZh: "法定币种为日元（JPY）；东京 ¥20,000/晚，大阪/京都 ¥18,000/晚，福冈/札幌/名古屋/长崎 ¥14,000/晚，新潟 ¥11,000/晚，其他城市 ¥9,000/晚。" },
  KR: { countryCode: "KR", countryNameZh: "韩国", cityScopeZh: "首尔 $180（其他城市 $150）", currency: "USD", currencySymbol: "$", lodging: 180, food: 70, incidental: 35, docRefZh: "财行〔2017〕434 号调整", noteZh: "首尔标准 $180/晚，釜山/济州/大邱等其他城市 $150/晚；需提前 3–4 周办理短期学术/商务签。" },
  AU: { countryCode: "AU", countryNameZh: "澳大利亚", cityScopeZh: "悉尼 / 墨尔本 / 布里斯班", currency: "USD", currencySymbol: "$", lodging: 210, food: 60, incidental: 45, docRefZh: "财行〔2013〕516 号", noteZh: "在线递交 600 访客电子签（ImmiAccount），建议提前 6–8 周提交。" },
  AE: { countryCode: "AE", countryNameZh: "阿联酋", cityScopeZh: "迪拜 / 阿布扎比", currency: "USD", currencySymbol: "$", lodging: 210, food: 55, incidental: 40, docRefZh: "财行〔2013〕516 号", noteZh: "中国公民免签入境 30 天，因公参会仍须先完成校内出国审批与批件。" },
  TH: { countryCode: "TH", countryNameZh: "泰国", cityScopeZh: "曼谷 / 清迈", currency: "USD", currencySymbol: "$", lodging: 120, food: 45, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "中泰互免签证，酒店与餐饮性价比高；注意因公审批必须“先批后行”。" },
  MY: { countryCode: "MY", countryNameZh: "马来西亚", cityScopeZh: "吉隆坡 / 槟城", currency: "USD", currencySymbol: "$", lodging: 120, food: 45, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "免签入境 30 天，入境前 3 天须在线填报 MDAC 电子入境卡。" },
  HK: { countryCode: "HK", countryNameZh: "中国香港", cityScopeZh: "中国香港全境", currency: "HKD", currencySymbol: "HK$", lodging: 1900, food: 480, incidental: 280, docRefZh: "财行〔2017〕434 号调整", noteZh: "财行〔2017〕434 号调整香港住宿费上限至 HK$1,900/晚；赴港公费参会需办理因公往来港澳通行证及赴港签注（勿混用旅游签注报销）。" },
  MO: { countryCode: "MO", countryNameZh: "中国澳门", cityScopeZh: "中国澳门全境", currency: "HKD", currencySymbol: "HK$", lodging: 1200, food: 480, incidental: 280, docRefZh: "财行〔2017〕434 号调整", noteZh: "澳门住宿费上限为 HK$1,200/晚；公费参会须办理因公往来港澳通行证及澳门学术签注。" },
  TW: { countryCode: "TW", countryNameZh: "中国台湾", cityScopeZh: "中国台北 / 新竹 / 高雄 / 台南", currency: "USD", currencySymbol: "$", lodging: 160, food: 55, incidental: 40, docRefZh: "因公临时赴台经费标准参考", noteZh: "中国内地高校师生赴台参会须办理《大陆居民往来台湾通行证》及台湾方面学术专业入台证，建议提前 6–8 周走校港澳台办审批。" },
  CN: { countryCode: "CN", countryNameZh: "中国内地", cityScopeZh: "京沪深穗等国内会议城市", currency: "CNY", currencySymbol: "¥", lodging: 500, food: 100, incidental: 80, docRefZh: "中央和国家机关差旅费管理办法参考", noteZh: "国内举办的国际学术会议按国内差旅标准报销（京沪深约 ¥500/晚，一般省会约 ¥380–450/晚）。" },
  BR: { countryCode: "BR", countryNameZh: "巴西", cityScopeZh: "里约热内卢 / 圣保罗", currency: "USD", currencySymbol: "$", lodging: 190, food: 55, incidental: 40, docRefZh: "财行〔2013〕516 号", noteZh: "持中国普通护照短期参会/商务免签 30 天（巴西外交部已官宣延至 2028-12-31）；南美航程较长，建议经马德里/迪拜/多哈中转避开美签，并提前办妥校内因公批件。" },
  MX: { countryCode: "MX", countryNameZh: "墨西哥", cityScopeZh: "墨西哥城 / 坎昆", currency: "USD", currencySymbol: "$", lodging: 165, food: 50, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "持有有效美国/加拿大/申根/英国/日本多次签证通常可免签入境墨西哥（出行前请核验最新领馆公告）。" },
  MA: { countryCode: "MA", countryNameZh: "摩洛哥", cityScopeZh: "拉巴特 / 马拉喀什 / 丹吉尔", currency: "USD", currencySymbol: "$", lodging: 160, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "中国公民免签入境摩洛哥（最长 90 天），因公参会仍须先完成校内审批批件。" },
  IN: { countryCode: "IN", countryNameZh: "印度", cityScopeZh: "新德里 / 班加罗尔 / 果阿", currency: "USD", currencySymbol: "$", lodging: 165, food: 45, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "须办理印度会议签证（Conference Visa），通常需要主办方协调政治许可，建议提前 2 个月启动。" },
  VN: { countryCode: "VN", countryNameZh: "越南", cityScopeZh: "河内 / 岘港 / 胡志明市", currency: "USD", currencySymbol: "$", lodging: 110, food: 40, incidental: 30, docRefZh: "财行〔2013〕516 号", noteZh: "可在线申请越南电子签（e-Visa），约 3–5 个工作日出签；注意新版护照电子签需另纸打印。" },
  CY: { countryCode: "CY", countryNameZh: "塞浦路斯", cityScopeZh: "利马索尔 / 帕福斯", currency: "EUR", currencySymbol: "€", lodging: 120, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "塞浦路斯目前非申根区成员，须单独办理塞浦路斯签证或持有有效多次申根签证（按领馆最新政策核验）。" },
  NZ: { countryCode: "NZ", countryNameZh: "新西兰", cityScopeZh: "奥克兰 / 惠灵顿 / 汉密尔顿", currency: "USD", currencySymbol: "$", lodging: 180, food: 55, incidental: 40, docRefZh: "财行〔2013〕516 号", noteZh: "新西兰移民局在线网申访客签（Visitor Visa），建议提前 6–8 周提交并附学校在读与资助信。" },
  ID: { countryCode: "ID", countryNameZh: "印度尼西亚", cityScopeZh: "巴厘岛 / 万隆 / 雅加达", currency: "USD", currencySymbol: "$", lodging: 140, food: 45, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "支持电子落地签（e-VOA）或提前在线申请会议签，因公参会请以校外事审批签证类型为准。" },
  TR: { countryCode: "TR", countryNameZh: "土耳其", cityScopeZh: "伊斯坦布尔 / 安塔利亚", currency: "USD", currencySymbol: "$", lodging: 145, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "支持土耳其官方电子签（e-Visa），几分钟即可出签；伊斯坦布尔机场为欧亚大型中转枢纽。" },
  HU: { countryCode: "HU", countryNameZh: "匈牙利", cityScopeZh: "布达佩斯", currency: "EUR", currencySymbol: "€", lodging: 120, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根签证区，布达佩斯有北京/上海/重庆/宁波等多条国内直飞航线。" },
  HR: { countryCode: "HR", countryNameZh: "克罗地亚", cityScopeZh: "杜布罗夫尼克 / 萨格勒布", currency: "EUR", currencySymbol: "€", lodging: 130, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "已加入申根区与欧元区，可凭有效申根签证直接入境。" },
  NO: { countryCode: "NO", countryNameZh: "挪威", cityScopeZh: "奥斯陆 / 特隆赫姆", currency: "USD", currencySymbol: "$", lodging: 210, food: 75, incidental: 45, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区但非欧元区（通用挪威克朗），全境几乎无现金支付，必备免货币转换费实体芯片卡。" },
  IS: { countryCode: "IS", countryNameZh: "冰岛", cityScopeZh: "雷克雅未克", currency: "USD", currencySymbol: "$", lodging: 200, food: 70, incidental: 45, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区，住宿与餐饮物价偏高，建议尽早锁定可免费取消酒店或同性拼房。" },
  EE: { countryCode: "EE", countryNameZh: "爱沙尼亚", cityScopeZh: "塔林", currency: "EUR", currencySymbol: "€", lodging: 120, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区与欧元区，经赫尔辛基或北欧/德国枢纽转机最便捷。" },
  RO: { countryCode: "RO", countryNameZh: "罗马尼亚", cityScopeZh: "布加勒斯特", currency: "EUR", currencySymbol: "€", lodging: 120, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "已全面加入申根区，可凭有效申根签证入境。" },
  LT: { countryCode: "LT", countryNameZh: "立陶宛", cityScopeZh: "维尔纽斯 / 考纳斯", currency: "EUR", currencySymbol: "€", lodging: 120, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区与欧元区，须提前申请申根短期学术商务签证。" },
  LU: { countryCode: "LU", countryNameZh: "卢森堡", cityScopeZh: "卢森堡市", currency: "EUR", currencySymbol: "€", lodging: 160, food: 60, incidental: 38, docRefZh: "财行〔2017〕434 号调整", noteZh: "属申根区与欧元区，全境公共交通免费。" },
  SI: { countryCode: "SI", countryNameZh: "斯洛文尼亚", cityScopeZh: "卢布尔雅那 / 马里博尔", currency: "EUR", currencySymbol: "€", lodging: 125, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区与欧元区，邻近维也纳与威尼斯机场。" },
  SK: { countryCode: "SK", countryNameZh: "斯洛伐克", cityScopeZh: "布拉迪斯拉发", currency: "EUR", currencySymbol: "€", lodging: 120, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区与欧元区，飞抵维也纳机场转巴士约 1 小时直达布拉迪斯拉发。" },
  MT: { countryCode: "MT", countryNameZh: "马耳他", cityScopeZh: "瓦莱塔", currency: "EUR", currencySymbol: "€", lodging: 130, food: 55, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "属申根区与欧元区，夏季地中海旺季务必提前锁定免费取消房。" },
  AR: { countryCode: "AR", countryNameZh: "阿根廷", cityScopeZh: "布宜诺斯艾利斯", currency: "USD", currencySymbol: "$", lodging: 185, food: 55, incidental: 40, docRefZh: "财行〔2013〕516 号", noteZh: "持有有效美签或申根签可在线申请 AVE 电子旅行授权；否则须提前向驻华领馆面签。" },
  UY: { countryCode: "UY", countryNameZh: "乌拉圭", cityScopeZh: "蒙得维的亚", currency: "USD", currencySymbol: "$", lodging: 165, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "持有有效美/加/英/申根签证满足条件可免签入境，否则须提前向驻华使领馆申请签证。" },
  CL: { countryCode: "CL", countryNameZh: "智利", cityScopeZh: "圣地亚哥 / 瓦尔帕莱索", currency: "USD", currencySymbol: "$", lodging: 175, food: 55, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "持有有效期 ≥ 6 个月的有效美签或加签可免签入境智利；否则须提前申请智利签证。" },
  PA: { countryCode: "PA", countryNameZh: "巴拿马", cityScopeZh: "巴拿马城", currency: "USD", currencySymbol: "$", lodging: 170, food: 50, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "持有有效且已使用过的美/加/英/申根/澳多次签证可免签入境 30 天，否则须提前申请巴拿马签证。" },
  BB: { countryCode: "BB", countryNameZh: "巴巴多斯", cityScopeZh: "布里奇顿", currency: "USD", currencySymbol: "$", lodging: 180, food: 55, incidental: 38, docRefZh: "财行〔2013〕516 号", noteZh: "中国公民持普通护照免签入境巴巴多斯最多 30 天；注意经美国/加拿大转机需对应过境或访问签证。" },
  EG: { countryCode: "EG", countryNameZh: "埃及", cityScopeZh: "开罗 / 沙姆沙伊赫", currency: "USD", currencySymbol: "$", lodging: 155, food: 45, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "支持落地签或提前向埃及驻华使领馆办理签证，公费出访须先办妥校内审批批件。" },
  ZA: { countryCode: "ZA", countryNameZh: "南非", cityScopeZh: "开普敦 / 约翰内斯堡", currency: "USD", currencySymbol: "$", lodging: 165, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "需提前 4–6 周通过签证中心递签；在当地注意夜间结伴乘正规网约车（Uber）。" },
  KH: { countryCode: "KH", countryNameZh: "柬埔寨", cityScopeZh: "暹粒 / 金边", currency: "USD", currencySymbol: "$", lodging: 110, food: 40, incidental: 30, docRefZh: "财行〔2013〕516 号", noteZh: "支持在线电子签（e-Visa）与落地签，当地美元与瑞尔通用。" },
  CR: { countryCode: "CR", countryNameZh: "哥斯达黎加", cityScopeZh: "圣何塞（哥斯达黎加）", currency: "USD", currencySymbol: "$", lodging: 160, food: 50, incidental: 35, docRefZh: "财行〔2013〕516 号", noteZh: "持有有效美签或加拿大多次签证通常可免签入境 30 天，出行前请核验最新要求。" },
  XX: { countryCode: "XX", countryNameZh: "线上 / 待官宣", cityScopeZh: "线上参会或举办地待官宣", currency: "USD", currencySymbol: "$", lodging: 180, food: 50, incidental: 35, docRefZh: "财政部因公临时出国通用参考", noteZh: "该届会议目前为线上形式或举办城市尚未最终官宣，请以大会官网最新通知为准。" },
};

/**
 * 系统自动分城匹配法定差标（财行〔2013〕516 号 / 财行〔2017〕434 号）：
 * 不需要用户自己查阅纽约/伦敦/东京/首尔等一二线城市差档，系统按城市名自动套用精确上限。
 */
export function resolveCityAdjustedStandard(
  countryCode: CountryCode,
  cityZh: string,
  placeRaw = ""
): OfficialCountryStandard {
  const base = OFFICIAL_COUNTRY_STANDARDS[countryCode] ?? OFFICIAL_COUNTRY_STANDARDS.XX;
  const hay = `${cityZh} ${placeRaw}`.toLowerCase();

  if (countryCode === "US") {
    if (/纽约|new york|brooklyn|manhattan/.test(hay)) {
      return { ...base, lodging: 270, cityScopeZh: "美国 · 纽约（特档 $270/晚）" };
    }
    if (/华盛顿|芝加哥|washington|arlington|alexandria|college park|chicago/.test(hay)) {
      return { ...base, lodging: 260, cityScopeZh: "美国 · 华盛顿/芝加哥（高档 $260/晚）" };
    }
    if (/旧金山|洛杉矶|硅谷|圣何塞|圣克拉拉|奥克兰|欧文|亨廷顿|帕洛阿尔托|san francisco|los angeles|anaheim|santa clara|san jose|oakland|irvine|huntington|palo alto|menlo park|santa cruz/.test(hay)) {
      return { ...base, lodging: 250, cityScopeZh: "美国 · 旧金山/洛杉矶（高档 $250/晚）" };
    }
    if (/波士顿|boston|cambridge/.test(hay)) {
      return { ...base, lodging: 230, cityScopeZh: "美国 · 波士顿（高档 $230/晚）" };
    }
    return { ...base, lodging: 200, cityScopeZh: `美国 · ${cityZh || "其他城市"}（标准档 $200/晚）` };
  }

  if (countryCode === "CA") {
    if (/温哥华|vancouver/.test(hay)) {
      return { ...base, lodging: 240, cityScopeZh: "加拿大 · 温哥华（$240/晚）" };
    }
    if (/渥太华|多伦多|蒙特利尔|卡尔加里|ottawa|toronto|montr[eé]al|calgary/.test(hay)) {
      return { ...base, lodging: 210, cityScopeZh: `加拿大 · ${cityZh || "重点城市"}（$210/晚）` };
    }
    return { ...base, lodging: 190, cityScopeZh: `加拿大 · ${cityZh || "其他城市"}（$190/晚）` };
  }

  if (countryCode === "DE") {
    if (/法兰克福|frankfurt/.test(hay)) {
      return { ...base, lodging: 180, cityScopeZh: "德国 · 法兰克福（€180/晚）" };
    }
    if (/慕尼黑|munich|m[uü]nchen/.test(hay)) {
      return { ...base, lodging: 170, cityScopeZh: "德国 · 慕尼黑（€170/晚）" };
    }
    if (/柏林|汉堡|berlin|hamburg/.test(hay)) {
      return { ...base, lodging: 150, cityScopeZh: `德国 · ${cityZh || "柏林/汉堡"}（€150/晚）` };
    }
    return { ...base, lodging: 120, cityScopeZh: `德国 · ${cityZh || "其他城市"}（€120/晚）` };
  }

  if (countryCode === "FR") {
    if (/巴黎|paris/.test(hay)) {
      return { ...base, lodging: 180, cityScopeZh: "法国 · 巴黎（€180/晚）" };
    }
    if (/马赛|里昂|尼斯|斯特拉斯堡|marseille|lyon|nice|strasbourg/.test(hay)) {
      return { ...base, lodging: 160, cityScopeZh: `法国 · ${cityZh || "重点城市"}（€160/晚）` };
    }
    return { ...base, lodging: 150, cityScopeZh: `法国 · ${cityZh || "其他城市"}（€150/晚）` };
  }

  if (countryCode === "GB") {
    if (/伦敦|london|egham/.test(hay)) {
      return { ...base, lodging: 200, cityScopeZh: "英国 · 伦敦（£200/晚）" };
    }
    if (/曼彻斯特|爱丁堡|manchester|edinburgh/.test(hay)) {
      return { ...base, lodging: 140, cityScopeZh: `英国 · ${cityZh || "曼彻斯特/爱丁堡"}（£140/晚）` };
    }
    return { ...base, lodging: 125, cityScopeZh: `英国 · ${cityZh || "其他城市"}（£125/晚）` };
  }

  if (countryCode === "JP") {
    if (/东京|横滨|千叶|tokyo|yokohama|chiba/.test(hay)) {
      return { ...base, lodging: 20000, cityScopeZh: "日本 · 东京首都圈（¥20,000/晚）" };
    }
    if (/大阪|京都|神户|奈良|osaka|kyoto|kobe|nara/.test(hay)) {
      return { ...base, lodging: 18000, cityScopeZh: `日本 · ${cityZh || "大阪/京都"}（¥18,000/晚）` };
    }
    if (/福冈|札幌|名古屋|长崎|fukuoka|sapporo|nagoya|nagasaki/.test(hay)) {
      return { ...base, lodging: 14000, cityScopeZh: `日本 · ${cityZh || "福冈/札幌/名古屋"}（¥14,000/晚）` };
    }
    if (/新潟|niigata/.test(hay)) {
      return { ...base, lodging: 11000, cityScopeZh: "日本 · 新潟（¥11,000/晚）" };
    }
    return { ...base, lodging: 9000, cityScopeZh: `日本 · ${cityZh || "其他城市"}（¥9,000/晚）` };
  }

  if (countryCode === "KR") {
    if (/首尔|仁川|水原|seoul|incheon|suwon/.test(hay)) {
      return { ...base, lodging: 180, cityScopeZh: "韩国 · 首尔首都圈（$180/晚）" };
    }
    return { ...base, lodging: 150, cityScopeZh: `韩国 · ${cityZh || "首尔以外城市"}（$150/晚）` };
  }

  if (countryCode === "MO") {
    return { ...base, lodging: 1200, cityScopeZh: "中国澳门（HK$1,200/晚）" };
  }

  if (countryCode === "HK") {
    if (/澳门|macau|macao/.test(hay)) {
      return { ...base, lodging: 1200, cityScopeZh: "中国澳门（HK$1,200/晚）" };
    }
    return { ...base, lodging: 1900, cityScopeZh: "中国香港（HK$1,900/晚）" };
  }

  if (countryCode === "CN") {
    if (/北京|上海|深圳|广州|杭州|beijing|shanghai|shenzhen|guangzhou|hangzhou/.test(hay)) {
      return { ...base, lodging: 500, cityScopeZh: `国内一线/强省会 · ${cityZh}（参考 ¥500/晚）` };
    }
    return { ...base, lodging: 400, cityScopeZh: `国内会议城市 · ${cityZh || "中国内地"}（参考 ¥400/晚）` };
  }

  return base;
}

const APPROX_USD_RATE: Record<OfficialCountryStandard["currency"], number> = {
  USD: 1,
  EUR: 1.09,
  GBP: 1.3,
  JPY: 0.0067,
  CHF: 1.17,
  HKD: 0.128,
  CNY: 0.15,
};

function buildBaseCountryCaps(): Record<CountryCode, CountryAllowanceCap> {
  const out = {} as Record<CountryCode, CountryAllowanceCap>;
  for (const [k, std] of Object.entries(OFFICIAL_COUNTRY_STANDARDS) as Array<[CountryCode, OfficialCountryStandard]>) {
    const r = APPROX_USD_RATE[std.currency];
    out[k] = {
      lodgingUsd: Math.round(std.lodging * r),
      foodUsd: Math.round(std.food * r),
      incidentalUsd: Math.round(std.incidental * r),
    };
  }
  return out;
}

const BASE_COUNTRY_CAPS = buildBaseCountryCaps();

const PROFILE_RULES = {
  c9: {
    requireGovProcurement: true,
    studentAllowanceRuleZh: "导师纵向科研经费有正式批件可按国标包干；研究生院会议专项通常按定额资助、不含伙食公杂",
    splitFolioPolicyZh: "拼房须向酒店前台分别开具两张 50/50 独立零余额水单（含各自护照拼音）",
    stipendHintZh: "校级研究生国际会议资助通常区分亚洲/欧美封顶，CCF-A 及口头报告优先资助",
  },
  ministerial: {
    requireGovProcurement: true,
    studentAllowanceRuleZh: "导师科研经费按出入境自然天数参照国标核算（含餐必扣）；部分学院专项对学生按 50%–70% 折算或仅报旅费注册费",
    splitFolioPolicyZh: "优先要求分拆独立水单；若酒店无法拆单须在同张水单登记双方姓名并附分摊说明",
    stipendHintZh: "部分高校要求财政性资金走政府采购机票管理网（GPTicket）出票，购票前先向财务处确认",
  },
  provincial: {
    requireGovProcurement: false,
    studentAllowanceRuleZh: "走纵向课题参照省财政转发的 516 号文上限；校级学生专项多为定额包干（优先报注册费与机票，一般不发公杂）",
    splitFolioPolicyZh: "建议入住首日确认前台可分拆双人水单，并保留本人刷卡或向同伴转账留痕",
    stipendHintZh: "省属高校多实行「研究生院定额补贴 + 导师科研经费补齐差额」模式，出境前务必先过校内审批",
  },
};

function catalogRecordToPolicy(rec: UniversityCatalogRecord): UniversityPolicy {
  const rules = PROFILE_RULES[rec.policyProfile];
  const campuses = getUniversityCampuses(rec.id);
  const campusDomains = campuses.flatMap((c) => c.eduDomains ?? []);
  const eduDomains = Array.from(new Set([...rec.eduDomains, ...campusDomains]));
  return {
    id: rec.id,
    scopeLevel: "university",
    provinceZh: rec.province,
    cityZh: rec.city,
    cityCode: rec.cityCode,
    campuses: campuses.length > 0 ? campuses : undefined,
    universityNameZh: rec.name,
    shortNameZh: rec.shortName,
    abbr: rec.abbr,
    primaryTier: rec.primaryTier,
    is985: rec.is985,
    is211: rec.is211,
    isDoubleFirstClass: rec.isDoubleFirstClass,
    eduDomains,
    parentPolicyId: "cn-mof-default",
    sourceDocRef: `${rec.authority} / ${rec.province}转发财行〔2013〕516 号及校财务处细则`,
    preferDomesticCarrier: true,
    requireForeignCarrierOa: true,
    requireGovProcurement: rules.requireGovProcurement,
    studentAllowanceRuleZh: rules.studentAllowanceRuleZh,
    splitFolioPolicyZh: rules.splitFolioPolicyZh,
    stipendHintZh: rules.stipendHintZh,
    verifiedCount: 0,
    countryCaps: BASE_COUNTRY_CAPS,
  };
}

export const NATIONAL_DEFAULT_POLICY: UniversityPolicy = {
  id: "cn-mof-default",
  scopeLevel: "national",
  provinceZh: "全国通用",
  cityZh: "北京市",
  cityCode: "CN-BJ",
  universityNameZh: "中央及财政部因公临时出国通用基准",
  shortNameZh: "财政部通用标准",
  eduDomains: [],
  sourceDocRef: "财行〔2013〕516 号 / 财行〔2017〕434 号",
  preferDomesticCarrier: true,
  requireForeignCarrierOa: true,
  requireGovProcurement: false,
  studentAllowanceRuleZh: "教职工按国标全额包干；学生需区分「导师科研经费（参照国标/按校内比例）」与「研究生专项（多不含伙食公杂）」",
  splitFolioPolicyZh: "同性拼房强烈建议开具两张独立 50/50 零余额水单（Folio），超上限部分个人自理",
  stipendHintZh: "全国高校金额上限均统一锚定财政部各目的国原币种分城标准，不因学校而上浮",
  verifiedCount: 0,
  countryCaps: BASE_COUNTRY_CAPS,
};

/**
 * 全量 1,451 所全国高校与科研院所 + 国家财政部通用基准。
 * 任一高校均可直接搜索并自动绑定所在城市。
 */
export const UNIVERSITY_POLICIES: UniversityPolicy[] = [
  NATIONAL_DEFAULT_POLICY,
  ...UNIVERSITY_CATALOG.map(catalogRecordToPolicy),
];

const POLICY_CACHE = new Map<string, UniversityPolicy>();
POLICY_CACHE.set(NATIONAL_DEFAULT_POLICY.id, NATIONAL_DEFAULT_POLICY);
for (const p of UNIVERSITY_POLICIES) {
  POLICY_CACHE.set(p.id, p);
}

export function resolvePolicy(schoolId: string): UniversityPolicy {
  const cached = POLICY_CACHE.get(schoolId);
  if (cached) return cached;
  const fromCatalog = UNIVERSITY_CATALOG.find((u) => u.id === schoolId || u.name === schoolId);
  if (fromCatalog) {
    const built = catalogRecordToPolicy(fromCatalog);
    POLICY_CACHE.set(built.id, built);
    return built;
  }
  return NATIONAL_DEFAULT_POLICY;
}

const EXTRA_DOMAIN_SET = new Set(EXTRA_VERIFIED_EDU_DOMAINS.map((d) => d.toLowerCase()));

export function isVerifiedEduDomain(domain: string): boolean {
  const cleaned = domain.trim().toLowerCase();
  if (!cleaned) return false;
  if (EXTRA_DOMAIN_SET.has(cleaned)) return true;
  for (const d of EXTRA_DOMAIN_SET) {
    if (cleaned.endsWith("." + d)) return true;
  }
  return Boolean(findPolicyByEduDomain(cleaned));
}

/**
 * 统一学术邮箱域名白名单：覆盖全部 512 个已核验国内高校/港澳高校/实验室域名，
 * 以及全球通用 .edu / .edu.xx / .ac.xx / cas.cn 学术邮箱。
 */
export function isAllowedAcademicDomain(domain: string): boolean {
  const cleaned = domain.trim().toLowerCase();
  if (!cleaned || !cleaned.includes(".")) return false;
  if (isVerifiedEduDomain(cleaned)) return true;
  if (/\.edu(\.[a-z]{2})?$/i.test(cleaned)) return true;
  if (/\.ac\.[a-z]{2}$/i.test(cleaned)) return true;
  if (cleaned === "cas.cn" || cleaned.endsWith(".cas.cn")) return true;
  return false;
}

/**
 * 将子域名邮箱归并至同一所高校的根域名（如 mails.tsinghua.edu.cn -> tsinghua.edu.cn，
 * connect.hku.hk -> hku.hk），用于同校校友身份隔离校验。
 */
export function normalizeAcademicRootDomain(domain: string): string {
  const cleaned = domain.trim().toLowerCase();
  if (!cleaned) return "";
  const policy = findPolicyByEduDomain(cleaned);
  if (policy && policy.eduDomains.length > 0) {
    return policy.eduDomains[0]!.toLowerCase();
  }
  for (const extra of EXTRA_DOMAIN_SET) {
    if (cleaned === extra || cleaned.endsWith("." + extra)) {
      return extra;
    }
  }
  const parts = cleaned.split(".").filter(Boolean);
  if (parts.length <= 2) return cleaned;
  const secondLast = parts[parts.length - 2];
  if (secondLast === "edu" || secondLast === "ac" || secondLast === "org" || secondLast === "gov") {
    return parts.slice(-3).join(".");
  }
  return parts.slice(-2).join(".");
}

export function findPolicyByEduDomain(domain: string): UniversityPolicy | null {
  const cleaned = domain.trim().toLowerCase();
  if (!cleaned) return null;
  for (const p of UNIVERSITY_POLICIES) {
    if (p.eduDomains.some((d) => cleaned === d || cleaned.endsWith("." + d))) {
      return p;
    }
  }
  return null;
}
