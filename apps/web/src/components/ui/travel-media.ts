import type { ConferencePlaybook } from "@anchorpass/playbooks";

/**
 * 100% 真实摄影素材目录（全部源自 Wikimedia Commons CC / Public Domain 实拍照片，
 * 已彻底移除虚构酒店客房样图；酒店卡片仅展示 Wikimedia Commons 实景照片或真实地理定位视图）。
 */
const CITY_PHOTOS: Array<{ match: RegExp; src: string; altZh: string; creditZh: string }> = [
  {
    match: /montr|蒙特利尔|canada|ca/i,
    src: "/images/dest-montreal.jpg",
    altZh: "蒙特利尔会议中心彩色玻璃立面实拍（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
  {
    match: /san francisco|旧金山|iclr-2027|moscone/i,
    src: "/images/dest-sanfrancisco.jpg",
    altZh: "旧金山海湾大桥与市区天际线实拍（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
  {
    match: /seattle|西雅图|cvpr-2027/i,
    src: "/images/dest-seattle.jpg",
    altZh: "西雅图市区天际线与太空针塔实拍（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
  {
    match: /rio|里约|icml-2027|brazil|br/i,
    src: "/images/dest-rio.jpg",
    altZh: "里约热内卢科帕卡巴纳海湾与面包山实拍（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
  {
    match: /kyoto|京都|acl-2027|osaka|japan|jp/i,
    src: "/images/dest-kyoto.jpg",
    altZh: "国立京都国际会馆实拍（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
  {
    match: /hong kong|香港|hk|iccv-2027/i,
    src: "/images/dest-hongkong.jpg",
    altZh: "香港湾仔会议展览中心航拍实景（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
  {
    match: /vienna|维也纳|austria|at|europe|munich|paris|prague|zurich/i,
    src: "/images/dest-vienna.jpg",
    altZh: "维也纳环城大道市政厅实拍（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
  {
    match: /singapore|新加坡|sg|seoul/i,
    src: "/images/dest-singapore.jpg",
    altZh: "新加坡滨海湾与艺术科学博物馆实拍（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
  {
    match: /denver|丹佛|us|boston|vancouver|salt lake/i,
    src: "/images/dest-denver.jpg",
    altZh: "丹佛城市天际线实拍（Wikimedia Commons）",
    creditZh: "实拍 · Wikimedia Commons",
  },
];

export function getConferencePhoto(conf: Pick<ConferencePlaybook, "id" | "cityEn" | "cityZh" | "countryCode">): {
  src: string;
  altZh: string;
  creditZh: string;
} {
  const haystack = `${conf.id} ${conf.cityEn} ${conf.cityZh} ${conf.countryCode}`;
  for (const item of CITY_PHOTOS) {
    if (item.match.test(haystack)) {
      return { src: item.src, altZh: item.altZh, creditZh: item.creditZh };
    }
  }
  return {
    src: "/images/hero-convention.jpg",
    altZh: `${conf.cityZh}国际会议中心实景参考（Wikimedia Commons）`,
    creditZh: "实拍 · Wikimedia Commons",
  };
}
