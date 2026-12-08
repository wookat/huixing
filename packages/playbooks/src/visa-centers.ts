import type { CountryCode } from "./types";

export interface VisaCenterLocation {
  id: string;
  nameZh: string;
  cityZh: string;
  provinceZh: string;
  operatorZh: string;
  kind: "embassy" | "consulate" | "vfs" | "tlscontact" | "bls" | "exit_entry";
  addressZh: string;
  addressEn?: string;
  lat: number;
  lng: number;
  hoursZh: string;
  bookingUrl: string;
  /** 若为空数组表示全国不限户籍跨省可办；否则列出该馆/领区管辖省份关键字 */
  jurisdictionProvinces?: string[];
  noteZh?: string;
}

export interface RankedVisaCenter extends VisaCenterLocation {
  distanceKm: number;
  estHsrHours: number;
  travelHintZh: string;
  inJurisdiction: boolean;
  isRecommended: boolean;
}

const SCHENGEN_CODES = new Set<CountryCode>([
  "AT", "DE", "FR", "IT", "ES", "NL", "CH", "BE", "PT", "SE", "DK", "FI", "CZ", "PL", "GR",
  "HU", "HR", "NO", "IS", "EE", "RO", "LT", "LU", "SI", "SK", "MT",
]);

/** 11 处加拿大驻华官方 VFS Global 签证申请中心（核验自 vfsglobal.ca） */
const CANADA_VFS_CENTERS: VisaCenterLocation[] = [
  {
    id: "ca-vfs-bj",
    nameZh: "加拿大签证申请中心（北京）",
    cityZh: "北京",
    provinceZh: "北京市",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "北京市朝阳区光华路9号光华路SOHO二期西门B1层",
    addressEn: "Guanghua Lu SOHO II, West Gate, Floor B1, No. 9 Guanghua Lu, Chaoyang District, Beijing",
    lat: 39.9136,
    lng: 116.4534,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
    noteZh: "全国不限户籍跨省可采指纹；贴签须寄回同一中心。",
  },
  {
    id: "ca-vfs-sh",
    nameZh: "加拿大签证申请中心（上海）",
    cityZh: "上海",
    provinceZh: "上海市",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "上海市黄浦区四川中路213号久事商务大厦2层",
    addressEn: "2nd Floor, Jiushi Commercial Building, No. 213 Middle Sichuan Road, Huangpu District, Shanghai",
    lat: 31.2367,
    lng: 121.4882,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
    noteZh: "紧邻南京东路地铁站，江浙沪皖高校采指纹高频中心。",
  },
  {
    id: "ca-vfs-gz",
    nameZh: "加拿大签证申请中心（广州）",
    cityZh: "广州",
    provinceZh: "广东省",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "广州市海珠区琶洲大道78号广铝国际中心8层803室",
    addressEn: "Room 803, 8th Floor, GAL Tower, No. 78 Pazhou Avenue, Haizhu District, Guangzhou",
    lat: 23.1066,
    lng: 113.3688,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
    noteZh: "华南及深珠港澳周边高校就近采指纹中心。",
  },
  {
    id: "ca-vfs-wh",
    nameZh: "加拿大签证申请中心（武汉）",
    cityZh: "武汉",
    provinceZh: "湖北省",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "武汉市武昌区中北路171号汉街总部国际A座19层",
    addressEn: "19th Floor, Block A, Hanjie International Headquarters, No. 171 Zhongbei Road, Wuchang District, Wuhan",
    lat: 30.5567,
    lng: 114.3422,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
    noteZh: "湖北/江西/湖南/河南高校高铁直达便利。",
  },
  {
    id: "ca-vfs-hz",
    nameZh: "加拿大签证申请中心（杭州）",
    cityZh: "杭州",
    provinceZh: "浙江省",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "杭州市上城区鸿泰路128号环翼城5幢12层",
    addressEn: "12th Floor, Building 5, Wings City, No. 128 Hongtai Road, Shangcheng District, Hangzhou",
    lat: 30.2892,
    lng: 120.2194,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
    noteZh: "距杭州东站极近，浙江/江西东北部高校高铁往返便捷。",
  },
  {
    id: "ca-vfs-nj",
    nameZh: "加拿大签证申请中心（南京）",
    cityZh: "南京",
    provinceZh: "江苏省",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "南京市建邺区雨润大街88-1号金宸洞见15层",
    addressEn: "15th Floor, Jinchen Insights, No. 88-1 Yurun Avenue, Jianye District, Nanjing",
    lat: 31.9819,
    lng: 118.7327,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
    noteZh: "江苏与安徽合肥高校就近采指纹首选。",
  },
  {
    id: "ca-vfs-cd",
    nameZh: "加拿大签证申请中心（成都）",
    cityZh: "成都",
    provinceZh: "四川省",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "成都市锦江区东御街19号茂业天地A座31层3104室",
    addressEn: "Room 3104, 31st Floor, Tower A, Maoye Plaza, No. 19 Dongyu Street, Jinjiang District, Chengdu",
    lat: 30.6552,
    lng: 104.0672,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
    noteZh: "西南及西北高校常选中心，市中心天府广场旁。",
  },
  {
    id: "ca-vfs-cq",
    nameZh: "加拿大签证申请中心（重庆）",
    cityZh: "重庆",
    provinceZh: "重庆市",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "重庆市渝中区民生路235号海航保利国际中心30层",
    addressEn: "30th Floor, CCOOP International Centre, No. 235 Minsheng Road, Yuzhong District, Chongqing",
    lat: 29.5582,
    lng: 106.5718,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
  },
  {
    id: "ca-vfs-jn",
    nameZh: "加拿大签证申请中心（济南）",
    cityZh: "济南",
    provinceZh: "山东省",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "济南市历下区泺源大街102号祥恒广场19层1905-1906室",
    addressEn: "Room 1905-1906, 19th Floor, Enterprise Square, No. 102 Luoyuan Avenue, Lixia District, Jinan",
    lat: 36.6626,
    lng: 117.0241,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
  },
  {
    id: "ca-vfs-sy",
    nameZh: "加拿大签证申请中心（沈阳）",
    cityZh: "沈阳",
    provinceZh: "辽宁省",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "沈阳市和平区南京北街272号北约客置地广场6层601-603室",
    addressEn: "Room 601-603, 6th Floor, North York Landmark, No. 272 Nanjing North Street, Heping District, Shenyang",
    lat: 41.7975,
    lng: 123.4018,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
    noteZh: "东北三省高校（哈尔滨/长春/大连/沈阳）就近采指纹中心。",
  },
  {
    id: "ca-vfs-km",
    nameZh: "加拿大签证申请中心（昆明）",
    cityZh: "昆明",
    provinceZh: "云南省",
    operatorZh: "VFS Global",
    kind: "vfs",
    addressZh: "昆明市盘龙区世博路12号低碳中心A座1501C室",
    addressEn: "Room 1501C, Building A, Low Carbon Business Center, No. 12 Shibo Road, Panlong District, Kunming",
    lat: 25.0772,
    lng: 102.7536,
    hoursZh: "周一至周五 08:30–16:00（需预约）",
    bookingUrl: "https://visa.vfsglobal.com/chn/zh/can/",
  },
];

/** 5 处美国驻华使领馆官方签证面谈点（核验自 china.usembassy-china.org.cn） */
const US_MISSIONS: VisaCenterLocation[] = [
  {
    id: "us-bj",
    nameZh: "美国驻华大使馆（北京领事处）",
    cityZh: "北京",
    provinceZh: "北京市",
    operatorZh: "U.S. Embassy Beijing",
    kind: "embassy",
    addressZh: "北京市朝阳区安家楼路55号",
    addressEn: "No. 55 An Jia Lou Road, Chaoyang District, Beijing 100600",
    lat: 39.9532,
    lng: 116.4628,
    hoursZh: "按预约单时段入馆（禁带手机与背包）",
    bookingUrl: "https://www.ustraveldocs.com/cn/zh/",
    noteZh: "美签支持合法跨领区择近或择早预约；安家楼路附近地铁10号线亮马桥站。",
  },
  {
    id: "us-sh",
    nameZh: "美国驻上海总领事馆签证处",
    cityZh: "上海",
    provinceZh: "上海市",
    operatorZh: "U.S. Consulate General Shanghai",
    kind: "consulate",
    addressZh: "上海市静安区南京西路1038号梅龙镇广场8楼（南汇路东门进）",
    addressEn: "8th Floor, Westgate Mall, 1038 West Nanjing Road, Jing'an District, Shanghai",
    lat: 31.2286,
    lng: 121.4547,
    hoursZh: "按预约单时段入馆（东侧南汇路入口）",
    bookingUrl: "https://www.ustraveldocs.com/cn/zh/",
    noteZh: "华东江浙沪皖常选面签点，支持跨领区预约。",
  },
  {
    id: "us-gz",
    nameZh: "美国驻广州总领事馆签证处",
    cityZh: "广州",
    provinceZh: "广东省",
    operatorZh: "U.S. Consulate General Guangzhou",
    kind: "consulate",
    addressZh: "广州市天河区珠江新城华夏路（地铁3/5号线珠江新城站B1口）",
    addressEn: "Huaxia Road, Zhujiang New Town, Tianhe District, Guangzhou",
    lat: 23.1186,
    lng: 113.3189,
    hoursZh: "按预约单时段入馆",
    bookingUrl: "https://www.ustraveldocs.com/cn/zh/",
    noteZh: "华南及港澳周边常选面签点，窗口多且号源相对稳定。",
  },
  {
    id: "us-wh",
    nameZh: "美国驻武汉总领事馆签证处",
    cityZh: "武汉",
    provinceZh: "湖北省",
    operatorZh: "U.S. Consulate General Wuhan",
    kind: "consulate",
    addressZh: "武汉市江岸区新华路396号武汉民生银行大厦6楼（地铁7号线取水楼站A1口）",
    addressEn: "6th Floor, Wuhan Minsheng Bank Building, No. 396 Xinhua Road, Jiang'an District, Wuhan",
    lat: 30.6012,
    lng: 114.2738,
    hoursZh: "按预约单时段入馆",
    bookingUrl: "https://www.ustraveldocs.com/cn/zh/",
    noteZh: "华中四省（湖北/湖南/河南/江西）就近面签点。",
  },
  {
    id: "us-sy",
    nameZh: "美国驻沈阳总领事馆签证处",
    cityZh: "沈阳",
    provinceZh: "辽宁省",
    operatorZh: "U.S. Consulate General Shenyang",
    kind: "consulate",
    addressZh: "沈阳市沈河区青年大街185号茂业天地5楼（地铁2号线市图书馆站B口）",
    addressEn: "5th Floor, Maoye Tiandi, No. 185 Qingnian Avenue, Shenhe District, Shenyang",
    lat: 41.7712,
    lng: 123.4357,
    hoursZh: "按预约单时段入馆",
    bookingUrl: "https://www.ustraveldocs.com/cn/zh/",
    noteZh: "东北三省就近面签点，淡季排期通常较短。",
  },
];

/** 14 处英国驻华官方 VFS Global 签证中心 */
const UK_VFS_CENTERS: VisaCenterLocation[] = [
  { id: "uk-bj", nameZh: "英国签证中心（北京）", cityZh: "北京", provinceZh: "北京市", operatorZh: "VFS Global", kind: "vfs", addressZh: "北京市朝阳区光华路9号光华路SOHO二期西门B1层", lat: 39.9136, lng: 116.4534, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-sh", nameZh: "英国签证中心（上海）", cityZh: "上海", provinceZh: "上海市", operatorZh: "VFS Global", kind: "vfs", addressZh: "上海市黄浦区四川中路213号久事商务大厦2层", lat: 31.2367, lng: 121.4882, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-gz", nameZh: "英国签证中心（广州）", cityZh: "广州", provinceZh: "广东省", operatorZh: "VFS Global", kind: "vfs", addressZh: "广州市海珠区琶洲大道78号广铝国际中心8层", lat: 23.1066, lng: 113.3688, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-sz", nameZh: "英国签证中心（深圳）", cityZh: "深圳", provinceZh: "广东省", operatorZh: "VFS Global", kind: "vfs", addressZh: "深圳市福田区滨河大道9285号中洲湾东塔23层2302单元", lat: 22.5236, lng: 114.0329, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-hz", nameZh: "英国签证中心（杭州）", cityZh: "杭州", provinceZh: "浙江省", operatorZh: "VFS Global", kind: "vfs", addressZh: "杭州市上城区鸿泰路128号环翼城5幢12层", lat: 30.2892, lng: 120.2194, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-wh", nameZh: "英国签证中心（武汉）", cityZh: "武汉", provinceZh: "湖北省", operatorZh: "VFS Global", kind: "vfs", addressZh: "武汉市武昌区中北路171号汉街总部国际A座19层1903室", lat: 30.5567, lng: 114.3422, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-cd", nameZh: "英国签证中心（成都）", cityZh: "成都", provinceZh: "四川省", operatorZh: "VFS Global", kind: "vfs", addressZh: "成都市锦江区东御街19号茂业天地A座32层3206室", lat: 30.6552, lng: 104.0672, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-nj", nameZh: "英国签证中心（南京）", cityZh: "南京", provinceZh: "江苏省", operatorZh: "VFS Global", kind: "vfs", addressZh: "南京市建邺区雨润大街88-1号金宸洞见15层", lat: 31.9819, lng: 118.7327, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-sy", nameZh: "英国签证中心（沈阳）", cityZh: "沈阳", provinceZh: "辽宁省", operatorZh: "VFS Global", kind: "vfs", addressZh: "沈阳市和平区南京北街272号北约客置地广场5层", lat: 41.7975, lng: 123.4018, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-jn", nameZh: "英国签证中心（济南）", cityZh: "济南", provinceZh: "山东省", operatorZh: "VFS Global", kind: "vfs", addressZh: "济南市历下区泺源大街102号祥恒广场16层1601室", lat: 36.6626, lng: 117.0241, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-km", nameZh: "英国签证中心（昆明）", cityZh: "昆明", provinceZh: "云南省", operatorZh: "VFS Global", kind: "vfs", addressZh: "昆明市盘龙区世博路12号低碳中心A座1501D/E室", lat: 25.0772, lng: 102.7536, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-xa", nameZh: "英国签证中心（西安）", cityZh: "西安", provinceZh: "陕西省", operatorZh: "VFS Global", kind: "vfs", addressZh: "西安市灞桥区浐灞大道1号浐灞外事大厦15层1503A室", lat: 34.3168, lng: 109.0439, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-cs", nameZh: "英国签证中心（长沙）", cityZh: "长沙", provinceZh: "湖南省", operatorZh: "VFS Global", kind: "vfs", addressZh: "长沙市长沙县学园路3-9号长沙融创施柏阁酒店1层", lat: 28.2508, lng: 113.0819, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
  { id: "uk-fz", nameZh: "英国签证中心（福州）", cityZh: "福州", provinceZh: "福建省", operatorZh: "VFS Global", kind: "vfs", addressZh: "福州市台江区江滨中大道363号利煜外滩中心14层1406室", lat: 26.0558, lng: 119.3274, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://visa.vfsglobal.com/chn/zh/gbr/" },
];

/** 7 处日本驻华使领馆（严格按领区划分，须经指定代办机构送签） */
const JAPAN_MISSIONS: VisaCenterLocation[] = [
  {
    id: "jp-bj",
    nameZh: "日本国驻华大使馆（北京领区）",
    cityZh: "北京",
    provinceZh: "北京市",
    operatorZh: "日本国驻华大使馆",
    kind: "embassy",
    addressZh: "北京市朝阳区亮马桥东街1号（原则上须经指定代办机构递交）",
    lat: 39.9511,
    lng: 116.4648,
    hoursZh: "不接受个人直接赴馆，须经官网指定代办机构送签",
    bookingUrl: "https://www.cn.emb-japan.go.jp/itpr_zh/visa.html",
    jurisdictionProvinces: ["北京", "天津", "陕西", "山西", "甘肃", "河南", "河北", "湖北", "湖南", "青海", "新疆", "宁夏", "西藏", "内蒙古"],
    noteZh: "管辖京津晋豫冀鄂湘陕甘青新宁藏蒙 14 省市。",
  },
  {
    id: "jp-sh",
    nameZh: "日本国驻上海总领事馆（上海领区）",
    cityZh: "上海",
    provinceZh: "上海市",
    operatorZh: "日本国驻上海总领事馆",
    kind: "consulate",
    addressZh: "上海市长宁区万山路8号 / 延安西路2299号（须经指定代办机构递交）",
    lat: 31.2028,
    lng: 121.3999,
    hoursZh: "须经上海领区指定代办旅行社/机构送签",
    bookingUrl: "https://www.shanghai.cn.emb-japan.go.jp/itprtop_zh/index.html",
    jurisdictionProvinces: ["上海", "浙江", "江苏", "安徽", "江西"],
    noteZh: "严格管辖上海、浙江、江苏、安徽、江西五省市。",
  },
  {
    id: "jp-gz",
    nameZh: "日本国驻广州总领事馆（广州领区）",
    cityZh: "广州",
    provinceZh: "广东省",
    operatorZh: "日本国驻广州总领事馆",
    kind: "consulate",
    addressZh: "广州市越秀区环市东路368号花园大厦东塔（须经指定代办机构递交）",
    lat: 23.1369,
    lng: 113.2856,
    hoursZh: "须经广州领区指定代办机构送签",
    bookingUrl: "https://www.guangzhou.cn.emb-japan.go.jp/itprtop_zh/index.html",
    jurisdictionProvinces: ["广东", "海南", "福建", "广西"],
    noteZh: "管辖广东、海南、福建、广西四省区。",
  },
  {
    id: "jp-sy",
    nameZh: "日本国驻沈阳总领事馆（沈阳领区）",
    cityZh: "沈阳",
    provinceZh: "辽宁省",
    operatorZh: "日本国驻沈阳总领事馆",
    kind: "consulate",
    addressZh: "沈阳市和平区十四纬路50号（须经指定代办机构递交）",
    lat: 41.7828,
    lng: 123.4139,
    hoursZh: "须经沈阳领区指定代办机构送签",
    bookingUrl: "https://www.shenyang.cn.emb-japan.go.jp/itprtop_zh/index.html",
    jurisdictionProvinces: ["辽宁", "吉林", "黑龙江"],
    noteZh: "管辖辽宁（大连市除外）、吉林、黑龙江。",
  },
  {
    id: "jp-dl",
    nameZh: "日本国常驻大连领事办公室",
    cityZh: "大连",
    provinceZh: "辽宁省",
    operatorZh: "日本驻沈阳总领事馆大连办",
    kind: "consulate",
    addressZh: "大连市西岗区中山路147号森茂大厦3楼（须经指定代办机构递交）",
    lat: 38.9182,
    lng: 121.6226,
    hoursZh: "须经大连领办指定代办机构送签",
    bookingUrl: "https://www.dalian.cn.emb-japan.go.jp/itprtop_zh/index.html",
    jurisdictionProvinces: ["大连"],
    noteZh: "专辖大连市。",
  },
  {
    id: "jp-cq",
    nameZh: "日本国驻重庆总领事馆（重庆领区）",
    cityZh: "重庆",
    provinceZh: "重庆市",
    operatorZh: "日本国驻重庆总领事馆",
    kind: "consulate",
    addressZh: "重庆市渝中区民族路188号环球金融中心42层（须经指定代办机构递交）",
    lat: 29.5587,
    lng: 106.5784,
    hoursZh: "须经重庆领区指定代办机构送签",
    bookingUrl: "https://www.chongqing.cn.emb-japan.go.jp/itprtop_zh/index.html",
    jurisdictionProvinces: ["重庆", "四川", "贵州", "云南"],
    noteZh: "管辖重庆、四川、贵州、云南四省市。",
  },
  {
    id: "jp-qd",
    nameZh: "日本国驻青岛总领事馆（青岛领区）",
    cityZh: "青岛",
    provinceZh: "山东省",
    operatorZh: "日本国驻青岛总领事馆",
    kind: "consulate",
    addressZh: "青岛市市南区香港中路59号青岛国际金融中心45层（须经指定代办机构递交）",
    lat: 36.0663,
    lng: 120.3863,
    hoursZh: "须经青岛领区指定代办机构送签",
    bookingUrl: "https://www.qingdao.cn.emb-japan.go.jp/itprtop_zh/index.html",
    jurisdictionProvinces: ["山东"],
    noteZh: "专辖山东省。",
  },
];

/** 申根 TLScontact 中智签证中心（法国 / 荷兰） */
function buildSchengenTlsCenters(countryZh: string, bookingUrl: string): VisaCenterLocation[] {
  return [
    { id: "tls-bj", nameZh: `${countryZh}签证中心 · 北京（TLScontact）`, cityZh: "北京", provinceZh: "北京市", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "北京市朝阳区东三环北路18号佳程广场A座11层", lat: 39.9562, lng: 116.4581, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-sh", nameZh: `${countryZh}签证中心 · 上海（TLScontact）`, cityZh: "上海", provinceZh: "上海市", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "上海市静安区恒丰路299号太阳都市广场2层", lat: 31.2442, lng: 121.4547, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-gz", nameZh: `${countryZh}签证中心 · 广州（TLScontact）`, cityZh: "广州", provinceZh: "广东省", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "广州市天河区华夏路32号太平洋金融中心14层02-03室", lat: 23.1205, lng: 113.3204, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-sz", nameZh: `${countryZh}签证中心 · 深圳（TLScontact）`, cityZh: "深圳", provinceZh: "广东省", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "深圳市福田区深南中路2001号中信国际大厦8层801A", lat: 22.5419, lng: 114.0938, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-wh", nameZh: `${countryZh}签证中心 · 武汉（TLScontact）`, cityZh: "武汉", provinceZh: "湖北省", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "武汉市江岸区京汉大道1398号IIC 9层906-910室", lat: 30.6081, lng: 114.3075, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-hz", nameZh: `${countryZh}签证中心 · 杭州（TLScontact）`, cityZh: "杭州", provinceZh: "浙江省", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "杭州市上城区环站东路859号金龙中心明腾大厦A座7层", lat: 30.2921, lng: 120.2179, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-nj", nameZh: `${countryZh}签证中心 · 南京（TLScontact）`, cityZh: "南京", provinceZh: "江苏省", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "南京市鼓楼区清凉门大街39号中海大厦5层502-503室", lat: 32.0493, lng: 118.7495, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-cd", nameZh: `${countryZh}签证中心 · 成都（TLScontact）`, cityZh: "成都", provinceZh: "四川省", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "成都市锦江区华兴东街16号西部文化产业中心25层", lat: 30.6594, lng: 104.0752, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-cq", nameZh: `${countryZh}签证中心 · 重庆（TLScontact）`, cityZh: "重庆", provinceZh: "重庆市", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "重庆市渝中区民权路28号英利国际金融中心43层", lat: 29.5567, lng: 106.5748, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
    { id: "tls-sy", nameZh: `${countryZh}签证中心 · 沈阳（TLScontact）`, cityZh: "沈阳", provinceZh: "辽宁省", operatorZh: "TLScontact 中智签证", kind: "tlscontact", addressZh: "沈阳市沈河区北站路59号财富中心E座14层1401室", lat: 41.8165, lng: 123.4375, hoursZh: "周一至周五 08:30–16:30（需预约）", bookingUrl },
  ];
}

/** 申根 VFS Global 签证中心（德国 / 意大利 / 奥地利等） */
function buildSchengenVfsCenters(countryZh: string, bookingUrl: string): VisaCenterLocation[] {
  return [
    { id: "svfs-bj", nameZh: `${countryZh}签证中心 · 北京（VFS Global）`, cityZh: "北京", provinceZh: "北京市", operatorZh: "VFS Global", kind: "vfs", addressZh: "北京市朝阳区光华路9号光华路SOHO二期B1层", lat: 39.9136, lng: 116.4534, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-sh", nameZh: `${countryZh}签证中心 · 上海（VFS Global）`, cityZh: "上海", provinceZh: "上海市", operatorZh: "VFS Global", kind: "vfs", addressZh: "上海市黄浦区四川中路213号久事商务大厦3–4层", lat: 31.2367, lng: 121.4882, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-gz", nameZh: `${countryZh}签证中心 · 广州（VFS Global）`, cityZh: "广州", provinceZh: "广东省", operatorZh: "VFS Global", kind: "vfs", addressZh: "广州市海珠区琶洲大道78号广铝国际中心7–9层", lat: 23.1066, lng: 113.3688, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-sz", nameZh: `${countryZh}签证中心 · 深圳（VFS Global）`, cityZh: "深圳", provinceZh: "广东省", operatorZh: "VFS Global", kind: "vfs", addressZh: "深圳市福田区滨河大道9285号中洲湾东塔23层", lat: 22.5236, lng: 114.0329, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-wh", nameZh: `${countryZh}签证中心 · 武汉（VFS Global）`, cityZh: "武汉", provinceZh: "湖北省", operatorZh: "VFS Global", kind: "vfs", addressZh: "武汉市武昌区中北路171号汉街总部国际A座19–24层", lat: 30.5567, lng: 114.3422, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-hz", nameZh: `${countryZh}签证中心 · 杭州（VFS Global）`, cityZh: "杭州", provinceZh: "浙江省", operatorZh: "VFS Global", kind: "vfs", addressZh: "杭州市上城区鸿泰路128号运河之翼5幢12层", lat: 30.2892, lng: 120.2194, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-nj", nameZh: `${countryZh}签证中心 · 南京（VFS Global）`, cityZh: "南京", provinceZh: "江苏省", operatorZh: "VFS Global", kind: "vfs", addressZh: "南京市建邺区雨润大街88-1号金宸洞见15层", lat: 31.9819, lng: 118.7327, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-cd", nameZh: `${countryZh}签证中心 · 成都（VFS Global）`, cityZh: "成都", provinceZh: "四川省", operatorZh: "VFS Global", kind: "vfs", addressZh: "成都市锦江区东御街19号茂业天地A座32层", lat: 30.6552, lng: 104.0672, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-cq", nameZh: `${countryZh}签证中心 · 重庆（VFS Global）`, cityZh: "重庆", provinceZh: "重庆市", operatorZh: "VFS Global", kind: "vfs", addressZh: "重庆市渝中区民生路235号海航保利国际中心31层", lat: 29.5582, lng: 106.5718, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
    { id: "svfs-sy", nameZh: `${countryZh}签证中心 · 沈阳（VFS Global）`, cityZh: "沈阳", provinceZh: "辽宁省", operatorZh: "VFS Global", kind: "vfs", addressZh: "沈阳市和平区南京北街272号北约客置地广场5层", lat: 41.7975, lng: 123.4018, hoursZh: "周一至周五 09:00–15:00（需预约）", bookingUrl },
  ];
}

/** 西班牙 BLS International 签证中心 */
const SPAIN_BLS_CENTERS: VisaCenterLocation[] = [
  { id: "bls-bj", nameZh: "西班牙签证中心 · 北京（BLS）", cityZh: "北京", provinceZh: "北京市", operatorZh: "BLS International", kind: "bls", addressZh: "北京市朝阳区东三环北路18号佳程广场A座5层", lat: 39.9562, lng: 116.4581, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-sh", nameZh: "西班牙签证中心 · 上海（BLS）", cityZh: "上海", provinceZh: "上海市", operatorZh: "BLS International", kind: "bls", addressZh: "上海市浦东新区张杨路588号MORE MEE 304-305室", lat: 31.2279, lng: 121.5226, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-gz", nameZh: "西班牙签证中心 · 广州（BLS）", cityZh: "广州", provinceZh: "广东省", operatorZh: "BLS International", kind: "bls", addressZh: "广州市天河区华强路3号富力盈力大厦北塔4层3A12", lat: 23.1228, lng: 113.3181, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-sz", nameZh: "西班牙签证中心 · 深圳（BLS）", cityZh: "深圳", provinceZh: "广东省", operatorZh: "BLS International", kind: "bls", addressZh: "深圳市罗湖区深南东路2105号中建大厦6层609室", lat: 22.5446, lng: 114.1292, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-wh", nameZh: "西班牙签证中心 · 武汉（BLS）", cityZh: "武汉", provinceZh: "湖北省", operatorZh: "BLS International", kind: "bls", addressZh: "武汉市江汉区建设大道518号招银大厦406室", lat: 30.5945, lng: 114.2731, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-hz", nameZh: "西班牙签证中心 · 杭州（BLS）", cityZh: "杭州", provinceZh: "浙江省", operatorZh: "BLS International", kind: "bls", addressZh: "杭州市拱墅区庆春路118号嘉德广场13层1307室", lat: 30.2602, lng: 120.1726, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-nj", nameZh: "西班牙签证中心 · 南京（BLS）", cityZh: "南京", provinceZh: "江苏省", operatorZh: "BLS International", kind: "bls", addressZh: "南京市鼓楼区集庆门大街268号E08-2栋1019室", lat: 32.0282, lng: 118.7429, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-cd", nameZh: "西班牙签证中心 · 成都（BLS）", cityZh: "成都", provinceZh: "四川省", operatorZh: "BLS International", kind: "bls", addressZh: "成都市高新区天府大道中段530号东方希望天祥广场A座20层2008室", lat: 30.5567, lng: 104.0666, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-cq", nameZh: "西班牙签证中心 · 重庆（BLS）", cityZh: "重庆", provinceZh: "重庆市", operatorZh: "BLS International", kind: "bls", addressZh: "重庆市渝中区民生路235号海航保利国际中心33层33-F", lat: 29.5582, lng: 106.5718, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
  { id: "bls-sy", nameZh: "西班牙签证中心 · 沈阳（BLS）", cityZh: "沈阳", provinceZh: "辽宁省", operatorZh: "BLS International", kind: "bls", addressZh: "沈阳市和平区和平南大街2号东宇大厦19层1902室", lat: 41.7876, lng: 123.4091, hoursZh: "周一至周五 09:00–15:00", bookingUrl: "https://china.blsspainvisa.com/" },
];

/** 4 处澳大利亚驻华 AVAC 签证申请中心 */
const AUSTRALIA_AVAC_CENTERS: VisaCenterLocation[] = [
  { id: "au-bj", nameZh: "澳大利亚签证中心（北京 AVAC）", cityZh: "北京", provinceZh: "北京市", operatorZh: "VFS Global AVAC", kind: "vfs", addressZh: "北京市东城区东直门外大街48号东方银座写字楼21层D-I室", lat: 39.9412, lng: 116.4368, hoursZh: "周一至周五 08:30–16:00", bookingUrl: "https://immi.homeaffairs.gov.au/", noteZh: "澳签常规全程在线网申，仅需生物识别或线下协助时预约前往。" },
  { id: "au-sh", nameZh: "澳大利亚签证中心（上海 AVAC）", cityZh: "上海", provinceZh: "上海市", operatorZh: "VFS Global AVAC", kind: "vfs", addressZh: "上海市黄浦区四川中路213号久事商务大厦2层", lat: 31.2367, lng: 121.4882, hoursZh: "周一至周五 08:30–16:00", bookingUrl: "https://immi.homeaffairs.gov.au/" },
  { id: "au-gz", nameZh: "澳大利亚签证中心（广州 AVAC）", cityZh: "广州", provinceZh: "广东省", operatorZh: "VFS Global AVAC", kind: "vfs", addressZh: "广州市天河区珠江新城金穗路3号汇美大厦29楼02单元", lat: 23.1242, lng: 113.3189, hoursZh: "周一至周五 08:30–16:00", bookingUrl: "https://immi.homeaffairs.gov.au/" },
  { id: "au-cd", nameZh: "澳大利亚签证中心（成都 AVAC）", cityZh: "成都", provinceZh: "四川省", operatorZh: "VFS Global AVAC", kind: "vfs", addressZh: "成都市武侯区人民南路四段11号附15号2楼2-2室", lat: 30.6301, lng: 104.0659, hoursZh: "周一至周五 08:30–16:00", bookingUrl: "https://immi.homeaffairs.gov.au/" },
];

export function getVisaCentersForCountry(countryCode: CountryCode): VisaCenterLocation[] {
  if (countryCode === "CA") return CANADA_VFS_CENTERS;
  if (countryCode === "US") return US_MISSIONS;
  if (countryCode === "GB") return UK_VFS_CENTERS;
  if (countryCode === "JP") return JAPAN_MISSIONS;
  if (countryCode === "AU") return AUSTRALIA_AVAC_CENTERS;
  if (countryCode === "FR") return buildSchengenTlsCenters("法国申根", "https://visas-fr.tlscontact.com/");
  if (countryCode === "NL") return buildSchengenTlsCenters("荷兰申根", "https://visas-nl.tlscontact.com/");
  if (countryCode === "ES") return SPAIN_BLS_CENTERS;
  if (countryCode === "DE") return buildSchengenVfsCenters("德国申根", "https://visa.vfsglobal.com/chn/en/deu/");
  if (countryCode === "IT") return buildSchengenVfsCenters("意大利申根", "https://visa.vfsglobal.com/chn/en/ita/");
  if (countryCode === "AT") return buildSchengenVfsCenters("奥地利申根", "https://visa.vfsglobal.com/chn/en/aut/");
  if (SCHENGEN_CODES.has(countryCode)) {
    return buildSchengenVfsCenters("申根", "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy_en");
  }
  return [];
}

function calcDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function rankVisaCentersFromOrigin(params: {
  countryCode: CountryCode;
  originLat: number;
  originLng: number;
  originProvinceZh: string;
  originCityZh?: string;
}): RankedVisaCenter[] {
  const centers = getVisaCentersForCountry(params.countryCode);
  if (centers.length === 0) return [];

  const prov = params.originProvinceZh || "";
  const city = params.originCityZh || "";

  const enriched: RankedVisaCenter[] = centers.map((c) => {
    const distanceKm = calcDistanceKm(params.originLat, params.originLng, c.lat, c.lng);
    const inJurisdiction =
      !c.jurisdictionProvinces ||
      c.jurisdictionProvinces.length === 0 ||
      c.jurisdictionProvinces.some((kw) => prov.includes(kw) || city.includes(kw));

    const estHsrHours =
      distanceKm <= 35
        ? Number(Math.max(0.3, distanceKm / 28).toFixed(1))
        : Number(Math.max(0.5, distanceKm / 225).toFixed(1));

    const travelHintZh =
      distanceKm <= 35
        ? `同城直达 · 约 ${distanceKm} km（地铁/打车约 ${Math.max(15, Math.round(distanceKm * 2.5))} 分钟）`
        : distanceKm <= 950
          ? `距您约 ${distanceKm} km · 高铁约 ${estHsrHours} 小时`
          : `距您约 ${distanceKm} km · 建议高铁或国内航班往返`;

    return {
      ...c,
      distanceKm,
      estHsrHours,
      travelHintZh,
      inJurisdiction,
      isRecommended: false,
    };
  });

  enriched.sort((a, b) => {
    if (a.inJurisdiction !== b.inJurisdiction) return a.inJurisdiction ? -1 : 1;
    return a.distanceKm - b.distanceKm;
  });

  if (enriched[0]) {
    enriched[0].isRecommended = true;
  }
  return enriched;
}
