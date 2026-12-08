import type { ChinaCityNode, CityFeederOption, FeederLeg, GatewayCode, GeoNode } from "./types";

/**
 * 全国 31 省/直辖市/自治区 + 港澳 42 个核心高校与高铁/航空枢纽城市矩阵
 * 已彻底移除个人写死特例城市，支持全国高校自动定位所在城市，寒暑假/春节异地可任选全国城市。
 */

interface RawCitySeed {
  code: string;
  iata: string;
  nameZh: string;
  provinceZh: string;
  stationName: string;
  lat: number;
  lng: number;
  /** 优先门户与高铁可达性说明 */
  noteZh: string;
}

const CITY_SEEDS: RawCitySeed[] = [
  { code: "CN-BJ", iata: "PEK", nameZh: "北京", provinceZh: "北京市", stationName: "北京南站/首都机场", lat: 39.9042, lng: 116.4074, noteZh: "华北国际主枢纽，首都/大兴双机场直飞全球多数顶会城市。" },
  { code: "CN-SH", iata: "PVG", nameZh: "上海", provinceZh: "上海市", stationName: "上海虹桥/浦东机场", lat: 31.2304, lng: 121.4737, noteZh: "华东国际主枢纽，市域机场线 40 分钟直抵浦东机场。" },
  { code: "CN-GZ", iata: "CAN", nameZh: "广州", provinceZh: "广东省", stationName: "广州南站/白云机场", lat: 23.1291, lng: 113.2644, noteZh: "华南国际航空枢纽，地铁 3 号线直达白云机场，48 分钟高铁抵西九龙。" },
  { code: "CN-SZ", iata: "SZX", nameZh: "深圳", provinceZh: "广东省", stationName: "深圳北站", lat: 22.5431, lng: 114.0579, noteZh: "14 分钟高铁直达香港西九龙，跨境专车直抵香港国际机场。" },
  { code: "CN-HGH", iata: "HGH", nameZh: "杭州", provinceZh: "浙江省", stationName: "杭州东站", lat: 30.2912, lng: 120.2127, noteZh: "沪杭高铁 45 分钟抵上海虹桥，全程约 1.8 小时衔接浦东机场。" },
  { code: "CN-NKG", iata: "NKG", nameZh: "南京", provinceZh: "江苏省", stationName: "南京南站", lat: 31.9687, lng: 118.7977, noteZh: "京沪高铁 1 小时抵上海虹桥，无缝衔接浦东国际航班。" },
  { code: "CN-WUH", iata: "WUH", nameZh: "武汉", provinceZh: "湖北省", stationName: "武汉站", lat: 30.6073, lng: 114.4244, noteZh: "九省通衢高铁枢纽，约 4 小时直达广州南、上海虹桥或北京西。" },
  { code: "CN-CTU", iata: "TFU", nameZh: "成都", provinceZh: "四川省", stationName: "成都东站/天府机场", lat: 30.6305, lng: 104.1419, noteZh: "西南国际航空枢纽，天府机场多条洲际航线并可高效联程京沪穗港。" },
  { code: "CN-CKG", iata: "CKG", nameZh: "重庆", provinceZh: "重庆市", stationName: "重庆北站/江北机场", lat: 29.563, lng: 106.5516, noteZh: "成渝双核枢纽，可经京沪穗港联程或江北国际直飞。" },
  { code: "CN-XIY", iata: "XIY", nameZh: "西安", provinceZh: "陕西省", stationName: "西安北站/咸阳机场", lat: 34.3416, lng: 108.9398, noteZh: "西北科研重镇，高铁 4.5 小时抵北京西，联程京沪穗均便利。" },
  { code: "CN-TSN", iata: "TSN", nameZh: "天津", provinceZh: "天津市", stationName: "天津站", lat: 39.1256, lng: 117.2009, noteZh: "京津城际 30 分钟抵北京南，直连首都与大兴国际机场。" },
  { code: "CN-SZV", iata: "SZV", nameZh: "苏州", provinceZh: "江苏省", stationName: "苏州北站", lat: 31.2989, lng: 120.5853, noteZh: "高铁 25 分钟直达上海虹桥，经市域机场线直抵浦东机场。" },
  { code: "CN-HFE", iata: "HFE", nameZh: "合肥", provinceZh: "安徽省", stationName: "合肥南站", lat: 31.7977, lng: 117.2914, noteZh: "高铁 2 小时直达上海虹桥，直通华东国际枢纽。" },
  { code: "CN-CSX", iata: "CSX", nameZh: "长沙", provinceZh: "湖南省", stationName: "长沙南站", lat: 28.1466, lng: 113.0652, noteZh: "京广高铁 2h20m 抵广州南、3h20m 直达香港西九龙。" },
  { code: "CN-XMN", iata: "XMN", nameZh: "厦门", provinceZh: "福建省", stationName: "厦门北站/高崎机场", lat: 24.4798, lng: 118.0894, noteZh: "厦航主基地，多条直飞北美/欧洲/澳洲/东南亚航线。" },
  { code: "CN-FOC", iata: "FOC", nameZh: "福州", provinceZh: "福建省", stationName: "福州南站", lat: 26.0745, lng: 119.2965, noteZh: "东南沿海高铁枢纽，衔接厦门、上海与香港均高效。" },
  { code: "CN-TNA", iata: "TNA", nameZh: "济南", provinceZh: "山东省", stationName: "济南西站", lat: 36.6512, lng: 117.12, noteZh: "京沪高铁 1.5 小时直抵北京南、3 小时抵上海虹桥。" },
  { code: "CN-TAO", iata: "TAO", nameZh: "青岛", provinceZh: "山东省", stationName: "青岛北站/胶东机场", lat: 36.0671, lng: 120.3826, noteZh: "胶东国际机场日韩直飞密集，高铁 3 小时抵京沪。" },
  { code: "CN-CGO", iata: "CGO", nameZh: "郑州", provinceZh: "河南省", stationName: "郑州东站", lat: 34.7466, lng: 113.6254, noteZh: "米字形高铁核心，2.5 小时抵北京西、4 小时抵上海虹桥。" },
  { code: "CN-HRB", iata: "HRB", nameZh: "哈尔滨", provinceZh: "黑龙江省", stationName: "哈尔滨西站", lat: 45.7068, lng: 126.5754, noteZh: "东北重要科研城市，多经北京首都或上海浦东联程出境。" },
  { code: "CN-CGQ", iata: "CGQ", nameZh: "长春", provinceZh: "吉林省", stationName: "长春西站", lat: 43.8171, lng: 125.3235, noteZh: "高铁 4 小时直抵北京，多经北京首都机场出境。" },
  { code: "CN-SHE", iata: "SHE", nameZh: "沈阳", provinceZh: "辽宁省", stationName: "沈阳北站", lat: 41.8057, lng: 123.4315, noteZh: "京哈高铁 2.5 小时抵北京，联程北京/上海/首尔便捷。" },
  { code: "CN-DLC", iata: "DLC", nameZh: "大连", provinceZh: "辽宁省", stationName: "大连北站/周水子机场", lat: 38.914, lng: 121.6147, noteZh: "日韩直飞频次高，欧美航线多经北京/上海联程。" },
  { code: "CN-TYN", iata: "TYN", nameZh: "太原", provinceZh: "山西省", stationName: "太原南站", lat: 37.8706, lng: 112.5489, noteZh: "高铁 2.5 小时直抵北京西，高效衔接首都国际机场。" },
  { code: "CN-SJW", iata: "SJW", nameZh: "石家庄", provinceZh: "河北省", stationName: "石家庄站", lat: 38.0428, lng: 114.5149, noteZh: "京广高铁 1 小时抵北京西，直连北京双机场。" },
  { code: "CN-KMG", iata: "KMG", nameZh: "昆明", provinceZh: "云南省", stationName: "昆明南站/长水机场", lat: 25.0389, lng: 102.7183, noteZh: "东南亚直飞便捷，欧美长途多经广州/上海/香港联程。" },
  { code: "CN-KWE", iata: "KWE", nameZh: "贵阳", provinceZh: "贵州省", stationName: "贵阳北站", lat: 26.647, lng: 106.6302, noteZh: "贵广高铁 4 小时抵广州南，联程穗港出境省心。" },
  { code: "CN-NNG", iata: "NNG", nameZh: "南宁", provinceZh: "广西壮族自治区", stationName: "南宁东站", lat: 22.817, lng: 108.3665, noteZh: "高铁 3 小时直抵广州南，4 小时抵香港西九龙。" },
  { code: "CN-KHN", iata: "KHN", nameZh: "南昌", provinceZh: "江西省", stationName: "南昌西站", lat: 28.6184, lng: 115.7924, noteZh: "沪昆高铁 3h15m 抵上海虹桥、3h40m 抵广州南。" },
  { code: "CN-HAK", iata: "HAK", nameZh: "海口", provinceZh: "海南省", stationName: "美兰机场", lat: 20.044, lng: 110.1999, noteZh: "国内航班 1.2 小时直抵广州/香港枢纽衔接国际主段。" },
  { code: "CN-LHW", iata: "LHW", nameZh: "兰州", provinceZh: "甘肃省", stationName: "兰州西站/中川机场", lat: 36.0611, lng: 103.8343, noteZh: "西北联程多经北京、上海或成都天府转飞国际航段。" },
  { code: "CN-INC", iata: "INC", nameZh: "银川", provinceZh: "宁夏回族自治区", stationName: "河东机场", lat: 38.4872, lng: 106.2309, noteZh: "国内航班 2 小时抵北京/西安，联程国际航班便利。" },
  { code: "CN-XNN", iata: "XNN", nameZh: "西宁", provinceZh: "青海省", stationName: "曹家堡机场", lat: 36.6171, lng: 101.7782, noteZh: "国内航班直飞北京/成都/上海联程衔接洲际航班。" },
  { code: "CN-URC", iata: "URC", nameZh: "乌鲁木齐", provinceZh: "新疆维吾尔自治区", stationName: "地窝堡机场", lat: 43.8256, lng: 87.6168, noteZh: "中亚及欧亚航线便捷，美洲线多经北京/广州联程。" },
  { code: "CN-HET", iata: "HET", nameZh: "呼和浩特", provinceZh: "内蒙古自治区", stationName: "呼和浩特东站", lat: 40.8414, lng: 111.7519, noteZh: "京包高铁 2.2 小时直抵北京北，无缝衔接首都机场。" },
  { code: "CN-LXA", iata: "LXA", nameZh: "拉萨", provinceZh: "西藏自治区", stationName: "贡嘎机场", lat: 29.6525, lng: 91.1721, noteZh: "国内航班经成都/北京/重庆衔接国际主段。" },
  { code: "CN-ZUH", iata: "ZUH", nameZh: "珠海", provinceZh: "广东省", stationName: "珠海站/港珠澳大桥口岸", lat: 22.271, lng: 113.5767, noteZh: "港珠澳大桥 45 分钟直抵香港机场，广珠城际直通广州南。" },
  { code: "CN-NGB", iata: "NGB", nameZh: "宁波", provinceZh: "浙江省", stationName: "宁波站", lat: 29.8683, lng: 121.544, noteZh: "高铁 1h50m 抵上海虹桥，长三角出境高效枢纽。" },
  { code: "CN-WUX", iata: "WUX", nameZh: "无锡", provinceZh: "江苏省", stationName: "无锡站", lat: 31.4912, lng: 120.3119, noteZh: "沪宁高铁 45 分钟直抵上海虹桥衔接浦东国际航班。" },
  { code: "CN-XUZ", iata: "XUZ", nameZh: "徐州", provinceZh: "江苏省", stationName: "徐州东站", lat: 34.2044, lng: 117.2841, noteZh: "京沪高铁 2.5 小时抵北京南、2.8 小时抵上海虹桥。" },
  { code: "CN-WEH", iata: "WEH", nameZh: "威海", provinceZh: "山东省", stationName: "威海站/大水泊机场", lat: 37.5131, lng: 122.1204, noteZh: "青荣城际直连青岛胶东机场与济南，亦可经京沪联程出境。" },
  { code: "CN-YNT", iata: "YNT", nameZh: "烟台", provinceZh: "山东省", stationName: "烟台南站/蓬莱机场", lat: 37.4638, lng: 121.4479, noteZh: "蓬莱国际机场日韩直飞便利，欧美航线经京沪/青岛联程。" },
  { code: "CN-SHP", iata: "BPE", nameZh: "秦皇岛", provinceZh: "河北省", stationName: "秦皇岛站", lat: 39.9354, lng: 119.5996, noteZh: "京哈高铁 2 小时直抵北京，高效衔接首都/大兴国际机场。" },
  { code: "CN-SYX", iata: "SYX", nameZh: "三亚", provinceZh: "海南省", stationName: "凤凰国际机场", lat: 18.2528, lng: 109.5119, noteZh: "国内航班直连广州/香港/上海枢纽，或经海口美兰联程出境。" },
  { code: "CN-HKG", iata: "HKG", nameZh: "中国香港", provinceZh: "香港特别行政区", stationName: "香港机场快线", lat: 22.3193, lng: 114.1694, noteZh: "港铁机场快线 24 分钟直达香港国际机场，全球直飞网络极密。" },
  { code: "CN-MFM", iata: "MFM", nameZh: "中国澳门", provinceZh: "澳门特别行政区", stationName: "港珠澳大桥澳门口岸", lat: 22.1987, lng: 113.5439, noteZh: "经港珠澳大桥直通车 45 分钟直抵香港国际机场。" },
];

const HUB_COORDS: Record<GatewayCode, { id: string; railId: string; nameZh: string; railNameZh: string; lat: number; lng: number }> = {
  PEK: { id: "PEK", railId: "BJ_RAIL", nameZh: "北京首都机场", railNameZh: "北京南站", lat: 40.0799, lng: 116.6031 },
  PVG: { id: "PVG", railId: "SHQ_RAIL", nameZh: "上海浦东机场", railNameZh: "上海虹桥站", lat: 31.1443, lng: 121.8083 },
  CAN: { id: "CAN", railId: "GZN_RAIL", nameZh: "广州白云机场", railNameZh: "广州南站", lat: 23.3924, lng: 113.2988 },
  HKG: { id: "HKG", railId: "XJL_RAIL", nameZh: "香港国际机场", railNameZh: "香港西九龙站", lat: 22.308, lng: 113.9185 },
  TFU: { id: "TFU", railId: "CTU_RAIL", nameZh: "成都天府机场", railNameZh: "成都东站", lat: 30.3125, lng: 104.4413 },
};

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildFeederForGateway(seed: RawCitySeed, gw: GatewayCode): CityFeederOption {
  const hub = HUB_COORDS[gw];
  const originNodeId = `${seed.iata}_RAIL`;
  const distKm = Math.round(haversineKm(seed.lat, seed.lng, hub.lat, hub.lng));

  // Macau -> HKG via Hong Kong-Zhuhai-Macao Bridge shuttle/cross-border bus or ferry
  if (seed.code === "CN-MFM" && gw === "HKG") {
    return {
      gateway: "HKG",
      costOwCny: 65,
      hoursOw: 1.3,
      segments: [
        {
          from: originNodeId,
          to: "HKG",
          mode: "transit",
          title: "澳门口岸 → 香港国际机场",
          durationLabel: "1h 15m",
          costOwCny: 65,
          serviceNote: "港珠澳大桥直通巴士 / 跨境海天客轮（含口岸通关时间）",
        },
      ],
    };
  }

  // Same-city local airport transfer
  if (distKm < 65) {
    const cost = gw === "HKG" ? 105 : gw === "CAN" ? 9 : 26;
    const durLabel = gw === "CAN" ? "1h 15m" : "50m";
    return {
      gateway: gw,
      costOwCny: cost,
      hoursOw: gw === "CAN" ? 1.25 : 0.9,
      segments: [
        {
          from: originNodeId,
          to: gw,
          mode: "transit",
          title: `${seed.nameZh}市区 → ${hub.nameZh}`,
          durationLabel: durLabel,
          costOwCny: cost,
          serviceNote: "市内机场快线 / 轨交直达",
        },
      ],
    };
  }

  // HSR corridor (< 1250 km and not Hainan/Xinjiang/Tibet/Macau-cross-sea)
  const islandOrFarWest = ["CN-HAK", "CN-URC", "CN-LXA", "CN-XNN"].includes(seed.code);
  if (!islandOrFarWest && distKm <= 1250 && gw !== "TFU") {
    const railHours = Number(Math.max(0.5, distKm / 235).toFixed(1));
    const railCost = Math.round(Math.max(45, distKm * 0.48));
    const lastMileCost = gw === "HKG" ? 105 : gw === "PVG" ? 26 : gw === "CAN" ? 9 : 25;
    const lastMileMins = gw === "HKG" ? 24 : gw === "PVG" ? 40 : gw === "CAN" ? 75 : 45;
    const totalHours = Number((railHours + lastMileMins / 60 + 0.35).toFixed(1));
    return {
      gateway: gw,
      variantId: gw === "HKG" ? "direct_rail" : undefined,
      variantLabel: gw === "HKG" ? "高铁赴西九龙转机场快线" : undefined,
      costOwCny: railCost + lastMileCost,
      hoursOw: totalHours,
      segments: [
        {
          from: originNodeId,
          to: hub.railId,
          mode: "rail",
          title: `${seed.stationName.split("/")[0]} → ${hub.railNameZh}`,
          durationLabel: `${railHours}h`,
          costOwCny: railCost,
          serviceNote: "高铁二等座参考（12306 实时为准）",
        },
        {
          from: hub.railId,
          to: gw,
          mode: "transit",
          title: `${hub.railNameZh} → ${hub.nameZh}`,
          durationLabel: `${lastMileMins}m`,
          costOwCny: lastMileCost,
          serviceNote: "枢纽轨交 / 机场快线衔接",
        },
      ],
    };
  }

  // Domestic flight feeder
  const flightHours = Number(Math.max(1.5, distKm / 760 + 0.6).toFixed(1));
  const flightCost = Math.round(Math.min(1350, Math.max(420, 260 + distKm * 0.42)));
  return {
    gateway: gw,
    costOwCny: flightCost,
    hoursOw: Number((flightHours + 1.2).toFixed(1)),
    segments: [
      {
        from: originNodeId,
        to: gw,
        mode: "flight",
        title: `${seed.nameZh} → ${hub.nameZh}`,
        durationLabel: `${flightHours}h`,
        costOwCny: flightCost,
        serviceNote: "国内联程经济舱参考（含税估算）",
      },
    ],
  };
}

export const CHINA_HUB_NODES: Record<string, GeoNode> = {
  GZN_RAIL: { id: "GZN_RAIL", nameZh: "广州南站", code: "IZQ", cityZh: "广州", lat: 22.989, lng: 113.269, kind: "station", noteZh: "换乘广州地铁 2 号线至嘉禾望岗转 3 号线北延段，约 1 小时 15 分钟直达白云机场（¥9）。" },
  CAN: { id: "CAN", nameZh: "广州白云国际机场", code: "CAN", cityZh: "广州", lat: 23.3924, lng: 113.2988, kind: "hub", noteZh: "华南国际航空枢纽，T1/T2 均地铁直达。" },
  SZB_RAIL: { id: "SZB_RAIL", nameZh: "深圳北站", code: "IOQ", cityZh: "深圳", lat: 22.6097, lng: 114.0291, kind: "station", noteZh: "衔接深圳湾口岸跨境专车或高铁直达香港西九龙。" },
  XJL_RAIL: { id: "XJL_RAIL", nameZh: "香港西九龙站", code: "WEK", cityZh: "香港", lat: 22.3036, lng: 114.165, kind: "station", noteZh: "一地两检口岸，步行至九龙站乘机场快线 24 分钟直抵 HKG（约 ¥105）。" },
  HKG: { id: "HKG", nameZh: "香港国际机场", code: "HKG", cityZh: "香港", lat: 22.308, lng: 113.9185, kind: "hub", noteZh: "持中国大陆护照与联程机票可免港澳通行证过境停留最多 7 天。" },
  SHQ_RAIL: { id: "SHQ_RAIL", nameZh: "上海虹桥站", code: "AOH", cityZh: "上海", lat: 31.194, lng: 121.3204, kind: "station", noteZh: "换乘上海轨道交通市域机场线，40 分钟直达浦东机场 T1/T2（¥26）。" },
  PVG: { id: "PVG", nameZh: "上海浦东国际机场", code: "PVG", cityZh: "上海", lat: 31.1443, lng: 121.8083, kind: "hub", noteZh: "华东国际航空枢纽，长三角高铁高效直通。" },
  PEK: { id: "PEK", nameZh: "北京首都国际机场", code: "PEK", cityZh: "北京", lat: 40.0799, lng: 116.6031, kind: "hub", noteZh: "国航华北主枢纽，首都机场线 25 分钟直达市区。" },
  TFU: { id: "TFU", nameZh: "成都天府国际机场", code: "TFU", cityZh: "成都", lat: 30.3125, lng: 104.4413, kind: "hub", noteZh: "西南国际航空枢纽，地铁 18 号线直达成都南/东站。" },
  XMN: { id: "XMN", nameZh: "厦门高崎国际机场", code: "XMN", cityZh: "厦门", lat: 24.544, lng: 118.1277, kind: "transit", noteZh: "厦航国内中转站，联程行李可直挂海外首站。" },
  BJ_RAIL: { id: "BJ_RAIL", nameZh: "北京南站", code: "VNP", cityZh: "北京", lat: 39.8651, lng: 116.3789, kind: "station", noteZh: "华北高铁主枢纽，换乘首都机场线或大兴机场线。" },
  CTU_RAIL: { id: "CTU_RAIL", nameZh: "成都东站", code: "ICW", cityZh: "成都", lat: 30.6305, lng: 104.1419, kind: "station", noteZh: "西南高铁枢纽，换乘地铁 18 号线直抵天府机场。" },
};

// Register all 42 city origin nodes dynamically
for (const s of CITY_SEEDS) {
  const nodeId = `${s.iata}_RAIL`;
  if (!CHINA_HUB_NODES[nodeId]) {
    CHINA_HUB_NODES[nodeId] = {
      id: nodeId,
      nameZh: s.stationName,
      code: s.iata,
      cityZh: s.nameZh,
      lat: s.lat,
      lng: s.lng,
      kind: "origin",
      noteZh: s.noteZh,
    };
  }
}

export const CHINA_CITIES: ChinaCityNode[] = CITY_SEEDS.map((s) => {
  const gateways: GatewayCode[] = ["PEK", "PVG", "CAN", "HKG", "TFU"];
  const feeders: CityFeederOption[] = gateways.map((gw) => buildFeederForGateway(s, gw));

  // Add cross-border bus alternative for Pearl River Delta & Southern HSR cities via Shenzhen -> HKG
  if (["CN-SZ", "CN-GZ", "CN-CSX", "CN-WUH", "CN-ZUH"].includes(s.code)) {
    const hkgBase = feeders.find((f) => f.gateway === "HKG")!;
    const busSegments: FeederLeg[] =
      s.code === "CN-SZ"
        ? [
            {
              from: "SZB_RAIL",
              to: "HKG",
              mode: "transit",
              title: "深圳湾口岸 / 深圳北 → 香港国际机场",
              durationLabel: "1h 20m",
              costOwCny: 118,
              serviceNote: "深圳湾口岸跨境商务车 / 机场直通大巴",
            },
          ]
        : [
            {
              from: `${s.iata}_RAIL`,
              to: "SZB_RAIL",
              mode: "rail",
              title: `${s.nameZh} → 深圳北`,
              durationLabel: "约 1.5h",
              costOwCny: Math.max(0, hkgBase.costOwCny - 238),
              serviceNote: "广深港高铁衔接",
            },
            {
              from: "SZB_RAIL",
              to: "HKG",
              mode: "transit",
              title: "深圳北/口岸 → 香港机场",
              durationLabel: "1h 20m",
              costOwCny: 118,
              serviceNote: "深圳湾口岸跨境商务车/接驳大巴",
            },
          ];
    feeders.push({
      gateway: "HKG",
      variantId: "cross_border_bus",
      variantLabel: "经深圳湾口岸跨境巴士（省钱）",
      costOwCny: s.code === "CN-SZ" ? 118 : Math.max(118, hkgBase.costOwCny - 120),
      hoursOw: s.code === "CN-SZ" ? 1.4 : Number((hkgBase.hoursOw + 0.6).toFixed(1)),
      segments: busSegments,
    });
  }

  return {
    code: s.code,
    nameZh: s.nameZh,
    provinceZh: s.provinceZh,
    railStationId: `${s.iata}_RAIL`,
    lat: s.lat,
    lng: s.lng,
    feeders,
  };
});

export function findChinaCity(code: string): ChinaCityNode {
  return CHINA_CITIES.find((c) => c.code === code) ?? CHINA_CITIES[0]!;
}
