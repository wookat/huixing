import type { UniversityCampus, UniversityPolicy } from "./types";

/**
 * 全国多校区（含跨城异地校区与主要分院）真实校区地理目录。
 * 统一按同等规则服务全国高校，不特例化任何单校；选定校区后自动同步实际所在城市、高铁/航空出发地与签证领区。
 */
export const UNIVERSITY_CAMPUSES_BY_SCHOOL_ID: Record<string, UniversityCampus[]> = {
  "cn-bj-tsinghua": [
    { id: "thu-bj", nameZh: "北京校本部", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 40.0005, lng: 116.3267, isMain: true },
    { id: "thu-sz", nameZh: "深圳国际研究生院", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.5924, lng: 113.9721, eduDomains: ["sz.tsinghua.edu.cn"] },
  ],
  "cn-bj-pku": [
    { id: "pku-bj", nameZh: "北京校本部（燕园/医学部）", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 39.9929, lng: 116.3109, isMain: true },
    { id: "pku-sz", nameZh: "深圳研究生院", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.5944, lng: 113.9765, eduDomains: ["pkusz.edu.cn"] },
  ],
  "cn-bj-ruc": [
    { id: "ruc-bj", nameZh: "北京中关村/通州校区", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 39.9702, lng: 116.3134, isMain: true },
    { id: "ruc-szv", nameZh: "苏州校区", cityZh: "苏州市", provinceZh: "江苏省", cityCode: "CN-SZV", lat: 31.2775, lng: 120.7429 },
  ],
  "cn-bj-bnu": [
    { id: "bnu-bj", nameZh: "北京海淀/昌平校区", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 39.9619, lng: 116.3662, isMain: true },
    { id: "bnu-zuh", nameZh: "珠海校区", cityZh: "珠海市", provinceZh: "广东省", cityCode: "CN-ZUH", lat: 22.3489, lng: 113.5372 },
  ],
  "cn-bj-buaa": [
    { id: "buaa-bj", nameZh: "北京学院路/沙河校区", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 39.9817, lng: 116.3474, isMain: true },
    { id: "buaa-hgh", nameZh: "杭州国际校园", cityZh: "杭州市", provinceZh: "浙江省", cityCode: "CN-HGH", lat: 30.3886, lng: 119.9964 },
  ],
  "cn-bj-bit": [
    { id: "bit-bj", nameZh: "北京中关村/良乡校区", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 39.9612, lng: 116.3106, isMain: true },
    { id: "bit-zuh", nameZh: "珠海校区", cityZh: "珠海市", provinceZh: "广东省", cityCode: "CN-ZUH", lat: 22.3627, lng: 113.5419 },
  ],
  "cn-bj-cau": [
    { id: "cau-bj", nameZh: "北京东西校区", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 40.0028, lng: 116.3578, isMain: true },
    { id: "cau-ynt", nameZh: "烟台研究院", cityZh: "烟台市", provinceZh: "山东省", cityCode: "CN-YNT", lat: 37.4488, lng: 121.4547 },
  ],
  "cn-bj-ncepu": [
    { id: "ncepu-bj", nameZh: "北京校部", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 40.0897, lng: 116.3087, isMain: true },
    { id: "ncepu-bd", nameZh: "保定校区", cityZh: "保定市", provinceZh: "河北省", cityCode: "CN-SJW", lat: 38.8878, lng: 115.5152 },
  ],
  "cn-bj-cup": [
    { id: "cup-bj", nameZh: "北京昌平校本部", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 40.2206, lng: 116.2454, isMain: true },
    { id: "cup-klmy", nameZh: "克拉玛依校区", cityZh: "克拉玛依市", provinceZh: "新疆维吾尔自治区", cityCode: "CN-URC", lat: 45.5799, lng: 84.8892 },
  ],
  "cn-bj-ucas": [
    { id: "ucas-bj", nameZh: "北京雁栖湖/玉泉路/各研究所", cityZh: "北京市", provinceZh: "北京市", cityCode: "CN-BJ", lat: 40.4083, lng: 116.6788, isMain: true },
    { id: "ucas-sh", nameZh: "上海分院培养单位", cityZh: "上海市", provinceZh: "上海市", cityCode: "CN-SH", lat: 31.2089, lng: 121.4519 },
    { id: "ucas-sz", nameZh: "深圳先进技术研究院", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.5931, lng: 113.9794 },
    { id: "ucas-hgh", nameZh: "杭州高等研究院", cityZh: "杭州市", provinceZh: "浙江省", cityCode: "CN-HGH", lat: 30.1404, lng: 120.0825 },
    { id: "ucas-nkg", nameZh: "南京学院/南京分院", cityZh: "南京市", provinceZh: "江苏省", cityCode: "CN-NKG", lat: 32.0942, lng: 118.9269 },
    { id: "ucas-wuh", nameZh: "武汉分院培养单位", cityZh: "武汉市", provinceZh: "湖北省", cityCode: "CN-WUH", lat: 30.5435, lng: 114.3496 },
    { id: "ucas-ctu", nameZh: "成都学院/成都分院", cityZh: "成都市", provinceZh: "四川省", cityCode: "CN-CTU", lat: 30.6352, lng: 104.0697 },
    { id: "ucas-hfe", nameZh: "合肥物质科学研究院", cityZh: "合肥市", provinceZh: "安徽省", cityCode: "CN-HFE", lat: 31.9061, lng: 117.1678 },
    { id: "ucas-she", nameZh: "沈阳/大连培养单位", cityZh: "沈阳市", provinceZh: "辽宁省", cityCode: "CN-SHE", lat: 41.7681, lng: 123.4384 },
    { id: "ucas-xiy", nameZh: "西安/兰州培养单位", cityZh: "西安市", provinceZh: "陕西省", cityCode: "CN-XIY", lat: 34.2302, lng: 108.9539 },
  ],
  "cn-hl-hit": [
    { id: "hit-hrb", nameZh: "哈尔滨校本部", cityZh: "哈尔滨市", provinceZh: "黑龙江省", cityCode: "CN-HRB", lat: 45.7433, lng: 126.6327, isMain: true, eduDomains: ["hit.edu.cn"] },
    { id: "hit-sz", nameZh: "深圳校区", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.5877, lng: 113.9684, eduDomains: ["hitsz.edu.cn", "stu.hit.edu.cn"] },
    { id: "hit-weh", nameZh: "威海校区", cityZh: "威海市", provinceZh: "山东省", cityCode: "CN-WEH", lat: 37.5327, lng: 122.0789, eduDomains: ["hitwh.edu.cn"] },
  ],
  "cn-hl-hrbeu": [
    { id: "hrbeu-hrb", nameZh: "哈尔滨校本部", cityZh: "哈尔滨市", provinceZh: "黑龙江省", cityCode: "CN-HRB", lat: 45.7764, lng: 126.6822, isMain: true },
    { id: "hrbeu-tao", nameZh: "青岛创新发展基地", cityZh: "青岛市", provinceZh: "山东省", cityCode: "CN-TAO", lat: 35.8758, lng: 120.0564 },
    { id: "hrbeu-ynt", nameZh: "烟台研究院", cityZh: "烟台市", provinceZh: "山东省", cityCode: "CN-YNT", lat: 37.5621, lng: 121.2241 },
  ],
  "cn-ln-dlut": [
    { id: "dlut-dlc", nameZh: "大连凌水/开发区校区", cityZh: "大连市", provinceZh: "辽宁省", cityCode: "CN-DLC", lat: 38.8819, lng: 121.5293, isMain: true },
    { id: "dlut-pjn", nameZh: "盘锦校区", cityZh: "盘锦市", provinceZh: "辽宁省", cityCode: "CN-SHE", lat: 40.7689, lng: 122.1045 },
  ],
  "cn-ln-neu": [
    { id: "neu-she", nameZh: "沈阳南湖/浑南校区", cityZh: "沈阳市", provinceZh: "辽宁省", cityCode: "CN-SHE", lat: 41.7647, lng: 123.4184, isMain: true },
    { id: "neu-shp", nameZh: "秦皇岛分校", cityZh: "秦皇岛市", provinceZh: "河北省", cityCode: "CN-SHP", lat: 39.9369, lng: 119.5553, eduDomains: ["neuq.edu.cn"] },
  ],
  "cn-sd-sdu": [
    { id: "sdu-tna", nameZh: "济南校本部", cityZh: "济南市", provinceZh: "山东省", cityCode: "CN-TNA", lat: 36.6752, lng: 117.0596, isMain: true },
    { id: "sdu-tao", nameZh: "青岛校区", cityZh: "青岛市", provinceZh: "山东省", cityCode: "CN-TAO", lat: 36.3645, lng: 120.6902 },
    { id: "sdu-weh", nameZh: "威海校区", cityZh: "威海市", provinceZh: "山东省", cityCode: "CN-WEH", lat: 37.5305, lng: 122.0563 },
  ],
  "cn-gd-sysu": [
    { id: "sysu-gz", nameZh: "广州南/北/东校园", cityZh: "广州市", provinceZh: "广东省", cityCode: "CN-GZ", lat: 23.0965, lng: 113.2983, isMain: true },
    { id: "sysu-zuh", nameZh: "珠海校区", cityZh: "珠海市", provinceZh: "广东省", cityCode: "CN-ZUH", lat: 22.3457, lng: 113.5917 },
    { id: "sysu-sz", nameZh: "深圳校区", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.8012, lng: 113.9547 },
  ],
  "cn-gd-jnu": [
    { id: "jnu-gz", nameZh: "广州石牌/番禺/华文校区", cityZh: "广州市", provinceZh: "广东省", cityCode: "CN-GZ", lat: 23.1301, lng: 113.3474, isMain: true },
    { id: "jnu-zuh", nameZh: "珠海校区", cityZh: "珠海市", provinceZh: "广东省", cityCode: "CN-ZUH", lat: 22.2539, lng: 113.5335 },
    { id: "jnu-sz", nameZh: "深圳校区", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.5364, lng: 113.9817 },
  ],
  "cn-gd-scnu": [
    { id: "scnu-gz", nameZh: "广州石牌/大学城校区", cityZh: "广州市", provinceZh: "广东省", cityCode: "CN-GZ", lat: 23.1391, lng: 113.3489, isMain: true },
    { id: "scnu-fs", nameZh: "佛山南海校区", cityZh: "佛山市", provinceZh: "广东省", cityCode: "CN-GZ", lat: 23.1497, lng: 113.0273 },
    { id: "scnu-sw", nameZh: "汕尾滨海校区", cityZh: "汕尾市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.7429, lng: 115.3249 },
  ],
  "cn-zj-zju": [
    { id: "zju-hgh", nameZh: "杭州紫金港/玉泉等校区", cityZh: "杭州市", provinceZh: "浙江省", cityCode: "CN-HGH", lat: 30.3027, lng: 120.0867, isMain: true },
    { id: "zju-haining", nameZh: "海宁国际校区", cityZh: "嘉兴海宁市", provinceZh: "浙江省", cityCode: "CN-HGH", lat: 30.5269, lng: 120.7204 },
    { id: "zju-zhoushan", nameZh: "舟山校区", cityZh: "舟山市", provinceZh: "浙江省", cityCode: "CN-NGB", lat: 30.0156, lng: 122.1422 },
    { id: "zju-ngb", nameZh: "宁波校区/工程师分院", cityZh: "宁波市", provinceZh: "浙江省", cityCode: "CN-NGB", lat: 29.8112, lng: 121.5594 },
  ],
  "cn-js-nju": [
    { id: "nju-nkg", nameZh: "南京鼓楼/仙林/浦口校区", cityZh: "南京市", provinceZh: "江苏省", cityCode: "CN-NKG", lat: 32.1144, lng: 118.9585, isMain: true },
    { id: "nju-szv", nameZh: "苏州校区", cityZh: "苏州市", provinceZh: "江苏省", cityCode: "CN-SZV", lat: 31.3458, lng: 120.4337 },
  ],
  "cn-js-seu": [
    { id: "seu-nkg", nameZh: "南京四牌楼/九龙湖校区", cityZh: "南京市", provinceZh: "江苏省", cityCode: "CN-NKG", lat: 31.8878, lng: 118.8195, isMain: true },
    { id: "seu-wux", nameZh: "无锡校区", cityZh: "无锡市", provinceZh: "江苏省", cityCode: "CN-WUX", lat: 31.4883, lng: 120.3694 },
    { id: "seu-szv", nameZh: "苏州校区", cityZh: "苏州市", provinceZh: "江苏省", cityCode: "CN-SZV", lat: 31.2782, lng: 120.7376 },
  ],
  "cn-js-hhu": [
    { id: "hhu-nkg", nameZh: "南京西康路/江宁校区", cityZh: "南京市", provinceZh: "江苏省", cityCode: "CN-NKG", lat: 32.0574, lng: 118.7582, isMain: true },
    { id: "hhu-czh", nameZh: "常州校区", cityZh: "常州市", provinceZh: "江苏省", cityCode: "CN-WUX", lat: 31.7183, lng: 119.5892 },
  ],
  "cn-js-nuaa": [
    { id: "nuaa-nkg", nameZh: "南京明故宫/将军路校区", cityZh: "南京市", provinceZh: "江苏省", cityCode: "CN-NKG", lat: 32.0352, lng: 118.8186, isMain: true },
    { id: "nuaa-tml", nameZh: "天目湖校区（溧阳）", cityZh: "常州溧阳市", provinceZh: "江苏省", cityCode: "CN-NKG", lat: 31.3924, lng: 119.4426 },
  ],
  "cn-js-njust": [
    { id: "njust-nkg", nameZh: "南京校本部", cityZh: "南京市", provinceZh: "江苏省", cityCode: "CN-NKG", lat: 32.0277, lng: 118.8551, isMain: true },
    { id: "njust-jy", nameZh: "江阴校区", cityZh: "无锡江阴市", provinceZh: "江苏省", cityCode: "CN-WUX", lat: 31.8944, lng: 120.1456 },
  ],
  "cn-ah-ustc": [
    { id: "ustc-hfe", nameZh: "合肥校本部", cityZh: "合肥市", provinceZh: "安徽省", cityCode: "CN-HFE", lat: 31.8396, lng: 117.2697, isMain: true },
    { id: "ustc-szv", nameZh: "苏州高等研究院", cityZh: "苏州市", provinceZh: "江苏省", cityCode: "CN-SZV", lat: 31.2764, lng: 120.7399 },
    { id: "ustc-sh", nameZh: "上海研究院", cityZh: "上海市", provinceZh: "上海市", cityCode: "CN-SH", lat: 31.1355, lng: 121.5471 },
  ],
  "cn-ah-hfut": [
    { id: "hfut-hfe", nameZh: "合肥屯溪路/翡翠湖校区", cityZh: "合肥市", provinceZh: "安徽省", cityCode: "CN-HFE", lat: 31.8442, lng: 117.2952, isMain: true },
    { id: "hfut-xc", nameZh: "宣城校区", cityZh: "宣城市", provinceZh: "安徽省", cityCode: "CN-HFE", lat: 30.9038, lng: 118.7077 },
  ],
  "cn-sn-nwpu": [
    { id: "nwpu-xiy", nameZh: "西安友谊/长安校区", cityZh: "西安市", provinceZh: "陕西省", cityCode: "CN-XIY", lat: 34.2422, lng: 108.9125, isMain: true },
    { id: "nwpu-tc", nameZh: "太仓智汇港校区", cityZh: "苏州太仓市", provinceZh: "江苏省", cityCode: "CN-SZV", lat: 31.4841, lng: 121.1869 },
  ],
  "cn-sn-xjtu": [
    { id: "xjtu-xiy", nameZh: "西安兴庆/雁塔/创新港", cityZh: "西安市", provinceZh: "陕西省", cityCode: "CN-XIY", lat: 34.2464, lng: 108.9839, isMain: true },
    { id: "xjtu-szv", nameZh: "苏州研究院/纳米学院", cityZh: "苏州市", provinceZh: "江苏省", cityCode: "CN-SZV", lat: 31.2797, lng: 120.7421 },
  ],
  "cn-sc-uestc": [
    { id: "uestc-ctu", nameZh: "成都清水河/沙河校区", cityZh: "成都市", provinceZh: "四川省", cityCode: "CN-CTU", lat: 30.7501, lng: 103.9301, isMain: true },
    { id: "uestc-sz", nameZh: "深圳高等研究院", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.6584, lng: 114.0315 },
  ],
  "cn-hb-whu": [
    { id: "whu-wuh", nameZh: "武汉校本部", cityZh: "武汉市", provinceZh: "湖北省", cityCode: "CN-WUH", lat: 30.5363, lng: 114.3643, isMain: true },
    { id: "whu-sz", nameZh: "深圳研究院", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.5315, lng: 113.9498 },
  ],
  "cn-hb-hust": [
    { id: "hust-wuh", nameZh: "武汉主校区/同济医学院", cityZh: "武汉市", provinceZh: "湖北省", cityCode: "CN-WUH", lat: 30.5139, lng: 114.4135, isMain: true },
    { id: "hust-sz", nameZh: "深圳研究院", cityZh: "深圳市", provinceZh: "广东省", cityCode: "CN-SZ", lat: 22.5332, lng: 113.9502 },
  ],
  "cn-sh-sjtu": [
    { id: "sjtu-sh", nameZh: "上海闵行/徐汇/医学院", cityZh: "上海市", provinceZh: "上海市", cityCode: "CN-SH", lat: 31.0258, lng: 121.4368, isMain: true },
    { id: "sjtu-syx", nameZh: "海南研究院（三亚）", cityZh: "三亚市", provinceZh: "海南省", cityCode: "CN-SYX", lat: 18.3324, lng: 109.1604 },
  ],
  "cn-fj-xmu": [
    { id: "xmu-xmn", nameZh: "厦门思明/翔安校区", cityZh: "厦门市", provinceZh: "福建省", cityCode: "CN-XMN", lat: 24.4362, lng: 118.0972, isMain: true },
    { id: "xmu-zz", nameZh: "漳州校区", cityZh: "漳州市", provinceZh: "福建省", cityCode: "CN-XMN", lat: 24.3746, lng: 118.0462 },
  ],
  "cn-jx-jxnu": [
    { id: "jxnu-yaohu", nameZh: "南昌瑶湖校区", cityZh: "南昌市", provinceZh: "江西省", cityCode: "CN-KHN", lat: 28.6819, lng: 116.0319, isMain: true },
    { id: "jxnu-qsh", nameZh: "南昌青山湖校区", cityZh: "南昌市", provinceZh: "江西省", cityCode: "CN-KHN", lat: 28.6814, lng: 115.9281 },
  ],
  "cn-gd-scut": [
    { id: "scut-wushan", nameZh: "广州五山/大学城/国际校区", cityZh: "广州市", provinceZh: "广东省", cityCode: "CN-GZ", lat: 23.1538, lng: 113.3469, isMain: true },
  ],
};

export function getUniversityCampuses(schoolId: string): UniversityCampus[] {
  return UNIVERSITY_CAMPUSES_BY_SCHOOL_ID[schoolId] ?? [];
}

export function resolveUniversityCampus(
  policy: Pick<UniversityPolicy, "id" | "campuses">,
  campusId?: string | null
): UniversityCampus | null {
  const list = policy.campuses ?? UNIVERSITY_CAMPUSES_BY_SCHOOL_ID[policy.id] ?? [];
  if (list.length === 0) return null;
  if (campusId) {
    const exact = list.find((c) => c.id === campusId);
    if (exact) return exact;
  }
  return list.find((c) => c.isMain) ?? list[0] ?? null;
}

/**
 * 跨城异地校区快速搜索匹配项（如搜索“深圳”、“威海”、“珠海”、“太仓”、“秦皇岛”时直接提示对应校区）
 */
export function hasCrossCityCampuses(schoolId: string): boolean {
  const list = UNIVERSITY_CAMPUSES_BY_SCHOOL_ID[schoolId];
  if (!list || list.length < 2) return false;
  const cities = new Set(list.map((c) => c.cityCode));
  return cities.size > 1;
}
