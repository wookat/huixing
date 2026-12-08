#!/usr/bin/env node
/**
 * 会行 · HuiXing 开源权威数据集同步与编译脚本
 * 数据源：
 *  1. ccfddl/ccf-deadlines (GitHub MIT) — CCF 十大领域 A/B/C 全量国际学术会议目录
 *  2. roy-tian/cn-universities (GitHub Apache-2.0) — 教育部全国高校名单及 985 / 211 / 双一流权威标记
 *
 * 运行方式：
 *  node scripts/sync-datasets.mjs --oss-dir <path-to-cloned-repos>
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function getGitSha(repoDir) {
  try {
    return execSync("git rev-parse --short HEAD", { cwd: repoDir, encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const PLAYBOOKS_SRC = path.join(REPO_ROOT, "packages", "playbooks", "src");

const argIdx = process.argv.indexOf("--oss-dir");
const OSS_DIR =
  argIdx >= 0 && process.argv[argIdx + 1]
    ? path.resolve(process.argv[argIdx + 1])
    : path.join(REPO_ROOT, ".oss-cache");

// =====================================================================
// 1. 全国 42 城映射表（按城市名与省会兜底，彻底取代衡阳/上饶写死）
// =====================================================================
const CITY_NAME_TO_CODE = {
  北京: "CN-BJ",
  上海: "CN-SH",
  广州: "CN-GZ",
  深圳: "CN-SZ",
  杭州: "CN-HGH",
  南京: "CN-NKG",
  武汉: "CN-WUH",
  成都: "CN-CTU",
  重庆: "CN-CKG",
  西安: "CN-XIY",
  天津: "CN-TSN",
  苏州: "CN-SZV",
  合肥: "CN-HFE",
  长沙: "CN-CSX",
  厦门: "CN-XMN",
  福州: "CN-FOC",
  济南: "CN-TNA",
  青岛: "CN-TAO",
  郑州: "CN-CGO",
  哈尔滨: "CN-HRB",
  长春: "CN-CGQ",
  沈阳: "CN-SHE",
  大连: "CN-DLC",
  太原: "CN-TYN",
  石家庄: "CN-SJW",
  昆明: "CN-KMG",
  贵阳: "CN-KWE",
  南宁: "CN-NNG",
  南昌: "CN-KHN",
  海口: "CN-HAK",
  兰州: "CN-LHW",
  银川: "CN-INC",
  西宁: "CN-XNN",
  乌鲁木齐: "CN-URC",
  呼和浩特: "CN-HET",
  拉萨: "CN-LXA",
  珠海: "CN-ZUH",
  宁波: "CN-NGB",
  无锡: "CN-WUX",
  徐州: "CN-XUZ",
  香港: "CN-HKG",
  澳门: "CN-MFM",
};

const PROVINCE_CAPITAL_CODE = {
  北京市: "CN-BJ",
  上海市: "CN-SH",
  天津市: "CN-TSN",
  重庆市: "CN-CKG",
  广东省: "CN-GZ",
  浙江省: "CN-HGH",
  江苏省: "CN-NKG",
  湖北省: "CN-WUH",
  四川省: "CN-CTU",
  陕西省: "CN-XIY",
  安徽省: "CN-HFE",
  湖南省: "CN-CSX",
  福建省: "CN-FOC",
  山东省: "CN-TNA",
  河南省: "CN-CGO",
  黑龙江省: "CN-HRB",
  吉林省: "CN-CGQ",
  辽宁省: "CN-SHE",
  山西省: "CN-TYN",
  河北省: "CN-SJW",
  云南省: "CN-KMG",
  贵州省: "CN-KWE",
  广西壮族自治区: "CN-NNG",
  江西省: "CN-KHN",
  海南省: "CN-HAK",
  甘肃省: "CN-LHW",
  宁夏回族自治区: "CN-INC",
  青海省: "CN-XNN",
  新疆维吾尔自治区: "CN-URC",
  内蒙古自治区: "CN-HET",
  西藏自治区: "CN-LXA",
};

function mapCityToCode(location, province) {
  const cleanLoc = String(location || "").replace(/市$|区$|县$/, "");
  if (CITY_NAME_TO_CODE[cleanLoc]) return CITY_NAME_TO_CODE[cleanLoc];
  for (const [k, code] of Object.entries(CITY_NAME_TO_CODE)) {
    if (cleanLoc.includes(k)) return code;
  }
  return PROVINCE_CAPITAL_CODE[province] || "CN-BJ";
}

// 保留老版 23 所重点高校 ID 与权威域名映射，同时补全 985 / 211 / 双一流常用域名与简称
const KNOWN_UNI_META = {
  北京大学: { id: "cn-bj-pku", short: "北京大学", abbr: "PKU", domains: ["pku.edu.cn"] },
  清华大学: { id: "cn-bj-tsinghua", short: "清华大学", abbr: "THU", domains: ["tsinghua.edu.cn", "mails.tsinghua.edu.cn"] },
  浙江大学: { id: "cn-zj-zju", short: "浙江大学", abbr: "ZJU", domains: ["zju.edu.cn"] },
  上海交通大学: { id: "cn-sh-sjtu", short: "上海交通大学", abbr: "SJTU", domains: ["sjtu.edu.cn"] },
  复旦大学: { id: "cn-sh-fudan", short: "复旦大学", abbr: "FDU", domains: ["fudan.edu.cn", "m.fudan.edu.cn"] },
  南京大学: { id: "cn-js-nju", short: "南京大学", abbr: "NJU", domains: ["nju.edu.cn", "smail.nju.edu.cn"] },
  中国科学技术大学: { id: "cn-ah-ustc", short: "中国科大", abbr: "USTC", domains: ["ustc.edu.cn", "mail.ustc.edu.cn"] },
  哈尔滨工业大学: { id: "cn-hl-hit", short: "哈工大", abbr: "HIT", domains: ["hit.edu.cn", "stu.hit.edu.cn"] },
  西安交通大学: { id: "cn-sn-xjtu", short: "西安交大", abbr: "XJTU", domains: ["xjtu.edu.cn", "stu.xjtu.edu.cn"] },
  武汉大学: { id: "cn-hb-whu", short: "武汉大学", abbr: "WHU", domains: ["whu.edu.cn"] },
  华中科技大学: { id: "cn-hb-hust", short: "华中科大", abbr: "HUST", domains: ["hust.edu.cn"] },
  中山大学: { id: "cn-gd-sysu", short: "中山大学", abbr: "SYSU", domains: ["sysu.edu.cn", "mail2.sysu.edu.cn"] },
  北京航空航天大学: { id: "cn-bj-buaa", short: "北航", abbr: "BUAA", domains: ["buaa.edu.cn"] },
  中国人民大学: { id: "cn-bj-ruc", short: "人民大学", abbr: "RUC", domains: ["ruc.edu.cn"] },
  北京理工大学: { id: "cn-bj-bit", short: "北理工", abbr: "BIT", domains: ["bit.edu.cn"] },
  北京师范大学: { id: "cn-bj-bnu", short: "北师大", abbr: "BNU", domains: ["bnu.edu.cn", "mail.bnu.edu.cn"] },
  南开大学: { id: "cn-tj-nankai", short: "南开大学", abbr: "NKU", domains: ["nankai.edu.cn", "mail.nankai.edu.cn"] },
  天津大学: { id: "cn-tj-tju", short: "天津大学", abbr: "TJU", domains: ["tju.edu.cn"] },
  同济大学: { id: "cn-sh-tongji", short: "同济大学", abbr: "TJU-SH", domains: ["tongji.edu.cn"] },
  华东师范大学: { id: "cn-sh-ecnu", short: "华东师大", abbr: "ECNU", domains: ["ecnu.edu.cn", "stu.ecnu.edu.cn"] },
  东南大学: { id: "cn-js-seu", short: "东南大学", abbr: "SEU", domains: ["seu.edu.cn"] },
  厦门大学: { id: "cn-fj-xmu", short: "厦门大学", abbr: "XMU", domains: ["xmu.edu.cn", "stu.xmu.edu.cn"] },
  山东大学: { id: "cn-sd-sdu", short: "山东大学", abbr: "SDU", domains: ["sdu.edu.cn", "mail.sdu.edu.cn"] },
  中南大学: { id: "cn-hn-csu", short: "中南大学", abbr: "CSU", domains: ["csu.edu.cn"] },
  湖南大学: { id: "cn-hn-hnu", short: "湖南大学", abbr: "HNU", domains: ["hnu.edu.cn"] },
  国防科技大学: { id: "cn-hn-nudt", short: "国防科大", abbr: "NUDT", domains: ["nudt.edu.cn"] },
  华南理工大学: { id: "cn-gd-scut", short: "华南理工", abbr: "SCUT", domains: ["scut.edu.cn", "mail.scut.edu.cn"] },
  四川大学: { id: "cn-sc-scu", short: "四川大学", abbr: "SCU", domains: ["scu.edu.cn", "stu.scu.edu.cn"] },
  电子科技大学: { id: "cn-sc-uestc", short: "电子科大", abbr: "UESTC", domains: ["uestc.edu.cn", "std.uestc.edu.cn"] },
  重庆大学: { id: "cn-cq-cqu", short: "重庆大学", abbr: "CQU", domains: ["cqu.edu.cn", "stu.cqu.edu.cn"] },
  西北工业大学: { id: "cn-sn-nwpu", short: "西工大", abbr: "NWPU", domains: ["nwpu.edu.cn", "mail.nwpu.edu.cn"] },
  吉林大学: { id: "cn-jl-jlu", short: "吉林大学", abbr: "JLU", domains: ["jlu.edu.cn", "mails.jlu.edu.cn"] },
  大连理工大学: { id: "cn-ln-dlut", short: "大连理工", abbr: "DLUT", domains: ["dlut.edu.cn", "mail.dlut.edu.cn"] },
  东北大学: { id: "cn-ln-neu", short: "东北大学", abbr: "NEU", domains: ["neu.edu.cn", "stu.neu.edu.cn"] },
  兰州大学: { id: "cn-gs-lzu", short: "兰州大学", abbr: "LZU", domains: ["lzu.edu.cn"] },
  中国海洋大学: { id: "cn-sd-ouc", short: "中国海大", abbr: "OUC", domains: ["ouc.edu.cn"] },
  中国农业大学: { id: "cn-bj-cau", short: "中国农大", abbr: "CAU", domains: ["cau.edu.cn"] },
  中央民族大学: { id: "cn-bj-muc", short: "中央民大", abbr: "MUC", domains: ["muc.edu.cn"] },
  西北农林科技大学: { id: "cn-sn-nwsuaf", short: "西北农林", abbr: "NWAFU", domains: ["nwafu.edu.cn", "nwsuaf.edu.cn"] },
  中国科学院大学: { id: "cn-bj-ucas", short: "国科大", abbr: "UCAS", domains: ["ucas.ac.cn", "ucas.edu.cn"] },
  北京邮电大学: { id: "cn-bj-bupt", short: "北邮", abbr: "BUPT", domains: ["bupt.edu.cn"] },
  西安电子科技大学: { id: "cn-sn-xidian", short: "西电", abbr: "XDU", domains: ["xidian.edu.cn", "stu.xidian.edu.cn"] },
  南方科技大学: { id: "cn-gd-sustech", short: "南科大", abbr: "SUSTech", domains: ["sustech.edu.cn", "mail.sustech.edu.cn"] },
  上海科技大学: { id: "cn-sh-shanghaitech", short: "上科大", abbr: "ShanghaiTech", domains: ["shanghaitech.edu.cn"] },
  西湖大学: { id: "cn-zj-westlake", short: "西湖大学", abbr: "Westlake", domains: ["westlake.edu.cn"] },
  "香港中文大学（深圳）": { id: "cn-gd-cuhksz", short: "港中大(深圳)", abbr: "CUHKSZ", domains: ["cuhk.edu.cn", "link.cuhk.edu.cn"] },
  深圳大学: { id: "cn-gd-szu", short: "深圳大学", abbr: "SZU", domains: ["szu.edu.cn", "email.szu.edu.cn"] },
  苏州大学: { id: "cn-js-suda", short: "苏州大学", abbr: "SUDA", domains: ["suda.edu.cn", "stu.suda.edu.cn"] },
  南京航空航天大学: { id: "cn-js-nuaa", short: "南航", abbr: "NUAA", domains: ["nuaa.edu.cn"] },
  南京理工大学: { id: "cn-js-njust", short: "南理工", abbr: "NJUST", domains: ["njust.edu.cn"] },
  哈尔滨工程大学: { id: "cn-hl-hrbeu", short: "哈工程", abbr: "HEU", domains: ["hrbeu.edu.cn"] },
  华东理工大学: { id: "cn-sh-ecust", short: "华理", abbr: "ECUST", domains: ["ecust.edu.cn"] },
  北京交通大学: { id: "cn-bj-bjtu", short: "北交大", abbr: "BJTU", domains: ["bjtu.edu.cn"] },
  北京科技大学: { id: "cn-bj-ustb", short: "北科大", abbr: "USTB", domains: ["ustb.edu.cn", "xs.ustb.edu.cn"] },
  武汉理工大学: { id: "cn-hb-whut", short: "武汉理工", abbr: "WHUT", domains: ["whut.edu.cn"] },
  合肥工业大学: { id: "cn-ah-hfut", short: "合工大", abbr: "HFUT", domains: ["hfut.edu.cn"] },
  西南交通大学: { id: "cn-sc-swjtu", short: "西南交大", abbr: "SWJTU", domains: ["swjtu.edu.cn"] },
  江西师范大学: { id: "cn-jx-jxnu", short: "江西师大", abbr: "JXNU", domains: ["jxnu.edu.cn"] },
  南昌大学: { id: "cn-jx-ncu", short: "南昌大学", abbr: "NCU", domains: ["ncu.edu.cn"] },
  杭州电子科技大学: { id: "cn-zj-hdu", short: "杭电", abbr: "HDU", domains: ["hdu.edu.cn"] },
  重庆邮电大学: { id: "cn-cq-cqupt", short: "重邮", abbr: "CQUPT", domains: ["cqupt.edu.cn"] },
  南京邮电大学: { id: "cn-js-njupt", short: "南邮", abbr: "NJUPT", domains: ["njupt.edu.cn"] },
  广东工业大学: { id: "cn-gd-gdut", short: "广工", abbr: "GDUT", domains: ["gdut.edu.cn"] },
  // 扩充全国高校官方 .edu.cn 邮箱域名（零遗漏自动识别）
  北京工业大学: { id: "cn-bj-bjut", short: "北工大", abbr: "BJUT", domains: ["bjut.edu.cn", "emails.bjut.edu.cn"] },
  北京化工大学: { id: "cn-bj-buct", short: "北化工", abbr: "BUCT", domains: ["buct.edu.cn", "mail.buct.edu.cn"] },
  北京林业大学: { id: "cn-bj-bjfu", short: "北林", abbr: "BJFU", domains: ["bjfu.edu.cn"] },
  对外经济贸易大学: { id: "cn-bj-uibe", short: "对外经贸", abbr: "UIBE", domains: ["uibe.edu.cn"] },
  中央财经大学: { id: "cn-bj-cufe", short: "中财大", abbr: "CUFE", domains: ["cufe.edu.cn", "email.cufe.edu.cn"] },
  中国政法大学: { id: "cn-bj-cupl", short: "中国政法", abbr: "CUPL", domains: ["cupl.edu.cn"] },
  华北电力大学: { id: "cn-bj-ncepu", short: "华北电力", abbr: "NCEPU", domains: ["ncepu.edu.cn"] },
  "中国石油大学（北京）": { id: "cn-bj-cup", short: "中石油(北京)", abbr: "CUP", domains: ["cup.edu.cn", "student.cup.edu.cn"] },
  "中国地质大学（北京）": { id: "cn-bj-cugb", short: "中地大(北京)", abbr: "CUGB", domains: ["cugb.edu.cn", "email.cugb.edu.cn"] },
  "中国矿业大学（北京）": { id: "cn-bj-cumtb", short: "中矿大(北京)", abbr: "CUMTB", domains: ["cumtb.edu.cn", "student.cumtb.edu.cn"] },
  中国传媒大学: { id: "cn-bj-cuc", short: "中传", abbr: "CUC", domains: ["cuc.edu.cn"] },
  首都师范大学: { id: "cn-bj-cnu", short: "首师大", abbr: "CNU", domains: ["cnu.edu.cn"] },
  北京信息科技大学: { id: "cn-bj-bistu", short: "北信息", abbr: "BISTU", domains: ["bistu.edu.cn"] },
  上海大学: { id: "cn-sh-shu", short: "上海大学", abbr: "SHU", domains: ["shu.edu.cn"] },
  东华大学: { id: "cn-sh-dhu", short: "东华大学", abbr: "DHU", domains: ["dhu.edu.cn", "mail.dhu.edu.cn"] },
  上海财经大学: { id: "cn-sh-sufe", short: "上财", abbr: "SUFE", domains: ["sufe.edu.cn", "stu.sufe.edu.cn"] },
  上海外国语大学: { id: "cn-sh-shisu", short: "上外", abbr: "SISU", domains: ["shisu.edu.cn"] },
  上海理工大学: { id: "cn-sh-usst", short: "上理工", abbr: "USST", domains: ["usst.edu.cn"] },
  上海海事大学: { id: "cn-sh-shmtu", short: "上海海事", abbr: "SMU", domains: ["shmtu.edu.cn"] },
  上海纽约大学: { id: "cn-sh-nyush", short: "上海纽大", abbr: "NYUSH", domains: ["nyu.edu"] },
  河北工业大学: { id: "cn-tj-hebut", short: "河北工大", abbr: "HEBUT", domains: ["hebut.edu.cn"] },
  天津工业大学: { id: "cn-tj-tiangong", short: "天工大", abbr: "TGU", domains: ["tiangong.edu.cn"] },
  天津理工大学: { id: "cn-tj-tjut", short: "天理工", abbr: "TJUT", domains: ["tjut.edu.cn"] },
  江南大学: { id: "cn-js-jiangnan", short: "江南大学", abbr: "JNU-WX", domains: ["jiangnan.edu.cn", "stu.jiangnan.edu.cn"] },
  河海大学: { id: "cn-js-hhu", short: "河海大学", abbr: "HHU", domains: ["hhu.edu.cn"] },
  南京师范大学: { id: "cn-js-njnu", short: "南师大", abbr: "NNU", domains: ["njnu.edu.cn", "nnu.edu.cn"] },
  南京农业大学: { id: "cn-js-njau", short: "南农", abbr: "NJAU", domains: ["njau.edu.cn", "stu.njau.edu.cn"] },
  中国矿业大学: { id: "cn-js-cumt", short: "中国矿大", abbr: "CUMT", domains: ["cumt.edu.cn"] },
  南京信息工程大学: { id: "cn-js-nuist", short: "南信大", abbr: "NUIST", domains: ["nuist.edu.cn"] },
  南京工业大学: { id: "cn-js-njtech", short: "南工大", abbr: "NJTECH", domains: ["njtech.edu.cn"] },
  江苏大学: { id: "cn-js-ujs", short: "江苏大学", abbr: "UJS", domains: ["ujs.edu.cn", "stmail.ujs.edu.cn"] },
  扬州大学: { id: "cn-js-yzu", short: "扬州大学", abbr: "YZU", domains: ["yzu.edu.cn"] },
  西交利物浦大学: { id: "cn-js-xjtlu", short: "西浦", abbr: "XJTLU", domains: ["xjtlu.edu.cn", "student.xjtlu.edu.cn"] },
  昆山杜克大学: { id: "cn-js-dku", short: "昆山杜克", abbr: "DKU", domains: ["dukekunshan.edu.cn", "duke.edu"] },
  浙江工业大学: { id: "cn-zj-zjut", short: "浙工大", abbr: "ZJUT", domains: ["zjut.edu.cn"] },
  宁波大学: { id: "cn-zj-nbu", short: "宁波大学", abbr: "NBU", domains: ["nbu.edu.cn"] },
  宁波诺丁汉大学: { id: "cn-zj-unnc", short: "宁诺", abbr: "UNNC", domains: ["nottingham.edu.cn"] },
  浙江理工大学: { id: "cn-zj-zstu", short: "浙理工", abbr: "ZSTU", domains: ["zstu.edu.cn"] },
  浙江工商大学: { id: "cn-zj-zjgsu", short: "浙工商", abbr: "ZJSU", domains: ["zjgsu.edu.cn"] },
  杭州师范大学: { id: "cn-zj-hznu", short: "杭师大", abbr: "HZNU", domains: ["hznu.edu.cn"] },
  中国计量大学: { id: "cn-zj-cjlu", short: "中计量", abbr: "CJLU", domains: ["cjlu.edu.cn"] },
  安徽大学: { id: "cn-ah-ahu", short: "安徽大学", abbr: "AHU", domains: ["ahu.edu.cn", "stu.ahu.edu.cn"] },
  福州大学: { id: "cn-fj-fzu", short: "福州大学", abbr: "FZU", domains: ["fzu.edu.cn"] },
  福建师范大学: { id: "cn-fj-fjnu", short: "福建师大", abbr: "FJNU", domains: ["fjnu.edu.cn"] },
  华侨大学: { id: "cn-fj-hqu", short: "华侨大学", abbr: "HQU", domains: ["hqu.edu.cn", "stu.hqu.edu.cn"] },
  集美大学: { id: "cn-fj-jmu", short: "集美大学", abbr: "JMU", domains: ["jmu.edu.cn"] },
  暨南大学: { id: "cn-gd-jnu", short: "暨南大学", abbr: "JNU", domains: ["jnu.edu.cn", "stu2022.jnu.edu.cn"] },
  华南师范大学: { id: "cn-gd-scnu", short: "华南师大", abbr: "SCNU", domains: ["scnu.edu.cn", "m.scnu.edu.cn"] },
  华南农业大学: { id: "cn-gd-scau", short: "华农", abbr: "SCAU", domains: ["scau.edu.cn", "stu.scau.edu.cn"] },
  广州大学: { id: "cn-gd-gzhu", short: "广州大学", abbr: "GZHU", domains: ["gzhu.edu.cn", "e.gzhu.edu.cn"] },
  汕头大学: { id: "cn-gd-stu", short: "汕头大学", abbr: "STU", domains: ["stu.edu.cn"] },
  广东外语外贸大学: { id: "cn-gd-gdufs", short: "广外", abbr: "GDUFS", domains: ["gdufs.edu.cn"] },
  深圳技术大学: { id: "cn-gd-sztu", short: "深技大", abbr: "SZTU", domains: ["sztu.edu.cn", "stumail.sztu.edu.cn"] },
  "北京师范大学-香港浸会大学联合国际学院": { id: "cn-gd-uic", short: "北师港浸大", abbr: "UIC", domains: ["uic.edu.cn", "mail.uic.edu.cn"] },
  "香港科技大学（广州）": { id: "cn-gd-hkustgz", short: "港科大(广州)", abbr: "HKUST-GZ", domains: ["hkust-gz.edu.cn", "connect.hkust-gz.edu.cn"] },
  "中国地质大学（武汉）": { id: "cn-hb-cug", short: "中地大(武汉)", abbr: "CUG", domains: ["cug.edu.cn"] },
  华中师范大学: { id: "cn-hb-ccnu", short: "华中师大", abbr: "CCNU", domains: ["ccnu.edu.cn", "mails.ccnu.edu.cn"] },
  华中农业大学: { id: "cn-hb-hzau", short: "华中农大", abbr: "HZAU", domains: ["hzau.edu.cn", "webmail.hzau.edu.cn"] },
  中南财经政法大学: { id: "cn-hb-zuel", short: "中南财大", abbr: "ZUEL", domains: ["zuel.edu.cn", "stu.zuel.edu.cn"] },
  湖北大学: { id: "cn-hb-hubu", short: "湖北大学", abbr: "HUBU", domains: ["hubu.edu.cn"] },
  武汉科技大学: { id: "cn-hb-wust", short: "武汉科大", abbr: "WUST", domains: ["wust.edu.cn"] },
  湖南师范大学: { id: "cn-hn-hunnu", short: "湖南师大", abbr: "HNNU", domains: ["hunnu.edu.cn"] },
  湘潭大学: { id: "cn-hn-xtu", short: "湘潭大学", abbr: "XTU", domains: ["xtu.edu.cn", "smail.xtu.edu.cn"] },
  长沙理工大学: { id: "cn-hn-csust", short: "长沙理工", abbr: "CSUST", domains: ["csust.edu.cn", "stu.csust.edu.cn"] },
  郑州大学: { id: "cn-ha-zzu", short: "郑州大学", abbr: "ZZU", domains: ["zzu.edu.cn", "gs.zzu.edu.cn"] },
  河南大学: { id: "cn-ha-henu", short: "河南大学", abbr: "HENU", domains: ["henu.edu.cn"] },
  "中国石油大学（华东）": { id: "cn-sd-upc", short: "中石油(华东)", abbr: "UPC", domains: ["upc.edu.cn", "s.upc.edu.cn"] },
  青岛大学: { id: "cn-sd-qdu", short: "青岛大学", abbr: "QDU", domains: ["qdu.edu.cn"] },
  山东师范大学: { id: "cn-sd-sdnu", short: "山东师大", abbr: "SDNU", domains: ["sdnu.edu.cn"] },
  山东科技大学: { id: "cn-sd-sdust", short: "山东科大", abbr: "SDUST", domains: ["sdust.edu.cn"] },
  济南大学: { id: "cn-sd-ujn", short: "济南大学", abbr: "UJN", domains: ["ujn.edu.cn"] },
  齐鲁工业大学: { id: "cn-sd-qlu", short: "齐鲁工大", abbr: "QLU", domains: ["qlu.edu.cn"] },
  西南大学: { id: "cn-cq-swu", short: "西南大学", abbr: "SWU", domains: ["swu.edu.cn", "email.swu.edu.cn"] },
  西南财经大学: { id: "cn-sc-swufe", short: "西南财大", abbr: "SWUFE", domains: ["swufe.edu.cn", "smail.swufe.edu.cn"] },
  四川农业大学: { id: "cn-sc-sicau", short: "川农", abbr: "SICAU", domains: ["sicau.edu.cn", "stu.sicau.edu.cn"] },
  成都理工大学: { id: "cn-sc-cdut", short: "成都理工", abbr: "CDUT", domains: ["cdut.edu.cn", "stu.cdut.edu.cn"] },
  西北大学: { id: "cn-sn-nwu", short: "西北大学", abbr: "NWU", domains: ["nwu.edu.cn", "stumail.nwu.edu.cn"] },
  陕西师范大学: { id: "cn-sn-snnu", short: "陕师大", abbr: "SNNU", domains: ["snnu.edu.cn"] },
  长安大学: { id: "cn-sn-chd", short: "长安大学", abbr: "CHD", domains: ["chd.edu.cn"] },
  西安理工大学: { id: "cn-sn-xaut", short: "西安理工", abbr: "XAUT", domains: ["xaut.edu.cn"] },
  西安建筑科技大学: { id: "cn-sn-xauat", short: "西安建大", abbr: "XAUAT", domains: ["xauat.edu.cn"] },
  东北师范大学: { id: "cn-jl-nenu", short: "东北师大", abbr: "NENU", domains: ["nenu.edu.cn"] },
  大连海事大学: { id: "cn-ln-dlmu", short: "大连海事", abbr: "DMU", domains: ["dlmu.edu.cn"] },
  辽宁大学: { id: "cn-ln-lnu", short: "辽宁大学", abbr: "LNU", domains: ["lnu.edu.cn"] },
  东北林业大学: { id: "cn-hl-nefu", short: "东北林大", abbr: "NEFU", domains: ["nefu.edu.cn"] },
  东北农业大学: { id: "cn-hl-neau", short: "东北农大", abbr: "NEAU", domains: ["neau.edu.cn"] },
  黑龙江大学: { id: "cn-hl-hlju", short: "黑大", abbr: "HLJU", domains: ["hlju.edu.cn"] },
  太原理工大学: { id: "cn-sx-tyut", short: "太原理工", abbr: "TYUT", domains: ["tyut.edu.cn"] },
  山西大学: { id: "cn-sx-sxu", short: "山西大学", abbr: "SXU", domains: ["sxu.edu.cn"] },
  云南大学: { id: "cn-yn-ynu", short: "云南大学", abbr: "YNU", domains: ["ynu.edu.cn", "mail.ynu.edu.cn"] },
  昆明理工大学: { id: "cn-yn-kmust", short: "昆工", abbr: "KUST", domains: ["kmust.edu.cn", "stu.kmust.edu.cn"] },
  贵州大学: { id: "cn-gz-gzu", short: "贵州大学", abbr: "GZU", domains: ["gzu.edu.cn"] },
  广西大学: { id: "cn-gx-gxu", short: "广西大学", abbr: "GXU", domains: ["gxu.edu.cn", "st.gxu.edu.cn"] },
  桂林电子科技大学: { id: "cn-gx-guet", short: "桂电", abbr: "GUET", domains: ["guet.edu.cn", "mails.guet.edu.cn"] },
  海南大学: { id: "cn-hi-hainanu", short: "海南大学", abbr: "HNU-HI", domains: ["hainanu.edu.cn"] },
  内蒙古大学: { id: "cn-nm-imu", short: "内大", abbr: "IMU", domains: ["imu.edu.cn", "mail.imu.edu.cn"] },
  新疆大学: { id: "cn-xj-xju", short: "新疆大学", abbr: "XJU", domains: ["xju.edu.cn", "stu.xju.edu.cn"] },
  宁夏大学: { id: "cn-nx-nxu", short: "宁夏大学", abbr: "NXU", domains: ["nxu.edu.cn"] },
  青海大学: { id: "cn-qh-qhu", short: "青海大学", abbr: "QHU", domains: ["qhu.edu.cn"] },
  西藏大学: { id: "cn-xz-utibet", short: "西藏大学", abbr: "UTIBET", domains: ["utibet.edu.cn"] },
  燕山大学: { id: "cn-he-ysu", short: "燕山大学", abbr: "YSU", domains: ["ysu.edu.cn", "stumail.ysu.edu.cn"] },
  河北大学: { id: "cn-he-hbu", short: "河北大学", abbr: "HBU", domains: ["hbu.edu.cn", "stumail.hbu.edu.cn"] },
  江西财经大学: { id: "cn-jx-jxufe", short: "江西财大", abbr: "JXUFE", domains: ["jxufe.edu.cn"] },
  华东交通大学: { id: "cn-jx-ecjtu", short: "华东交大", abbr: "ECJTU", domains: ["ecjtu.edu.cn"] },
};

// 港澳高水平研究型大学与国家级科研实验室（补充教育部内地普通高校名录）
const EXTRA_RESEARCH_INSTITUTIONS = [
  { id: "hk-hku", name: "香港大学", shortName: "香港大学", abbr: "HKU", province: "香港特别行政区", city: "香港", cityCode: "CN-HKG", authority: "香港高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["hku.hk", "connect.hku.hk", "cs.hku.hk"] },
  { id: "hk-cuhk", name: "香港中文大学", shortName: "香港中文大学", abbr: "CUHK", province: "香港特别行政区", city: "香港", cityCode: "CN-HKG", authority: "香港高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["cuhk.edu.hk", "link.cuhk.edu.hk", "cse.cuhk.edu.hk"] },
  { id: "hk-ust", name: "香港科技大学", shortName: "香港科技大学", abbr: "HKUST", province: "香港特别行政区", city: "香港", cityCode: "CN-HKG", authority: "香港高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["ust.hk", "connect.ust.hk", "cse.ust.hk"] },
  { id: "hk-polyu", name: "香港理工大学", shortName: "香港理工大学", abbr: "PolyU", province: "香港特别行政区", city: "香港", cityCode: "CN-HKG", authority: "香港高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["polyu.edu.hk", "connect.polyu.hk"] },
  { id: "hk-cityu", name: "香港城市大学", shortName: "香港城市大学", abbr: "CityU", province: "香港特别行政区", city: "香港", cityCode: "CN-HKG", authority: "香港高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["cityu.edu.hk", "my.cityu.edu.hk"] },
  { id: "hk-hkbu", name: "香港浸会大学", shortName: "香港浸会大学", abbr: "HKBU", province: "香港特别行政区", city: "香港", cityCode: "CN-HKG", authority: "香港高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["hkbu.edu.hk", "life.hkbu.edu.hk"] },
  { id: "hk-ln", name: "岭南大学（香港）", shortName: "香港岭南大学", abbr: "LU", province: "香港特别行政区", city: "香港", cityCode: "CN-HKG", authority: "香港高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["ln.edu.hk"] },
  { id: "hk-eduhk", name: "香港教育大学", shortName: "香港教育大学", abbr: "EdUHK", province: "香港特别行政区", city: "香港", cityCode: "CN-HKG", authority: "香港高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["eduhk.hk", "s.eduhk.hk"] },
  { id: "mo-um", name: "澳门大学", shortName: "澳门大学", abbr: "UM", province: "澳门特别行政区", city: "澳门", cityCode: "CN-MFM", authority: "澳门高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["um.edu.mo", "connect.um.edu.mo"] },
  { id: "mo-must", name: "澳门科技大学", shortName: "澳门科技大学", abbr: "MUST", province: "澳门特别行政区", city: "澳门", cityCode: "CN-MFM", authority: "澳门高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["must.edu.mo", "student.must.edu.mo"] },
  { id: "mo-mpu", name: "澳门理工大学", shortName: "澳门理工大学", abbr: "MPU", province: "澳门特别行政区", city: "澳门", cityCode: "CN-MFM", authority: "澳门高校", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["mpu.edu.mo"] },
  { id: "cn-cas-ict", name: "中国科学院计算技术研究所", shortName: "中科院计算所", abbr: "ICT-CAS", province: "北京市", city: "北京市", cityCode: "CN-BJ", authority: "中国科学院", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["ict.ac.cn"] },
  { id: "cn-cas-ia", name: "中国科学院自动化研究所", shortName: "中科院自动化所", abbr: "CASIA", province: "北京市", city: "北京市", cityCode: "CN-BJ", authority: "中国科学院", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["ia.ac.cn"] },
  { id: "cn-cas-iscas", name: "中国科学院软件研究所", shortName: "中科院软件所", abbr: "ISCAS", province: "北京市", city: "北京市", cityCode: "CN-BJ", authority: "中国科学院", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["iscas.ac.cn"] },
  { id: "cn-sh-pjlab", name: "上海人工智能实验室", shortName: "上海 AI Lab", abbr: "PJLab", province: "上海市", city: "上海市", cityCode: "CN-SH", authority: "科研机构", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["pjlab.org.cn"] },
  { id: "cn-gd-pcl", name: "鹏城实验室", shortName: "鹏城实验室", abbr: "PCL", province: "广东省", city: "深圳市", cityCode: "CN-SZ", authority: "科研机构", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["pcl.ac.cn"] },
  { id: "cn-bj-baai", name: "北京智源人工智能研究院", shortName: "智源研究院", abbr: "BAAI", province: "北京市", city: "北京市", cityCode: "CN-BJ", authority: "科研机构", is985: false, is211: false, isDoubleFirstClass: false, primaryTier: "grad_school", policyProfile: "ministerial", eduDomains: ["baai.ac.cn"] },
];

const C9_NAMES = new Set([
  "北京大学", "清华大学", "浙江大学", "上海交通大学", "复旦大学",
  "南京大学", "中国科学技术大学", "哈尔滨工业大学", "西安交通大学",
]);

function buildUniversities() {
  const jsonlPath = path.join(OSS_DIR, "cn-universities", "data", "universities.jsonl");
  const raw = fs.readFileSync(jsonlPath, "utf8").trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
  const uniSha = getGitSha(path.join(OSS_DIR, "cn-universities"));

  // Include ALL 1,434 MOE-accredited degree-granting undergraduate universities (public + private + joint)
  const selected = raw.filter((u) => u.level === "本科" || u.is985 || u.is211 || u.isDoubleFirstClass);

  // Neutral alphabetical/code order (equal presentation with zero ranking badges)
  selected.sort((a, b) => a.id - b.id);

  const records = selected.map((u) => {
    const known = KNOWN_UNI_META[u.name];
    const id = known?.id ?? `cn-u-${u.code || u.id}`;
    const cityCode = mapCityToCode(u.location, u.province);
    const primaryTier = u.is985
      ? "985"
      : u.is211
        ? "211"
        : u.isDoubleFirstClass
          ? "double_first_class"
          : "grad_school";
    const policyProfile = C9_NAMES.has(u.name)
      ? "c9"
      : u.is985 || u.authority === "教育部" || u.authority === "工业和信息化部" || u.authority === "中国科学院"
        ? "ministerial"
        : "provincial";
    return {
      id,
      name: u.name,
      shortName: known?.short ?? u.name,
      abbr: known?.abbr ?? "",
      province: u.province,
      city: u.location || u.province,
      cityCode,
      authority: u.authority || "省属高校",
      is985: Boolean(u.is985),
      is211: Boolean(u.is211),
      isDoubleFirstClass: Boolean(u.isDoubleFirstClass),
      primaryTier,
      policyProfile,
      eduDomains: known?.domains ?? [],
    };
  });

  // Merge Hong Kong, Macau & Frontier Research Institutions (avoid duplicates by id/name)
  const seenIds = new Set(records.map((r) => r.id));
  const seenNames = new Set(records.map((r) => r.name));
  for (const extra of EXTRA_RESEARCH_INSTITUTIONS) {
    if (seenIds.has(extra.id) || seenNames.has(extra.name)) continue;
    seenIds.add(extra.id);
    seenNames.add(extra.name);
    records.push(extra);
  }

  // Also count Hipo open university domain registry if cloned
  let hipoDomainCount = 0;
  const hipoPath = path.join(OSS_DIR, "university-domains-list", "world_universities_and_domains.json");
  const hipoDomains = [];
  if (fs.existsSync(hipoPath)) {
    const hipoRaw = JSON.parse(fs.readFileSync(hipoPath, "utf8"));
    const domainSet = new Set();
    for (const item of hipoRaw) {
      if (!["CN", "HK", "MO"].includes(item.alpha_two_code)) continue;
      for (const d of item.domains || []) {
        const cleaned = String(d || "").trim().toLowerCase().replace(/^www\./, "");
        if (cleaned && /\.(edu\.cn|edu\.hk|edu\.mo|ac\.cn|hku\.hk|ust\.hk|eduhk\.hk|ln\.edu\.hk)$/i.test(cleaned)) {
          domainSet.add(cleaned);
        }
      }
    }
    for (const d of Array.from(domainSet).sort()) hipoDomains.push(d);
    hipoDomainCount = hipoDomains.length;
  }

  const mappedDomainCount = new Set([
    ...records.flatMap((r) => r.eduDomains),
    ...hipoDomains,
  ]).size;

  const stats = {
    total: records.length,
    count985: records.filter((r) => r.is985).length,
    count211: records.filter((r) => r.is211).length,
    countDFC: records.filter((r) => r.isDoubleFirstClass).length,
    countOtherGrad: records.filter((r) => r.primaryTier === "grad_school").length,
    verifiedDomainsCount: mappedDomainCount,
    hipoDomainsCount: hipoDomainCount,
    upstreamSha: uniSha,
    syncedAt: new Date().toISOString().slice(0, 10),
  };

  const outPath = path.join(PLAYBOOKS_SRC, "universities.generated.ts");
  const content = `/* AUTO-GENERATED by scripts/sync-datasets.mjs — Sources: roy-tian/cn-universities (${uniSha}) + Hipo/university-domains-list + HK/MO/CAS */
import type { UniversityCatalogRecord } from "./types";

export const UNIVERSITY_CATALOG_STATS = ${JSON.stringify(stats)} as const;

export const EXTRA_VERIFIED_EDU_DOMAINS: readonly string[] = ${JSON.stringify(hipoDomains)};

export const UNIVERSITY_CATALOG: UniversityCatalogRecord[] = ${JSON.stringify(records)};
`;
  fs.writeFileSync(outPath, content, "utf8");
  console.log("[sync-datasets] Universities generated:", stats);
}

// =====================================================================
// 2. 全量 CCF 会议目录解析器（ccfddl/ccf-deadlines 全部 391 个 YAML）
// =====================================================================
const SUB_LABELS = {
  AI: "人工智能",
  DS: "体系结构/并行与存储",
  NW: "计算机网络",
  SC: "网络与信息安全",
  SE: "软件工程/系统软件",
  DB: "数据库/数据挖掘",
  CT: "计算机科学理论",
  CG: "图形学与多媒体",
  HI: "人机交互与普适计算",
  MX: "交叉/综合/新兴",
};

const CITY_GEO_MAP = [
  // Online / Virtual / TBD
  { re: /^(online|virtual|virtual event|tbd|tba|to be announced)$/i, country: "XX", cityZh: "线上 / 待官宣", lat: 31.2304, lng: 121.4737 },

  // Canada
  { re: /montreal|montréal/i, country: "CA", cityZh: "蒙特利尔", lat: 45.5017, lng: -73.5673 },
  { re: /vancouver|sooke/i, country: "CA", cityZh: "温哥华", lat: 49.2827, lng: -123.1207 },
  { re: /toronto/i, country: "CA", cityZh: "多伦多", lat: 43.6532, lng: -79.3832 },
  { re: /ottawa/i, country: "CA", cityZh: "渥太华", lat: 45.4215, lng: -75.6972 },
  { re: /calgary|banff/i, country: "CA", cityZh: "卡尔加里/班夫", lat: 51.0447, lng: -114.0719 },
  { re: /waterloo|kitchener/i, country: "CA", cityZh: "滑铁卢", lat: 43.4643, lng: -80.5204 },
  { re: /kingston.*canada/i, country: "CA", cityZh: "金斯顿", lat: 44.2312, lng: -76.486 },
  { re: /winnipeg/i, country: "CA", cityZh: "温尼伯", lat: 49.8951, lng: -97.1384 },
  { re: /st\.?\s*john's/i, country: "CA", cityZh: "圣约翰斯", lat: 47.5615, lng: -52.7126 },

  // USA
  { re: /denver/i, country: "US", cityZh: "丹佛", lat: 39.7392, lng: -104.9903 },
  { re: /boulder|fort collins/i, country: "US", cityZh: "博尔德（科罗拉多）", lat: 40.015, lng: -105.2705 },
  { re: /san diego/i, country: "US", cityZh: "圣地亚哥", lat: 32.7157, lng: -117.1611 },
  { re: /san francisco|bay area|san jose|santa clara|palo alto|stanford|menlo park|oakland/i, country: "US", cityZh: "旧金山湾区", lat: 37.7749, lng: -122.4194 },
  { re: /santa cruz|monterey|seaside,?\s*california/i, country: "US", cityZh: "蒙特雷湾（加州）", lat: 36.6002, lng: -121.8947 },
  { re: /santa barbara/i, country: "US", cityZh: "圣巴巴拉", lat: 34.4208, lng: -119.6982 },
  { re: /los angeles|anaheim|long beach|huntington beach|irvine|riverside,?\s*ca/i, country: "US", cityZh: "洛杉矶/橙县", lat: 33.6846, lng: -117.8265 },
  { re: /new york|brooklyn|canandaigua/i, country: "US", cityZh: "纽约", lat: 40.7128, lng: -74.006 },
  { re: /new brunswick/i, country: "US", cityZh: "新布朗斯维克（近纽约）", lat: 40.4862, lng: -74.4518 },
  { re: /seattle|bellevue|renton/i, country: "US", cityZh: "西雅图", lat: 47.6062, lng: -122.3321 },
  { re: /boston|cambridge,?\s*ma/i, country: "US", cityZh: "波士顿", lat: 42.3601, lng: -71.0589 },
  { re: /providence/i, country: "US", cityZh: "普罗维登斯", lat: 41.824, lng: -71.4128 },
  { re: /chicago/i, country: "US", cityZh: "芝加哥", lat: 41.8781, lng: -87.6298 },
  { re: /washington,?\s*d\.?c|arlington,?\s*virginia|alexandria,?\s*virginia|college park,?\s*maryland/i, country: "US", cityZh: "华盛顿特区", lat: 38.9072, lng: -77.0369 },
  { re: /richmond,?\s*virginia/i, country: "US", cityZh: "里士满（弗吉尼亚）", lat: 37.5407, lng: -77.436 },
  { re: /philadelphia/i, country: "US", cityZh: "费城", lat: 39.9526, lng: -75.1652 },
  { re: /nashville/i, country: "US", cityZh: "纳什维尔", lat: 36.1627, lng: -86.7816 },
  { re: /austin/i, country: "US", cityZh: "奥斯汀", lat: 30.2672, lng: -97.7431 },
  { re: /san antonio/i, country: "US", cityZh: "圣安东尼奥", lat: 29.4241, lng: -98.4936 },
  { re: /dallas|houston|richardson,?\s*texas/i, country: "US", cityZh: "达拉斯", lat: 32.7767, lng: -96.797 },
  { re: /atlanta|st simons island/i, country: "US", cityZh: "亚特兰大/佐治亚", lat: 33.749, lng: -84.388 },
  { re: /miami|orlando|tampa|boca raton|west palm beach/i, country: "US", cityZh: "迈阿密/佛州", lat: 25.7617, lng: -80.1918 },
  { re: /las vegas/i, country: "US", cityZh: "拉斯维加斯", lat: 36.1699, lng: -115.1398 },
  { re: /honolulu|hawaii|waikoloa/i, country: "US", cityZh: "檀香山", lat: 21.3069, lng: -157.8583 },
  { re: /new orleans/i, country: "US", cityZh: "新奥尔良", lat: 29.9511, lng: -90.0715 },
  { re: /portland/i, country: "US", cityZh: "波特兰", lat: 45.5152, lng: -122.6784 },
  { re: /pittsburgh/i, country: "US", cityZh: "匹兹堡", lat: 40.4406, lng: -79.9959 },
  { re: /baltimore/i, country: "US", cityZh: "巴尔的摩", lat: 39.2904, lng: -76.6122 },
  { re: /phoenix|tucson|scottsdale|tempe/i, country: "US", cityZh: "凤凰城/坦佩", lat: 33.4484, lng: -112.074 },
  { re: /salt lake|provo|snowbird/i, country: "US", cityZh: "盐湖城/犹他", lat: 40.7608, lng: -111.891 },
  { re: /minneapolis/i, country: "US", cityZh: "明尼阿波利斯", lat: 44.9778, lng: -93.265 },
  { re: /detroit|ann arbor/i, country: "US", cityZh: "底特律/安娜堡", lat: 42.3314, lng: -83.0458 },
  { re: /cleveland/i, country: "US", cityZh: "克利夫兰", lat: 41.4993, lng: -81.6944 },
  { re: /indianapolis/i, country: "US", cityZh: "印第安纳波利斯", lat: 39.7684, lng: -86.1581 },
  { re: /charlotte|raleigh/i, country: "US", cityZh: "夏洛特/罗利", lat: 35.7796, lng: -78.6382 },
  { re: /columbia,?\s*sc|hilton head/i, country: "US", cityZh: "南卡罗来纳", lat: 32.2163, lng: -80.7526 },
  { re: /albuquerque/i, country: "US", cityZh: "阿尔伯克基", lat: 35.0844, lng: -106.6504 },
  { re: /boise/i, country: "US", cityZh: "博伊西（爱达荷）", lat: 43.615, lng: -116.2023 },

  // Europe — Austria / Germany / France / UK / Italy / Spain / Netherlands / Switzerland / Nordics / Eastern
  { re: /vienna/i, country: "AT", cityZh: "维也纳", lat: 48.2082, lng: 16.3738 },
  { re: /berlin/i, country: "DE", cityZh: "柏林", lat: 52.52, lng: 13.405 },
  { re: /munich|münchen|burghausen/i, country: "DE", cityZh: "慕尼黑", lat: 48.1351, lng: 11.582 },
  { re: /frankfurt|darmstadt|heidelberg/i, country: "DE", cityZh: "法兰克福", lat: 50.1109, lng: 8.6821 },
  { re: /hamburg/i, country: "DE", cityZh: "汉堡", lat: 53.5511, lng: 9.9937 },
  { re: /stuttgart|karlsruhe/i, country: "DE", cityZh: "斯图加特/卡尔斯鲁厄", lat: 48.7758, lng: 9.1829 },
  { re: /dresden/i, country: "DE", cityZh: "德累斯顿", lat: 51.0504, lng: 13.7373 },
  { re: /bonn|aachen/i, country: "DE", cityZh: "波恩/亚琛", lat: 50.7374, lng: 7.0982 },
  { re: /hannover|aerzen|bremen/i, country: "DE", cityZh: "汉诺威/不来梅", lat: 52.3759, lng: 9.732 },
  { re: /saarbrücken|saarbrucken/i, country: "DE", cityZh: "萨尔布吕肯", lat: 49.2402, lng: 6.9969 },

  { re: /paris/i, country: "FR", cityZh: "巴黎", lat: 48.8566, lng: 2.3522 },
  { re: /lyon/i, country: "FR", cityZh: "里昂", lat: 45.764, lng: 4.8357 },
  { re: /toulouse/i, country: "FR", cityZh: "图卢兹", lat: 43.6047, lng: 1.4442 },
  { re: /nice|marseille/i, country: "FR", cityZh: "尼斯/马赛", lat: 43.7102, lng: 7.262 },
  { re: /bordeaux|biarritz/i, country: "FR", cityZh: "波尔多", lat: 44.8378, lng: -0.5792 },
  { re: /lille/i, country: "FR", cityZh: "里尔", lat: 50.6292, lng: 3.0573 },
  { re: /rennes|saint[-\s]malo/i, country: "FR", cityZh: "雷恩/圣马洛", lat: 48.1173, lng: -1.6778 },

  { re: /london|egham|royal holloway/i, country: "GB", cityZh: "伦敦", lat: 51.5074, lng: -0.1278 },
  { re: /edinburgh|glasgow/i, country: "GB", cityZh: "爱丁堡/格拉斯哥", lat: 55.9533, lng: -3.1883 },
  { re: /oxford/i, country: "GB", cityZh: "牛津", lat: 51.752, lng: -1.2577 },
  { re: /cambridge,?\s*uk/i, country: "GB", cityZh: "剑桥（英国）", lat: 52.2053, lng: 0.1218 },
  { re: /manchester|liverpool|lancaster/i, country: "GB", cityZh: "曼彻斯特/利物浦", lat: 53.4808, lng: -2.2426 },
  { re: /belfast/i, country: "GB", cityZh: "贝尔法斯特", lat: 54.5973, lng: -5.9301 },
  { re: /brighton|southampton|exeter|bristol|swansea/i, country: "GB", cityZh: "布莱顿/南安普顿", lat: 50.8225, lng: -0.1372 },
  { re: /durham.*(uk|england|united kingdom)|sheffield|nottingham|birmingham/i, country: "GB", cityZh: "谢菲尔德/杜伦", lat: 53.3811, lng: -1.4701 },

  { re: /rome/i, country: "IT", cityZh: "罗马", lat: 41.9028, lng: 12.4964 },
  { re: /milan/i, country: "IT", cityZh: "米兰", lat: 45.4642, lng: 9.19 },
  { re: /florence|pisa|lucca/i, country: "IT", cityZh: "佛罗伦萨", lat: 43.7696, lng: 11.2558 },
  { re: /venice|padua|verona|trento/i, country: "IT", cityZh: "威尼斯/帕多瓦", lat: 45.4408, lng: 12.3155 },
  { re: /bologna|urbino/i, country: "IT", cityZh: "博洛尼亚", lat: 44.4949, lng: 11.3426 },
  { re: /turin|torino/i, country: "IT", cityZh: "都灵", lat: 45.0703, lng: 7.6869 },
  { re: /naples|napoli|pompeii|benevento|bari|catania|palermo|rende|l'aquila/i, country: "IT", cityZh: "那不勒斯/意南", lat: 40.8518, lng: 14.2681 },

  { re: /barcelona|tarragona/i, country: "ES", cityZh: "巴塞罗那", lat: 41.3874, lng: 2.1686 },
  { re: /madrid|valencia|seville|m[aá]laga|bilbao|san sebastian/i, country: "ES", cityZh: "马德里/西班牙", lat: 40.4168, lng: -3.7038 },
  { re: /amsterdam|rotterdam|utrecht|delft|leiden|hague/i, country: "NL", cityZh: "阿姆斯特丹", lat: 52.3676, lng: 4.9041 },
  { re: /eindhoven|maastricht|nijmegen/i, country: "NL", cityZh: "马斯特里赫特/埃因霍温", lat: 50.8514, lng: 5.691 },
  { re: /zurich|zürich|geneva|lausanne|basel|bern|lugano/i, country: "CH", cityZh: "苏黎世/瑞士", lat: 47.3769, lng: 8.5417 },
  { re: /brussels|antwerp|ghent|leuven/i, country: "BE", cityZh: "布鲁塞尔", lat: 50.8503, lng: 4.3517 },
  { re: /lisbon|porto/i, country: "PT", cityZh: "里斯本", lat: 38.7223, lng: -9.1393 },
  { re: /dublin/i, country: "IE", cityZh: "都柏林", lat: 53.3498, lng: -6.2603 },
  { re: /stockholm|gothenburg|malmo/i, country: "SE", cityZh: "斯德哥尔摩", lat: 59.3293, lng: 18.0686 },
  { re: /copenhagen|aarhus/i, country: "DK", cityZh: "哥本哈根", lat: 55.6761, lng: 12.5683 },
  { re: /helsinki|tampere/i, country: "FI", cityZh: "赫尔辛基", lat: 60.1699, lng: 24.9384 },
  { re: /prague/i, country: "CZ", cityZh: "布拉格", lat: 50.0755, lng: 14.4378 },
  { re: /warsaw/i, country: "PL", cityZh: "华沙", lat: 52.2297, lng: 21.0122 },
  { re: /krakow|krak[oó]w/i, country: "PL", cityZh: "克拉科夫", lat: 50.0647, lng: 19.945 },
  { re: /athens|thessaloniki/i, country: "GR", cityZh: "雅典", lat: 37.9838, lng: 23.7275 },
  { re: /budapest/i, country: "HU", cityZh: "布达佩斯", lat: 47.4979, lng: 19.0402 },
  { re: /dubrovnik|zagreb/i, country: "HR", cityZh: "杜布罗夫尼克", lat: 42.6507, lng: 18.0944 },
  { re: /trondheim|oslo/i, country: "NO", cityZh: "奥斯陆/特隆赫姆", lat: 59.9139, lng: 10.7522 },
  { re: /reykjavik/i, country: "IS", cityZh: "雷克雅未克", lat: 64.1466, lng: -21.9426 },
  { re: /tallinn/i, country: "EE", cityZh: "塔林", lat: 59.437, lng: 24.7536 },
  { re: /bucharest|romania/i, country: "RO", cityZh: "布加勒斯特", lat: 44.4268, lng: 26.1025 },
  { re: /vilnius|kaunas|lithuania/i, country: "LT", cityZh: "维尔纽斯/考纳斯", lat: 54.6872, lng: 25.2797 },
  { re: /luxembourg/i, country: "LU", cityZh: "卢森堡市", lat: 49.6116, lng: 6.1319 },
  { re: /ljubljana|maribor|slovenia/i, country: "SI", cityZh: "卢布尔雅那/马里博尔", lat: 46.0569, lng: 14.5058 },
  { re: /bratislava|slovakia/i, country: "SK", cityZh: "布拉迪斯拉发", lat: 48.1486, lng: 17.1077 },
  { re: /valletta|malta/i, country: "MT", cityZh: "瓦莱塔（马耳他）", lat: 35.8989, lng: 14.5146 },
  { re: /limassol|paphos|cyprus/i, country: "CY", cityZh: "利马索尔（塞浦路斯）", lat: 34.7071, lng: 33.0226 },
  { re: /istanbul|antalya|türkiye|turkey/i, country: "TR", cityZh: "伊斯坦布尔", lat: 41.0082, lng: 28.9784 },

  // Asia-Pacific & Middle East
  { re: /singapore/i, country: "SG", cityZh: "新加坡", lat: 1.2935, lng: 103.8572 },
  { re: /tokyo|yokohama|chiba/i, country: "JP", cityZh: "东京", lat: 35.6762, lng: 139.6503 },
  { re: /kyoto/i, country: "JP", cityZh: "京都", lat: 35.0609, lng: 135.7834 },
  { re: /osaka|kobe|nara/i, country: "JP", cityZh: "大阪/神户", lat: 34.6937, lng: 135.5023 },
  { re: /sapporo/i, country: "JP", cityZh: "札幌", lat: 43.0618, lng: 141.3545 },
  { re: /nagoya/i, country: "JP", cityZh: "名古屋", lat: 35.1815, lng: 136.9066 },
  { re: /sendai/i, country: "JP", cityZh: "仙台", lat: 38.2682, lng: 140.8694 },
  { re: /okinawa|naha|miyakojima/i, country: "JP", cityZh: "冲绳", lat: 26.2124, lng: 127.6809 },
  { re: /fukui/i, country: "JP", cityZh: "福井", lat: 36.0641, lng: 136.2195 },
  { re: /fukuoka/i, country: "JP", cityZh: "福冈", lat: 33.5902, lng: 130.4017 },
  { re: /seoul|incheon|suwon/i, country: "KR", cityZh: "首尔", lat: 37.5665, lng: 126.978 },
  { re: /jeju/i, country: "KR", cityZh: "济州岛", lat: 33.4996, lng: 126.5312 },
  { re: /busan/i, country: "KR", cityZh: "釜山", lat: 35.1796, lng: 129.0756 },
  { re: /daegu/i, country: "KR", cityZh: "大邱", lat: 35.8714, lng: 128.6014 },
  { re: /daejeon/i, country: "KR", cityZh: "大田", lat: 36.3504, lng: 127.3845 },
  { re: /sydney/i, country: "AU", cityZh: "悉尼", lat: -33.8688, lng: 151.2093 },
  { re: /melbourne/i, country: "AU", cityZh: "墨尔本", lat: -37.8136, lng: 144.9631 },
  { re: /brisbane/i, country: "AU", cityZh: "布里斯班", lat: -27.4698, lng: 153.0251 },
  { re: /gold coast/i, country: "AU", cityZh: "黄金海岸", lat: -28.0167, lng: 153.4 },
  { re: /perth/i, country: "AU", cityZh: "珀斯", lat: -31.9505, lng: 115.8605 },
  { re: /adelaide/i, country: "AU", cityZh: "阿德莱德", lat: -34.9285, lng: 138.6007 },
  { re: /canberra/i, country: "AU", cityZh: "堪培拉", lat: -35.2809, lng: 149.13 },
  { re: /cairns/i, country: "AU", cityZh: "凯恩斯", lat: -16.9186, lng: 145.7781 },
  { re: /auckland/i, country: "NZ", cityZh: "奥克兰", lat: -36.8509, lng: 174.7645 },
  { re: /wellington|hamilton.*new zealand/i, country: "NZ", cityZh: "惠灵顿", lat: -41.2865, lng: 174.7762 },
  { re: /dubai|abu dhabi/i, country: "AE", cityZh: "迪拜/阿布扎比", lat: 25.2048, lng: 55.2708 },
  { re: /bangkok|phuket|chiang mai/i, country: "TH", cityZh: "曼谷", lat: 13.7563, lng: 100.5018 },
  { re: /kuala lumpur|penang/i, country: "MY", cityZh: "吉隆坡", lat: 3.139, lng: 101.6869 },
  { re: /bali|bandung|jakarta|indonesia/i, country: "ID", cityZh: "巴厘岛/印尼", lat: -8.3405, lng: 115.092 },
  { re: /hanoi|danang|ho chi minh|vietnam/i, country: "VN", cityZh: "河内/胡志明市", lat: 21.0285, lng: 105.8542 },
  { re: /siem reap|cambodia/i, country: "KH", cityZh: "暹粒（柬埔寨）", lat: 13.3633, lng: 103.8564 },
  { re: /bangalore|bengaluru|new delhi|goa|india/i, country: "IN", cityZh: "班加罗尔/新德里", lat: 12.9716, lng: 77.5946 },
  { re: /sharm el-sheikh|cairo|egypt/i, country: "EG", cityZh: "开罗/沙姆沙伊赫", lat: 27.9158, lng: 34.3299 },

  // Latin America & Africa
  { re: /rio de janeiro|riocentro/i, country: "BR", cityZh: "里约热内卢", lat: -22.9781, lng: -43.4119 },
  { re: /s[aã]o paulo|belo horizonte|foz do igua[cç]u|brazil/i, country: "BR", cityZh: "圣保罗", lat: -23.5505, lng: -46.6333 },
  { re: /mexico city|canc[uú]n|huatulco|mexico/i, country: "MX", cityZh: "墨西哥城/坎昆", lat: 19.4326, lng: -99.1332 },
  { re: /montevideo|uruguay/i, country: "UY", cityZh: "蒙得维的亚（乌拉圭）", lat: -34.9011, lng: -56.1645 },
  { re: /buenos aires|argentina/i, country: "AR", cityZh: "布宜诺斯艾利斯", lat: -34.6037, lng: -58.3816 },
  { re: /valpara[ií]so|santiago.*chile|chile/i, country: "CL", cityZh: "圣地亚哥/瓦尔帕莱索", lat: -33.0472, lng: -71.6127 },
  { re: /panama city|panama/i, country: "PA", cityZh: "巴拿马城", lat: 8.9824, lng: -79.5199 },
  { re: /barbados/i, country: "BB", cityZh: "布里奇顿（巴巴多斯）", lat: 13.1939, lng: -59.5432 },
  { re: /san jos[eé],?\s*costa rica|st\.?\s*kitts/i, country: "CR", cityZh: "圣何塞（哥斯达黎加）", lat: 9.9281, lng: -84.0907 },
  { re: /rabat|marrake[sc]h|tangier|morocco/i, country: "MA", cityZh: "马拉喀什/拉巴特", lat: 31.6295, lng: -7.9811 },
  { re: /cape town|johannesburg|south africa/i, country: "ZA", cityZh: "开普敦", lat: -33.9249, lng: 18.4241 },

  // China HK / Macau / Taiwan & Mainland 25+ Conference Cities
  { re: /hong kong/i, country: "HK", cityZh: "中国香港", lat: 22.283, lng: 114.173 },
  { re: /macau|macao/i, country: "MO", cityZh: "中国澳门", lat: 22.1987, lng: 113.5439 },
  { re: /kaohsiung/i, country: "TW", cityZh: "中国高雄", lat: 22.6273, lng: 120.3014 },
  { re: /tainan/i, country: "TW", cityZh: "中国台南", lat: 22.9999, lng: 120.2269 },
  { re: /hsinchu/i, country: "TW", cityZh: "中国新竹", lat: 24.8138, lng: 120.9675 },
  { re: /taipei|taiwan/i, country: "TW", cityZh: "中国台北", lat: 25.033, lng: 121.5654 },
  { re: /beijing/i, country: "CN", cityZh: "北京", lat: 39.9042, lng: 116.4074 },
  { re: /shanghai/i, country: "CN", cityZh: "上海", lat: 31.2304, lng: 121.4737 },
  { re: /shenzhen/i, country: "CN", cityZh: "深圳", lat: 22.5431, lng: 114.0579 },
  { re: /guangzhou|foshan/i, country: "CN", cityZh: "广州/佛山", lat: 23.1291, lng: 113.2644 },
  { re: /hengqin|zhuhai/i, country: "CN", cityZh: "珠海横琴", lat: 22.15, lng: 113.55 },
  { re: /hangzhou/i, country: "CN", cityZh: "杭州", lat: 30.2741, lng: 120.1551 },
  { re: /ningbo/i, country: "CN", cityZh: "宁波", lat: 29.8683, lng: 121.544 },
  { re: /nanjing|zhenjiang/i, country: "CN", cityZh: "南京", lat: 32.0603, lng: 118.7969 },
  { re: /suzhou/i, country: "CN", cityZh: "苏州", lat: 31.2989, lng: 120.5853 },
  { re: /wuhan/i, country: "CN", cityZh: "武汉", lat: 30.5928, lng: 114.3055 },
  { re: /chengdu/i, country: "CN", cityZh: "成都", lat: 30.5728, lng: 104.0668 },
  { re: /xi'?an/i, country: "CN", cityZh: "西安", lat: 34.3416, lng: 108.9398 },
  { re: /xiamen/i, country: "CN", cityZh: "厦门", lat: 24.4798, lng: 118.0894 },
  { re: /fuzhou/i, country: "CN", cityZh: "福州", lat: 26.0745, lng: 119.2965 },
  { re: /shenyang/i, country: "CN", cityZh: "沈阳", lat: 41.8057, lng: 123.4315 },
  { re: /harbin/i, country: "CN", cityZh: "哈尔滨", lat: 45.8038, lng: 126.5349 },
  { re: /hefei/i, country: "CN", cityZh: "合肥", lat: 31.8206, lng: 117.2272 },
  { re: /jinan/i, country: "CN", cityZh: "济南", lat: 36.6512, lng: 117.1201 },
  { re: /qingdao/i, country: "CN", cityZh: "青岛", lat: 36.0671, lng: 120.3826 },
  { re: /dalian/i, country: "CN", cityZh: "大连", lat: 38.914, lng: 121.6147 },
  { re: /tianjin/i, country: "CN", cityZh: "天津", lat: 39.3434, lng: 117.3616 },
  { re: /chongqing/i, country: "CN", cityZh: "重庆", lat: 29.4316, lng: 106.9123 },
  { re: /changsha/i, country: "CN", cityZh: "长沙", lat: 28.2282, lng: 112.9388 },
  { re: /guiyang/i, country: "CN", cityZh: "贵阳", lat: 26.647, lng: 106.6302 },
  { re: /kunming/i, country: "CN", cityZh: "昆明", lat: 24.8801, lng: 102.8329 },
  { re: /zhengzhou|luoyang/i, country: "CN", cityZh: "郑州/洛阳", lat: 34.7466, lng: 113.6253 },
  { re: /urumqi/i, country: "CN", cityZh: "乌鲁木齐", lat: 43.8256, lng: 87.6168 },
  { re: /sanya|haikou/i, country: "CN", cityZh: "三亚/海口", lat: 18.2528, lng: 109.5119 },
  { re: /\bchina\b/i, country: "CN", cityZh: "中国主办城", lat: 31.2304, lng: 121.4737 },
];

const COUNTRY_FALLBACK = [
  { re: /\b(usa|u\.s\.a\.|united states|california|texas|florida|new york|massachusetts|washington|oregon|illinois|colorado|virginia|pennsylvania|georgia|arizona|nevada|utah|ohio|michigan|north carolina|south carolina|minnesota|louisiana|tennessee|hawaii|maryland|idaho|new mexico|indiana|new jersey|rhode island)\b/i, country: "US", cityZh: "美国", lat: 39.7392, lng: -104.9903 },
  { re: /\b(canada|quebec|ontario|british columbia|alberta)\b/i, country: "CA", cityZh: "加拿大", lat: 45.5017, lng: -73.5673 },
  { re: /\b(germany|deutschland)\b/i, country: "DE", cityZh: "德国", lat: 52.52, lng: 13.405 },
  { re: /\b(france)\b/i, country: "FR", cityZh: "法国", lat: 48.8566, lng: 2.3522 },
  { re: /\b(united kingdom|uk|england|scotland|wales)\b/i, country: "GB", cityZh: "英国", lat: 51.5074, lng: -0.1278 },
  { re: /\b(austria)\b/i, country: "AT", cityZh: "奥地利", lat: 48.2082, lng: 16.3738 },
  { re: /\b(italy)\b/i, country: "IT", cityZh: "意大利", lat: 45.4642, lng: 9.19 },
  { re: /\b(spain)\b/i, country: "ES", cityZh: "西班牙", lat: 41.3874, lng: 2.1686 },
  { re: /\b(netherlands)\b/i, country: "NL", cityZh: "荷兰", lat: 52.3676, lng: 4.9041 },
  { re: /\b(switzerland)\b/i, country: "CH", cityZh: "瑞士", lat: 47.3769, lng: 8.5417 },
  { re: /\b(japan)\b/i, country: "JP", cityZh: "日本", lat: 35.6762, lng: 139.6503 },
  { re: /\b(korea|south korea)\b/i, country: "KR", cityZh: "韩国", lat: 37.5665, lng: 126.978 },
  { re: /\b(australia)\b/i, country: "AU", cityZh: "澳大利亚", lat: -33.8688, lng: 151.2093 },
  { re: /\b(new zealand)\b/i, country: "NZ", cityZh: "新西兰", lat: -36.8509, lng: 174.7645 },
  { re: /\b(belgium)\b/i, country: "BE", cityZh: "比利时", lat: 50.8503, lng: 4.3517 },
  { re: /\b(portugal)\b/i, country: "PT", cityZh: "葡萄牙", lat: 38.7223, lng: -9.1393 },
  { re: /\b(ireland)\b/i, country: "IE", cityZh: "爱尔兰", lat: 53.3498, lng: -6.2603 },
  { re: /\b(sweden)\b/i, country: "SE", cityZh: "瑞典", lat: 59.3293, lng: 18.0686 },
  { re: /\b(denmark)\b/i, country: "DK", cityZh: "丹麦", lat: 55.6761, lng: 12.5683 },
  { re: /\b(finland)\b/i, country: "FI", cityZh: "芬兰", lat: 60.1699, lng: 24.9384 },
  { re: /\b(norway)\b/i, country: "NO", cityZh: "挪威", lat: 59.9139, lng: 10.7522 },
  { re: /\b(iceland)\b/i, country: "IS", cityZh: "冰岛", lat: 64.1466, lng: -21.9426 },
  { re: /\b(estonia)\b/i, country: "EE", cityZh: "爱沙尼亚", lat: 59.437, lng: 24.7536 },
  { re: /\b(czech|czechia)\b/i, country: "CZ", cityZh: "捷克", lat: 50.0755, lng: 14.4378 },
  { re: /\b(poland)\b/i, country: "PL", cityZh: "波兰", lat: 52.2297, lng: 21.0122 },
  { re: /\b(hungary)\b/i, country: "HU", cityZh: "匈牙利", lat: 47.4979, lng: 19.0402 },
  { re: /\b(croatia)\b/i, country: "HR", cityZh: "克罗地亚", lat: 45.815, lng: 15.9819 },
  { re: /\b(greece)\b/i, country: "GR", cityZh: "希腊", lat: 37.9838, lng: 23.7275 },
  { re: /\b(cyprus)\b/i, country: "CY", cityZh: "塞浦路斯", lat: 34.7071, lng: 33.0226 },
  { re: /\b(turkey|türkiye)\b/i, country: "TR", cityZh: "土耳其", lat: 41.0082, lng: 28.9784 },
  { re: /\b(uae|united arab emirates)\b/i, country: "AE", cityZh: "阿联酋", lat: 25.2048, lng: 55.2708 },
  { re: /\b(thailand)\b/i, country: "TH", cityZh: "泰国", lat: 13.7563, lng: 100.5018 },
  { re: /\b(malaysia)\b/i, country: "MY", cityZh: "马来西亚", lat: 3.139, lng: 101.6869 },
  { re: /\b(indonesia)\b/i, country: "ID", cityZh: "印尼", lat: -6.2088, lng: 106.8456 },
  { re: /\b(vietnam)\b/i, country: "VN", cityZh: "越南", lat: 21.0285, lng: 105.8542 },
  { re: /\b(india)\b/i, country: "IN", cityZh: "印度", lat: 28.6139, lng: 77.209 },
  { re: /\b(brazil)\b/i, country: "BR", cityZh: "巴西", lat: -22.9068, lng: -43.1729 },
  { re: /\b(mexico)\b/i, country: "MX", cityZh: "墨西哥", lat: 19.4326, lng: -99.1332 },
  { re: /\b(morocco)\b/i, country: "MA", cityZh: "摩洛哥", lat: 33.9716, lng: -6.8498 },
  { re: /\b(south africa)\b/i, country: "ZA", cityZh: "南非", lat: -33.9249, lng: 18.4241 },
  { re: /\b(argentina|uruguay)\b/i, country: "AR", cityZh: "阿根廷", lat: -34.6037, lng: -58.3816 },
  { re: /\b(cambodia)\b/i, country: "KH", cityZh: "柬埔寨", lat: 13.3633, lng: 103.8564 },
  { re: /\b(costa rica|panama)\b/i, country: "CR", cityZh: "哥斯达黎加", lat: 9.9281, lng: -84.0907 },
];

function inferPlaceGeo(placeRaw) {
  const s = String(placeRaw || "").trim();
  if (!s) return { countryCode: "XX", cityZh: "线上 / 待官宣", lat: 31.2304, lng: 121.4737 };
  for (const m of CITY_GEO_MAP) {
    if (m.re.test(s)) return { countryCode: m.country, cityZh: m.cityZh, lat: m.lat, lng: m.lng };
  }
  for (const m of COUNTRY_FALLBACK) {
    if (m.re.test(s)) return { countryCode: m.country, cityZh: m.cityZh, lat: m.lat, lng: m.lng };
  }
  return { countryCode: "XX", cityZh: s, lat: 31.2304, lng: 121.4737 };
}

const MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

function pad2(n) {
  return String(n).padStart(2, "0");
}

function clampDay(year, month, day) {
  const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Math.max(1, Math.min(maxDay, Number(day) || 1));
}

function parseDateRange(dateStr, year) {
  const s = String(dateStr || "").trim();
  const yr = Number(year) || 2026;
  // Pattern 1: "February 16-23, 2027" or "July 18 - 24, 2026"
  let m = s.match(/([A-Za-z]+)\s+(\d{1,2})\s*[-–]\s*(\d{1,2})/);
  if (m && MONTHS[m[1].toLowerCase()]) {
    const mo = MONTHS[m[1].toLowerCase()];
    const d1 = clampDay(yr, mo, m[2]);
    const d2 = clampDay(yr, mo, m[3]);
    return { startDate: `${yr}-${pad2(mo)}-${pad2(d1)}`, endDate: `${yr}-${pad2(mo)}-${pad2(Math.max(d1, d2))}` };
  }
  // Pattern 2: "April 28 - May 2, 2026"
  m = s.match(/([A-Za-z]+)\s+(\d{1,2})\s*[-–]\s*([A-Za-z]+)\s+(\d{1,2})/);
  if (m && MONTHS[m[1].toLowerCase()] && MONTHS[m[3].toLowerCase()]) {
    const mo1 = MONTHS[m[1].toLowerCase()];
    const mo2 = MONTHS[m[3].toLowerCase()];
    return {
      startDate: `${yr}-${pad2(mo1)}-${pad2(clampDay(yr, mo1, m[2]))}`,
      endDate: `${yr}-${pad2(mo2)}-${pad2(clampDay(yr, mo2, m[4]))}`,
    };
  }
  // Pattern 3: "16-23 February 2027"
  m = s.match(/(\d{1,2})\s*[-–]\s*(\d{1,2})\s+([A-Za-z]+)/);
  if (m && MONTHS[m[3].toLowerCase()]) {
    const mo = MONTHS[m[3].toLowerCase()];
    const d1 = clampDay(yr, mo, m[1]);
    const d2 = clampDay(yr, mo, m[2]);
    return { startDate: `${yr}-${pad2(mo)}-${pad2(d1)}`, endDate: `${yr}-${pad2(mo)}-${pad2(Math.max(d1, d2))}` };
  }
  // Pattern 4: Month only "June 2026"
  m = s.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\b/i);
  if (m && MONTHS[m[1].toLowerCase()]) {
    const mo = MONTHS[m[1].toLowerCase()];
    return { startDate: `${yr}-${pad2(mo)}-10`, endDate: `${yr}-${pad2(mo)}-15` };
  }
  return { startDate: `${yr}-07-15`, endDate: `${yr}-07-20` };
}

function stripQuotes(v) {
  const t = String(v || "").trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return t.slice(1, -1).trim();
  }
  return t;
}

function parseCcfYaml(content) {
  const lines = content.split(/\r?\n/);
  const titleM = content.match(/^-\s*title:\s*(.+)$/m);
  const descM = content.match(/^\s+description:\s*(.+)$/m);
  const subM = content.match(/^\s+sub:\s*([A-Z]+)\s*$/m);
  const ccfM = content.match(/^\s+ccf:\s*([ABCN])\s*$/m);
  const dblpM = content.match(/^\s+dblp:\s*(.+)$/m);

  if (!titleM) return null;
  const title = stripQuotes(titleM[1]);
  const description = descM ? stripQuotes(descM[1]) : title;
  const sub = subM ? subM[1].trim() : "DS";
  const ccfRank = ccfM ? ccfM[1].trim() : "C";
  const rawDblp = dblpM ? stripQuotes(dblpM[1]).trim() : "";
  const validDblp = rawDblp && rawDblp.toLowerCase() !== "null" && rawDblp.toUpperCase() !== "N" && rawDblp.length >= 2;
  const dblpSlug = (validDblp ? rawDblp : title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const dblp = dblpSlug || title.toLowerCase().replace(/[^a-z0-9]/g, "") || "conf";

  // Split confs entries by "    - year:"
  const confsIdx = lines.findIndex((l) => /^\s+confs:\s*$/.test(l));
  if (confsIdx < 0) return null;

  const editions = [];
  let cur = null;
  for (let i = confsIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    const ym = line.match(/^\s+-\s+year:\s*(\d{4})/);
    if (ym) {
      if (cur) editions.push(cur);
      cur = { year: Number(ym[1]), id: "", link: "", date: "", place: "", deadlines: [] };
      continue;
    }
    if (!cur) continue;
    const idM = line.match(/^\s+id:\s*(.+)$/);
    if (idM) cur.id = stripQuotes(idM[1]);
    const linkM = line.match(/^\s+link:\s*(.+)$/);
    if (linkM) cur.link = stripQuotes(linkM[1]);
    const dateM = line.match(/^\s+date:\s*(.+)$/);
    if (dateM) cur.date = stripQuotes(dateM[1]);
    const placeM = line.match(/^\s+place:\s*(.+)$/);
    if (placeM) cur.place = stripQuotes(placeM[1]);
    const dlM = line.match(/^\s+(?:-\s+)?deadline:\s*(.+)$/);
    if (dlM) {
      const rawDl = stripQuotes(dlM[1]);
      if (/^\d{4}-\d{2}-\d{2}/.test(rawDl)) cur.deadlines.push(rawDl.slice(0, 10));
    }
  }
  if (cur) editions.push(cur);

  return { title, description, sub, ccfRank, dblp, editions };
}

function walkYmls(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) out.push(...walkYmls(full));
    else if (entry.endsWith(".yml")) out.push(full);
  }
  return out;
}

const FLAGSHIP_SLUGS = {
  "aaai:2027": "aaai-2027",
  "iclr:2027": "iclr-2027",
  "cvpr:2027": "cvpr-2027",
  "icml:2027": "icml-2027",
  "acl:2027": "acl-2027",
  "iccv:2027": "iccv-2027",
};

function buildCcfCatalog() {
  const confRoot = path.join(OSS_DIR, "ccf-deadlines", "conference");
  const ccfSha = getGitSha(path.join(OSS_DIR, "ccf-deadlines"));
  const files = walkYmls(confRoot);

  const catalog = [];
  const seenIds = new Set();

  for (const file of files) {
    const raw = fs.readFileSync(file, "utf8");
    const parsed = parseCcfYaml(raw);
    if (!parsed) continue;
    if (!["A", "B", "C", "N"].includes(parsed.ccfRank)) continue;

    // Keep editions from 2025..2028; if none in 2025+, keep the latest available edition for archive visibility
    let recent = parsed.editions.filter((e) => e.year >= 2025 && e.year <= 2028);
    if (recent.length === 0 && parsed.editions.length > 0) {
      recent = [parsed.editions[parsed.editions.length - 1]];
    }

    // Keep up to 3 most recent editions per venue (2025/2026/2027/2028 full active + upcoming horizon)
    recent.sort((a, b) => b.year - a.year);
    const chosen = recent.slice(0, 3);

    for (const ed of chosen) {
      const baseSlug =
        parsed.dblp
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") ||
        parsed.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") ||
        "conf";
      const slugKey = `${baseSlug}:${ed.year}`;
      const canonicalId = FLAGSHIP_SLUGS[slugKey] ?? `${baseSlug}-${ed.year}`;
      if (seenIds.has(canonicalId)) continue;
      seenIds.add(canonicalId);

      const { startDate, endDate } = parseDateRange(ed.date, ed.year);
      const geo = inferPlaceGeo(ed.place);
      const latestDeadline = ed.deadlines.length > 0 ? ed.deadlines.sort().slice(-1)[0] : null;
      const isFlagship = Boolean(FLAGSHIP_SLUGS[slugKey]);

      catalog.push({
        id: canonicalId,
        shortName: `${parsed.title}-${String(ed.year).slice(-2)}`,
        venueBase: parsed.title,
        fullName: parsed.description,
        year: ed.year,
        sub: parsed.sub,
        subLabelZh: SUB_LABELS[parsed.sub] || "前沿交叉",
        ccfRank: parsed.ccfRank,
        countryCode: geo.countryCode,
        cityZh: geo.cityZh,
        placeRaw: ed.place || geo.cityZh,
        lat: geo.lat,
        lng: geo.lng,
        dateLabel: ed.date || `${startDate} ~ ${endDate}`,
        startDate,
        endDate,
        deadlineIso: latestDeadline,
        officialUrl: ed.link || "",
        isFlagship,
      });
    }
  }

  // Official verified 2027 flagship venue coordinates & full dates (including workshops/tutorials)
  const flagshipVerified = [
    { id: "aaai-2027", shortName: "AAAI-27", venueBase: "AAAI", fullName: "The 41st Annual AAAI Conference on Artificial Intelligence", year: 2027, sub: "AI", subLabelZh: "人工智能", ccfRank: "A", countryCode: "CA", cityZh: "蒙特利尔", placeRaw: "Palais des congrès de Montréal, Montréal, QC, Canada", lat: 45.5046, lng: -73.5602, dateLabel: "February 16-23, 2027", startDate: "2027-02-16", endDate: "2027-02-23", deadlineIso: "2026-07-28", officialUrl: "https://aaai.org/conference/aaai/aaai-27/", isFlagship: true },
    { id: "iclr-2027", shortName: "ICLR-27", venueBase: "ICLR", fullName: "The 15th International Conference on Learning Representations", year: 2027, sub: "AI", subLabelZh: "人工智能", ccfRank: "A", countryCode: "US", cityZh: "旧金山", placeRaw: "Moscone Center, San Francisco, CA, USA", lat: 37.7842, lng: -122.4016, dateLabel: "April 26-30, 2027", startDate: "2027-04-26", endDate: "2027-04-30", deadlineIso: "2026-09-25", officialUrl: "https://iclr.cc/Conferences/2027", isFlagship: true },
    { id: "cvpr-2027", shortName: "CVPR-27", venueBase: "CVPR", fullName: "IEEE/CVF Conference on Computer Vision and Pattern Recognition 2027", year: 2027, sub: "AI", subLabelZh: "人工智能", ccfRank: "A", countryCode: "US", cityZh: "西雅图", placeRaw: "Seattle Convention Center, Seattle, WA, USA", lat: 47.6115, lng: -122.3316, dateLabel: "June 20-24, 2027", startDate: "2027-06-20", endDate: "2027-06-24", deadlineIso: "2026-11-16", officialUrl: "https://cvpr.thecvf.com/Conferences/2027", isFlagship: true },
    { id: "icml-2027", shortName: "ICML-27", venueBase: "ICML", fullName: "The 44th International Conference on Machine Learning", year: 2027, sub: "AI", subLabelZh: "人工智能", ccfRank: "A", countryCode: "BR", cityZh: "里约热内卢", placeRaw: "Riocentro, Rio de Janeiro, Brazil", lat: -22.9781, lng: -43.4119, dateLabel: "July 31 - August 6, 2027", startDate: "2027-07-31", endDate: "2027-08-06", deadlineIso: "2027-01-22", officialUrl: "https://icml.cc/Conferences/2027", isFlagship: true },
    { id: "acl-2027", shortName: "ACL-27", venueBase: "ACL", fullName: "The 65th Annual Meeting of the Association for Computational Linguistics", year: 2027, sub: "AI", subLabelZh: "人工智能", ccfRank: "A", countryCode: "JP", cityZh: "京都", placeRaw: "Kyoto International Conference Center, Kyoto, Japan", lat: 35.0609, lng: 135.7834, dateLabel: "August 17-22, 2027", startDate: "2027-08-17", endDate: "2027-08-22", deadlineIso: "2027-01-04", officialUrl: "https://2027.aclweb.org/", isFlagship: true },
    { id: "iccv-2027", shortName: "ICCV-27", venueBase: "ICCV", fullName: "IEEE/CVF International Conference on Computer Vision 2027", year: 2027, sub: "AI", subLabelZh: "人工智能", ccfRank: "A", countryCode: "HK", cityZh: "中国香港", placeRaw: "Hong Kong Convention and Exhibition Centre, Hong Kong, China", lat: 22.2833, lng: 114.1731, dateLabel: "October 2-8, 2027", startDate: "2027-10-02", endDate: "2027-10-08", deadlineIso: null, officialUrl: "https://iccv.thecvf.com/Conferences/2027", isFlagship: true },
  ];

  for (const fb of flagshipVerified) {
    const idx = catalog.findIndex((c) => c.id === fb.id);
    if (idx >= 0) {
      catalog[idx] = { ...catalog[idx], ...fb, deadlineIso: catalog[idx].deadlineIso || fb.deadlineIso };
    } else {
      catalog.push(fb);
    }
  }

  // Sort: Flagship first, then CCF A -> B -> C -> Frontier N, then newest year first
  const rankOrd = { A: 0, B: 1, C: 2, N: 3 };
  catalog.sort(
    (a, b) =>
      Number(b.isFlagship) - Number(a.isFlagship) ||
      (rankOrd[a.ccfRank] ?? 4) - (rankOrd[b.ccfRank] ?? 4) ||
      b.year - a.year ||
      a.shortName.localeCompare(b.shortName)
  );

  const stats = {
    totalEditions: catalog.length,
    uniqueVenues: new Set(catalog.map((c) => c.venueBase)).size,
    ccfA: catalog.filter((c) => c.ccfRank === "A").length,
    ccfB: catalog.filter((c) => c.ccfRank === "B").length,
    ccfC: catalog.filter((c) => c.ccfRank === "C").length,
    ccfN: catalog.filter((c) => c.ccfRank === "N").length,
    countries: new Set(catalog.map((c) => c.countryCode)).size,
    upstreamSha: ccfSha,
    syncedAt: new Date().toISOString().slice(0, 10),
  };

  const outPath = path.join(PLAYBOOKS_SRC, "ccf-catalog.generated.ts");
  const content = `/* AUTO-GENERATED by scripts/sync-datasets.mjs — Source: ccfddl/ccf-deadlines (${ccfSha}, MIT) */
import type { CcfCatalogEntry } from "./types";

export const CCF_CATALOG_STATS = ${JSON.stringify(stats)} as const;

export const CCF_CATALOG: CcfCatalogEntry[] = ${JSON.stringify(catalog)};
`;
  fs.writeFileSync(outPath, content, "utf8");
  console.log("[sync-datasets] CCF catalog generated:", stats);
}

buildUniversities();
buildCcfCatalog();
