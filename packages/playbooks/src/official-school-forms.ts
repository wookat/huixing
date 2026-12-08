/**
 * 全国重点高校因公临时出国与参加国际学术会议「真实官方 .edu.cn 原表与线上审批入口」目录。
 * 所有网址、部门名称、表格文件名与直链均于 2026 年通过高校官方 .edu.cn 网站核验收录，绝不虚构任何链接。
 * 对于多校区高校（如哈工大本部/深圳/威海），支持按 campusId 精准优先展示对应校区官方表单。
 */

export interface OfficialSchoolFormFile {
  titleZh: string;
  departmentZh: string;
  fileType: "docx" | "doc" | "xlsx" | "xls" | "pdf" | "zip" | "rar" | "portal";
  /** 经核验的高校官网原页面链接 */
  pageUrl: string;
  /** 经核验的高校 .edu.cn 官方附件直链（支持直接下载原表） */
  directFileUrl?: string;
  noteZh?: string;
}

export interface OfficialSchoolFormDirectory {
  schoolId: string;
  /** 若仅适用于特定异地校区，可绑定 campusId（如 hit-sz / hit-weh） */
  campusId?: string;
  schoolNameZh: string;
  verifiedAt: string;
  workflowModeZh: string;
  onlineSystemLabel?: string;
  onlineSystemUrl?: string;
  internationalOfficeUrl: string;
  graduateOfficeUrl?: string;
  summaryNoteZh: string;
  files: OfficialSchoolFormFile[];
}

export const OFFICIAL_SCHOOL_FORMS_DIRECTORY: OfficialSchoolFormDirectory[] = [
  {
    schoolId: "cn-jx-jxnu",
    schoolNameZh: "江西师范大学",
    verifiedAt: "2026-12",
    workflowModeZh: "纸质原表 + 学院/研究生院/国际合作与交流处审批",
    internationalOfficeUrl: "https://international.jxnu.edu.cn/154/list.htm",
    graduateOfficeUrl: "https://graduate.jxnu.edu.cn/5875/list.htm",
    summaryNoteZh: "已核验江西师范大学国际合作与交流处及研究生院官方下载专区真实 .doc / .docx 原表，研究生出外参加学术会议优先下载研院审批表与国际处学生出国（境）申请表。",
    files: [
      {
        titleZh: "江西师范大学研究生出外参加学习研究活动审批表.doc",
        departmentZh: "研究生院 · 下载专区",
        fileType: "doc",
        pageUrl: "https://graduate.jxnu.edu.cn/2022/0907/c5875a237845/page.htm",
        directFileUrl: "https://graduate.jxnu.edu.cn/_upload/article/files/b6/fa/123d07be4600a9887ba437a886ab/5c166c67-f9ae-4ccd-85c3-a0134218e1ee.doc",
        noteZh: "硕士/博士研究生外出参加学术会议与学习研究核心审批原表",
      },
      {
        titleZh: "江西师范大学研究生外出参加学习研究活动程序与考核/登记表",
        departmentZh: "研究生院 · 下载专区",
        fileType: "doc",
        pageUrl: "https://graduate.jxnu.edu.cn/2022/0907/c5875a237845/page.htm",
        directFileUrl: "https://graduate.jxnu.edu.cn/_upload/article/files/b6/fa/123d07be4600a9887ba437a886ab/a0030ad5-f042-4b1b-95d5-783a60a15a4a.doc",
        noteZh: "研院官方办理流程说明（原页另附考核表与登记表）",
      },
      {
        titleZh: "江西师范大学学生出国（境）学习实习交流申请表.docx",
        departmentZh: "国际合作与交流处",
        fileType: "docx",
        pageUrl: "https://international.jxnu.edu.cn/2024/0329/c167a258913/page.htm",
        directFileUrl: "https://international.jxnu.edu.cn/_upload/article/files/fd/f9/dfdf341c413dbf4e1911aafcb32c/dfd8c4ed-82ac-446a-8f0f-018b55f8aa71.docx",
        noteZh: "本硕博学生赴国（境）外交流/参会国际处备案原表",
      },
      {
        titleZh: "因公出国（境）相关文件格式.docx",
        departmentZh: "国际合作与交流处 · 出国出境",
        fileType: "docx",
        pageUrl: "https://international.jxnu.edu.cn/2024/1021/c154a265537/page.htm",
        directFileUrl: "https://international.jxnu.edu.cn/_upload/article/files/99/e8/c08b88494e0e883c7e7ae1735473/75fba2c6-f9f5-4f97-b1e9-cc99d9684b24.docx",
        noteZh: "因公临时出国（境）请示与申报规范格式模板（2024 更新）",
      },
      {
        titleZh: "江西师范大学办理因公出国（境）手续流程图.docx",
        departmentZh: "国际合作与交流处 · 出国出境",
        fileType: "docx",
        pageUrl: "https://international.jxnu.edu.cn/2018/0702/c154a35560/page.htm",
        directFileUrl: "https://international.jxnu.edu.cn/_upload/article/files/8f/23/2429da6e43709192e3168d0699bf/bef8d9e2-5088-4225-94ed-0add1cf8a48a.docx",
      },
      {
        titleZh: "签证信息表.zip（含江西省因公经费标准页面入口）",
        departmentZh: "国际合作与交流处",
        fileType: "zip",
        pageUrl: "https://international.jxnu.edu.cn/154/list.htm",
        directFileUrl: "https://international.jxnu.edu.cn/_upload/article/files/52/26/11d8b55f46fba16c5ee6d8a95282/f37651d4-fc39-4ba0-8d8a-6f93f5541a00.zip",
      },
      {
        titleZh: "【模板】研究生在读证明（研院官方原页）",
        departmentZh: "研究生院 · 下载专区",
        fileType: "portal",
        pageUrl: "https://graduate.jxnu.edu.cn/2024/1008/c5875a265070/page.htm",
      },
    ],
  },
  {
    schoolId: "cn-bj-tsinghua",
    schoolNameZh: "清华大学",
    verifiedAt: "2026-12",
    workflowModeZh: "Info 门户全流程线上申报生成申请表 + 配套费用审批原表",
    onlineSystemLabel: "清华大学 Info 在线服务系统（国际处）",
    onlineSystemUrl: "https://info.tsinghua.edu.cn/",
    internationalOfficeUrl: "https://www.tsinghua.edu.cn/gjhz/ygcjj/bgxz.htm",
    summaryNoteZh: "核心任务申请表由 Info 门户「学生因公出国（境）任务申请（含在线参会）」在线填报自动生成；下方附经核验的费用审批表与操作指南直链。",
    files: [
      {
        titleZh: "学生因公出国（境）费用审批表.doc",
        departmentZh: "清华大学国际处 / 院系公开配套表",
        fileType: "doc",
        pageUrl: "https://www.tsinghua.edu.cn/gjhz/ygcjj/bgxz.htm",
        directFileUrl: "https://www.env.tsinghua.edu.cn/fujian2-xueshengyingongchuguo_jing_feiyongshenpibiao.doc",
      },
      {
        titleZh: "学生因公出国（境）任务申请使用指南.pdf",
        departmentZh: "清华大学国际处",
        fileType: "pdf",
        pageUrl: "https://www.tsinghua.edu.cn/gjhz/ygcjj/sbzn.htm",
        directFileUrl: "https://www.env.tsinghua.edu.cn/fujian3-xueshengyingongchuguo_jing_renwushenqingshiyongzhinan.pdf",
      },
      {
        titleZh: "信息学院学生出席国际会议专项基金资助审批单.pdf",
        departmentZh: "信息科学技术学院",
        fileType: "pdf",
        pageUrl: "https://www.sist.tsinghua.edu.cn/info/1123/2537.htm",
        directFileUrl: "https://www.sist.tsinghua.edu.cn/2zizhushenpidan.pdf",
      },
      {
        titleZh: "因公出境申报指南与表格下载专区",
        departmentZh: "国际合作与交流处",
        fileType: "portal",
        pageUrl: "https://www.tsinghua.edu.cn/gjhz/ygcjj/bgxz.htm",
      },
    ],
  },
  {
    schoolId: "cn-bj-pku",
    schoolNameZh: "北京大学",
    verifiedAt: "2026-12",
    workflowModeZh: "校内门户线上生成出访审批表 + 国际合作部/研院配套表下载",
    onlineSystemLabel: "北京大学校内门户网上办事大厅",
    onlineSystemUrl: "https://portal.pku.edu.cn/",
    internationalOfficeUrl: "https://www.oir.pku.edu.cn/ygcj/cgbl/cyxz.htm",
    graduateOfficeUrl: "https://grs.pku.edu.cn/pygz/gjjl/gjgpyjsxm/bgxz567/index.htm",
    summaryNoteZh: "校内门户网上办事大厅填报后系统生成出访审批表与行前公示表；国际合作部与研究生院官网提供预算审批表及学术交流基金办法下载。",
    files: [
      {
        titleZh: "附件1：北京大学因公临时出国任务和预算审批意见表.docx",
        departmentZh: "国际合作部 · 常用下载",
        fileType: "docx",
        pageUrl: "https://www.oir.pku.edu.cn/info/1046/1198.htm",
        directFileUrl: "https://www.oir.pku.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1409797161&wbfileid=7232E2E6E80C8B109455571AB2EA086B",
      },
      {
        titleZh: "附件2：因公临时出国任务和预算审批意见表样表及说明.pdf",
        departmentZh: "国际合作部",
        fileType: "pdf",
        pageUrl: "https://www.oir.pku.edu.cn/info/1046/1198.htm",
        directFileUrl: "https://www.oir.pku.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1409797161&wbfileid=778151DDB136B0DFEC1C320D5A468B1F",
      },
      {
        titleZh: "《北京大学“研究生学术交流基金”资助办法》.docx",
        departmentZh: "研究生院",
        fileType: "docx",
        pageUrl: "https://grs.pku.edu.cn/tzgg/50118yjsy306789.htm",
        directFileUrl: "https://grs.pku.edu.cn/docs/2019-03/20190320100136922444.docx",
      },
      {
        titleZh: "行前公示样表及填表说明（国际合作部原页）",
        departmentZh: "国际合作部",
        fileType: "portal",
        pageUrl: "https://www.oir.pku.edu.cn/info/1046/1170.htm",
      },
    ],
  },
  {
    schoolId: "cn-zj-zju",
    schoolNameZh: "浙江大学",
    verifiedAt: "2026-12",
    workflowModeZh: "研究生管理系统 / 浙大服务办事中心全流程线上审批并下载批件",
    onlineSystemLabel: "浙江大学研究生管理信息系统 / 办事中心",
    onlineSystemUrl: "https://app.zju.edu.cn/",
    internationalOfficeUrl: "https://www.grs.zju.edu.cn/2023/1116/c62987a2930416/page.htm",
    graduateOfficeUrl: "https://yjsy.zju.edu.cn/",
    summaryNoteZh: "研究生登录 yjsy.zju.edu.cn「因公出国（境）」模块审批后直接下载带章申请表；教职工在浙大服务选 Z0095 办理。",
    files: [
      {
        titleZh: "浙江大学研究生因公出国（境）办理流程官方页",
        departmentZh: "研究生院",
        fileType: "portal",
        pageUrl: "https://www.grs.zju.edu.cn/2023/1116/c62987a2930416/page.htm",
      },
      {
        titleZh: "博士后参加国际学术会议专项资助申请表.docx",
        departmentZh: "人力资源处（博士后工作办公室）",
        fileType: "docx",
        pageUrl: "https://hr.zju.edu.cn/postdoctor/bshcjgjxshyzxzzsqb/list.htm",
        directFileUrl: "https://hr.zju.edu.cn/_upload/article/files/1f/2c/ed509af34e30808d64e25c3819da/70688d87-f1b9-444b-8b75-bd4fe50a6a67.docx",
      },
      {
        titleZh: "研究生对外交流资助专栏",
        departmentZh: "研究生院",
        fileType: "portal",
        pageUrl: "https://www.grs.zju.edu.cn/gjlxjjzz/list.htm",
      },
    ],
  },
  {
    schoolId: "cn-sh-sjtu",
    schoolNameZh: "上海交通大学",
    verifiedAt: "2026-12",
    workflowModeZh: "交我办线上流转 + 出入境管理与服务中心下载配套样本",
    onlineSystemLabel: "我的数字交大 / 交我办服务大厅",
    onlineSystemUrl: "https://my.sjtu.edu.cn/",
    internationalOfficeUrl: "https://global.sjtu.edu.cn/cgcj/download",
    graduateOfficeUrl: "https://www.gs.sjtu.edu.cn/post/detail/Z3MxNTIw",
    summaryNoteZh: "通过交我办「因公出国（境）申请」线上填报，并按需下载出入境管理与服务中心官方导师同意函、出差证明与备案表原件。",
    files: [
      {
        titleZh: "导师同意函（样本）.doc",
        departmentZh: "出入境管理与服务中心",
        fileType: "doc",
        pageUrl: "https://global.sjtu.edu.cn/cgcj/download",
        directFileUrl: "https://global.sjtu.edu.cn/storage/file/2026/03/cbc8b7c3f95fb1d0d834eaebce46f1c6.doc",
      },
      {
        titleZh: "因公临时出国（境）人员备案表.doc",
        departmentZh: "出入境管理与服务中心",
        fileType: "doc",
        pageUrl: "https://global.sjtu.edu.cn/cgcj/download",
        directFileUrl: "https://global.sjtu.edu.cn/storage/file/2021/11/cfb3e34236c51582bb23710e976deaba.doc",
      },
      {
        titleZh: "出差证明模板-通用.doc",
        departmentZh: "出入境管理与服务中心",
        fileType: "doc",
        pageUrl: "https://global.sjtu.edu.cn/cgcj/download",
        directFileUrl: "https://global.sjtu.edu.cn/storage/file/2026/03/24f105b2e5e68649f1855a891e0f631d.doc",
      },
      {
        titleZh: "因私派遣证明模板（除日韩德外其他国家）.doc",
        departmentZh: "出入境管理与服务中心",
        fileType: "doc",
        pageUrl: "https://global.sjtu.edu.cn/cgcj/download",
        directFileUrl: "https://global.sjtu.edu.cn/storage/file/2026/03/a103bde64cb2770dc446a0e77a03d129.doc",
      },
      {
        titleZh: "学院承诺函（样本）.doc",
        departmentZh: "出入境管理与服务中心",
        fileType: "doc",
        pageUrl: "https://global.sjtu.edu.cn/cgcj/download",
        directFileUrl: "https://global.sjtu.edu.cn/storage/file/2021/11/ebc65849f442d56d71fa0e4268165e7a.doc",
      },
    ],
  },
  {
    schoolId: "cn-sh-fudan",
    schoolNameZh: "复旦大学",
    verifiedAt: "2026-12",
    workflowModeZh: "visa.fudan.edu.cn 线上申报 + 研院国际会议资助申请原表",
    onlineSystemLabel: "复旦大学因公出国（境）申报管理平台",
    onlineSystemUrl: "https://visa.fudan.edu.cn/",
    internationalOfficeUrl: "https://fao.fudan.edu.cn/16105/list.htm",
    graduateOfficeUrl: "https://gs.fudan.edu.cn/c2/6f/c2791a770671/page.htm",
    summaryNoteZh: "已核验复旦外事处学生资助证明原表及研究生院 2026 年度国际学术会议资助项目申请书/通知单/总结报告原表。",
    files: [
      {
        titleZh: "学生资助证明模板.docx",
        departmentZh: "国际合作与交流处（外事处）",
        fileType: "docx",
        pageUrl: "https://fao.fudan.edu.cn/16110/list.htm",
        directFileUrl: "https://fao.fudan.edu.cn/_upload/article/files/87/16/da52b10d49c2b5ad86884ee74be4/0033478a-d6b2-4a7a-bfa6-5a937b4a55b4.docx",
      },
      {
        titleZh: "附件1 - 研究生国际学术会议资助项目申请书（模板）.doc",
        departmentZh: "研究生院（复研通〔2026〕9号）",
        fileType: "doc",
        pageUrl: "https://gs.fudan.edu.cn/c2/6f/c2791a770671/page.htm",
        directFileUrl: "https://gs.fudan.edu.cn/_upload/article/files/e1/90/3063c4744d0b9edc7aa91e4c6e55/e2e2a28f-8b7a-45f6-bf5d-e09a5cba9f5f.doc",
      },
      {
        titleZh: "附件2 - 资助研究生参加国际会议通知单（模板）.doc",
        departmentZh: "研究生院",
        fileType: "doc",
        pageUrl: "https://gs.fudan.edu.cn/c2/6f/c2791a770671/page.htm",
        directFileUrl: "https://gs.fudan.edu.cn/_upload/article/files/e1/90/3063c4744d0b9edc7aa91e4c6e55/56930480-561b-4e6c-9da2-2f16e19583c5.doc",
      },
      {
        titleZh: "附件3 - 研究生参加国际学术会议总结报告（模板）.doc",
        departmentZh: "研究生院",
        fileType: "doc",
        pageUrl: "https://gs.fudan.edu.cn/c2/6f/c2791a770671/page.htm",
        directFileUrl: "https://gs.fudan.edu.cn/_upload/article/files/e1/90/3063c4744d0b9edc7aa91e4c6e55/3448f8ab-7528-4506-bc35-4522664f829b.doc",
      },
    ],
  },
  {
    schoolId: "cn-js-nju",
    schoolNameZh: "南京大学",
    verifiedAt: "2026-12",
    workflowModeZh: "OA / 网上服务大厅线上审批 + 研院申请表与外办报销汇总表",
    onlineSystemLabel: "南京大学网上办事服务大厅",
    onlineSystemUrl: "https://ehall.nju.edu.cn/",
    internationalOfficeUrl: "https://wb.nju.edu.cn/splc/list.htm",
    graduateOfficeUrl: "https://grawww.nju.edu.cn/xzzq/list.htm",
    summaryNoteZh: "日常出访通过 OA/网上服务大厅提交审批；下方直链为研院官方申请表与外办官方报销汇总表。",
    files: [
      {
        titleZh: "南京大学研究生因公出国（境）申请表.doc",
        departmentZh: "研究生院",
        fileType: "doc",
        pageUrl: "https://grawww.nju.edu.cn/33/bf/c1088a13247/page.htm",
        directFileUrl: "https://grawww.nju.edu.cn/_upload/article/27/84/3575f0d84bdab47c766534b35c47/dde02bef-0b33-458c-bf1f-a0663c517796.doc",
      },
      {
        titleZh: "南京大学因公临时出国（境）费用报销汇总表.docx",
        departmentZh: "国际化工作处（外办）",
        fileType: "docx",
        pageUrl: "https://wb.nju.edu.cn/cwhx/list.htm",
        directFileUrl: "https://wb.nju.edu.cn/_upload/article/files/36/da/7b3a4a314df2904e93f8883c4265/49805a9f-0aa9-4f65-aeb8-f4966d845a32.docx",
      },
      {
        titleZh: "南京大学学生因公出国（境）申请审批通知与流程",
        departmentZh: "国际化工作处",
        fileType: "portal",
        pageUrl: "https://wb.nju.edu.cn/b6/fe/c6796a636670/page.htm",
      },
    ],
  },
  {
    schoolId: "cn-ah-ustc",
    schoolNameZh: "中国科学技术大学",
    verifiedAt: "2026-12",
    workflowModeZh: "外事系统 / Vista 平台审批 + 研究生院资助与派遣信官方原表",
    onlineSystemLabel: "中国科大外事管理服务系统 (abroad.ustc.edu.cn)",
    onlineSystemUrl: "https://abroad.ustc.edu.cn/",
    internationalOfficeUrl: "https://gradschool.ustc.edu.cn/column/250",
    graduateOfficeUrl: "https://gradschool.ustc.edu.cn/column/248",
    summaryNoteZh: "研究生通过全球化学习平台申请并打印任务批件；研究生院文档专区提供博士生国际会议资助申请表与派遣信原表直链。",
    files: [
      {
        titleZh: "博士生参加国际学术会议资助申请表.doc",
        departmentZh: "研究生院 · 国际合作下载",
        fileType: "doc",
        pageUrl: "https://gradschool.ustc.edu.cn/column/250",
        directFileUrl: "https://gradschool.ustc.edu.cn/static/upload/article/file/1776739713490/1776739713490-158482.doc",
      },
      {
        titleZh: "派遣信（资助证明）.doc",
        departmentZh: "研究生院 · 国际合作下载",
        fileType: "doc",
        pageUrl: "https://gradschool.ustc.edu.cn/column/250",
        directFileUrl: "https://gradschool.ustc.edu.cn/static/upload/article/file/1750233054492/1750233058092-184894.doc",
      },
      {
        titleZh: "中国科学技术大学博士研究生参加国际学术会议资助项目管理办法.pdf",
        departmentZh: "研究生院",
        fileType: "pdf",
        pageUrl: "https://gradschool.ustc.edu.cn/column/248",
        directFileUrl: "https://gradschool.ustc.edu.cn/static/upload/article/file/1745979382455/1745979392746-769797.pdf",
      },
    ],
  },
  {
    schoolId: "cn-hl-hit",
    campusId: "hit-hrb",
    schoolNameZh: "哈尔滨工业大学（哈尔滨校本部）",
    verifiedAt: "2026-12",
    workflowModeZh: "iaa.hit.edu.cn 线上生成审批表 + 国际合作部官方人员管理表原件",
    onlineSystemLabel: "哈工大因公出国（境）在线填报系统",
    onlineSystemUrl: "https://iaa.hit.edu.cn/Userlogin",
    internationalOfficeUrl: "https://international.hit.edu.cn/16747/list.htm",
    summaryNoteZh: "已核验哈工大本部国际合作部学生及教职工资料下载专区全部官方 .docx 原表。",
    files: [
      {
        titleZh: "哈尔滨工业大学研究生出国（境）人员管理申请表.docx",
        departmentZh: "国际合作部 · 学生资料下载",
        fileType: "docx",
        pageUrl: "http://international.hit.edu.cn/16747/list.htm",
        directFileUrl: "http://international.hit.edu.cn/_upload/article/files/f6/12/5183b45b445da7feb5a7536c2260/9b6750f7-ec2d-4ea6-8a8c-670ebe3ed05f.docx",
      },
      {
        titleZh: "哈尔滨工业大学本科生出国（境）人员管理申请表.docx",
        departmentZh: "国际合作部 · 学生资料下载",
        fileType: "docx",
        pageUrl: "http://international.hit.edu.cn/16747/list.htm",
        directFileUrl: "http://international.hit.edu.cn/_upload/article/files/9a/ff/d26d8d2e4032828ccad0f5a49ae2/2cdfc626-4179-41d3-8c9f-015eef058193.docx",
      },
      {
        titleZh: "导师同意函.docx",
        departmentZh: "国际合作部 · 学生资料下载",
        fileType: "docx",
        pageUrl: "http://international.hit.edu.cn/16747/list.htm",
        directFileUrl: "http://international.hit.edu.cn/_upload/article/files/9b/a2/4f9d4a4f4199b14fef16adc8b4b4/2611a9ec-e6d5-433b-b322-8700c7df3576.docx",
      },
      {
        titleZh: "英文版费用证明（样本）.docx",
        departmentZh: "国际合作部 · 学生资料下载",
        fileType: "docx",
        pageUrl: "http://international.hit.edu.cn/16747/list.htm",
        directFileUrl: "http://international.hit.edu.cn/_upload/article/files/0b/6e/2661280249c085535662920a4610/b5caa62f-c1a8-42a7-832c-2c3ec7218b55.docx",
      },
      {
        titleZh: "哈尔滨工业大学教职工出国（境）人员管理申请表.docx",
        departmentZh: "国际合作部 · 教职工资料下载",
        fileType: "docx",
        pageUrl: "https://international.hit.edu.cn/16740/list.htm",
        directFileUrl: "https://international.hit.edu.cn/_upload/article/files/57/ae/eac2ab2d4e93835f1260c8d2d40b/a841e8e2-9149-441f-bc45-b04174981cdf.docx",
      },
    ],
  },
  {
    schoolId: "cn-hl-hit",
    campusId: "hit-sz",
    schoolNameZh: "哈尔滨工业大学（深圳校区）",
    verifiedAt: "2026-12",
    workflowModeZh: "深圳校区国际事务处独立外事办理通道与下载专区",
    internationalOfficeUrl: "https://global.hitsz.edu.cn/jzHITSZ1/ygcg_j_/xzzq.htm",
    summaryNoteZh: "深圳校区执行独立的国际事务处（global.hitsz.edu.cn）审批流程与资助申请表格。",
    files: [
      {
        titleZh: "哈工大（深圳）因公临时出国办理指南",
        departmentZh: "深圳校区国际事务处",
        fileType: "portal",
        pageUrl: "https://global.hitsz.edu.cn/info/1112/1185.htm",
      },
      {
        titleZh: "哈尔滨工业大学（深圳）教师出国（境）参加重要国际活动资助申请表.docx",
        departmentZh: "深圳校区国际事务处",
        fileType: "docx",
        pageUrl: "https://global.hitsz.edu.cn/info/1205/1390.htm",
        directFileUrl: "https://global.hitsz.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1670506033&wbfileid=0CE2B2926E31165C5DC377B7870A1121",
      },
      {
        titleZh: "深圳校区国际事务处下载专区",
        departmentZh: "深圳校区国际事务处",
        fileType: "portal",
        pageUrl: "https://global.hitsz.edu.cn/jzHITSZ1/ygcg_j_/xzzq.htm",
      },
    ],
  },
  {
    schoolId: "cn-hl-hit",
    campusId: "hit-weh",
    schoolNameZh: "哈尔滨工业大学（威海校区）",
    verifiedAt: "2026-12",
    workflowModeZh: "威海校区国际合作处独立办理说明与学生出国申请原表",
    internationalOfficeUrl: "https://international.hitwh.edu.cn/185/list.htm",
    summaryNoteZh: "威海校区由国际合作处（international.hitwh.edu.cn）归口受理因公临时出国（境）手续。",
    files: [
      {
        titleZh: "哈工大（威海）学生因公临时出国（境）手续办理说明及附件包.rar",
        departmentZh: "威海校区国际合作处",
        fileType: "rar",
        pageUrl: "https://international.hitwh.edu.cn/2023/1227/c1181a178203/page.htm",
        directFileUrl: "https://international.hitwh.edu.cn/_upload/article/files/d0/ac/ac113b2c46549f407e37e07463d7/97b874fb-dca4-47ef-afcf-f9f2c364cbe7.rar",
      },
      {
        titleZh: "附件一：学生出国（境）项目申请表.doc",
        departmentZh: "威海校区国际合作处 · 常用下载",
        fileType: "doc",
        pageUrl: "https://international.hitwh.edu.cn/185/list.htm",
        directFileUrl: "https://international.hitwh.edu.cn/_upload/article/files/37/04/da09145841dab0abf15fcbce0b7c/52e7c2a7-61d2-4294-b9ad-ac7857f7ca61.doc",
      },
      {
        titleZh: "附件三：学生出国（境）学习交流承诺书.doc",
        departmentZh: "威海校区国际合作处 · 常用下载",
        fileType: "doc",
        pageUrl: "https://international.hitwh.edu.cn/185/list.htm",
        directFileUrl: "https://international.hitwh.edu.cn/_upload/article/files/37/04/da09145841dab0abf15fcbce0b7c/9e72abb5-3dad-4314-92d8-017d3f0f1457.doc",
      },
    ],
  },
  {
    schoolId: "cn-hb-whu",
    schoolNameZh: "武汉大学",
    verifiedAt: "2026-12",
    workflowModeZh: "外事管理系统无纸化线上审批 + 国际交流部官方配套表",
    onlineSystemLabel: "武汉大学外事管理系统",
    onlineSystemUrl: "https://ws.whu.edu.cn/",
    internationalOfficeUrl: "https://oir.whu.edu.cn/xzzx/yglscggl.htm",
    graduateOfficeUrl: "https://gs.whu.edu.cn/xzzq/zs.htm",
    summaryNoteZh: "出访申请与批件均通过外事管理系统在线流转打印；乘坐非国内航司审批表可直接下载国际交流部官方原件。",
    files: [
      {
        titleZh: "武汉大学乘坐非国内航空公司航班和改变中转地审批表.doc",
        departmentZh: "国际交流部 · 下载中心",
        fileType: "doc",
        pageUrl: "https://oir.whu.edu.cn/info/1034/3447.htm",
        directFileUrl: "https://oir.whu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1567581374&wbfileid=BA0FD7B1F58BD956883E656F97FDC926",
      },
      {
        titleZh: "武汉大学因公临时出国管理与下载专区",
        departmentZh: "国际交流部",
        fileType: "portal",
        pageUrl: "https://oir.whu.edu.cn/xzzx/yglscggl.htm",
      },
    ],
  },
  {
    schoolId: "cn-hb-hust",
    schoolNameZh: "华中科技大学",
    verifiedAt: "2026-12",
    workflowModeZh: "研究生国际交流平台 / 网上办事大厅线上审批 + 研院官方流程文档",
    onlineSystemLabel: "华中科大研究生国际交流信息平台",
    onlineSystemUrl: "https://ehall.hust.edu.cn/",
    internationalOfficeUrl: "https://gs.hust.edu.cn/yjsfwzq/cgjl.htm",
    graduateOfficeUrl: "https://gs.hust.edu.cn/pygz/zbjs11/gjxshy.htm",
    summaryNoteZh: "研究生登录国际交流平台线上申报；研院出国交流专区提供出国审核流程与国际学术交流基金办事流程原文件下载。",
    files: [
      {
        titleZh: "出国（境）申请审核流程及注意事项.docx",
        departmentZh: "研究生院 · 出国交流专区",
        fileType: "docx",
        pageUrl: "https://gs.hust.edu.cn/info/1132/6325.htm",
        directFileUrl: "https://gs.hust.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1862336120&wbfileid=13294200",
      },
      {
        titleZh: "研究生国际学术交流基金办事流程.docx",
        departmentZh: "研究生院 · 出国交流专区",
        fileType: "docx",
        pageUrl: "https://gs.hust.edu.cn/info/1132/6326.htm",
        directFileUrl: "https://gs.hust.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1862336120&wbfileid=13294201",
      },
      {
        titleZh: "国际学术会议资助与重要会议目录专栏",
        departmentZh: "研究生院",
        fileType: "portal",
        pageUrl: "https://gs.hust.edu.cn/pygz/zbjs11/gjxshy.htm",
      },
    ],
  },
  {
    schoolId: "cn-gd-sysu",
    schoolNameZh: "中山大学",
    verifiedAt: "2026-12",
    workflowModeZh: "大学服务中心 (USC) 线上申报 + 国际合作与交流处官方确认书/报告表",
    onlineSystemLabel: "中山大学大学服务中心 (USC)",
    onlineSystemUrl: "https://usc.sysu.edu.cn/",
    internationalOfficeUrl: "https://eao.sysu.edu.cn/download/cgj",
    graduateOfficeUrl: "https://graduate.sysu.edu.cn/download",
    summaryNoteZh: "已核验中山大学国际合作与交流处 2025 版官方 PDF/Word 确认书、变更表、纪律责任书与报告表直链。",
    files: [
      {
        titleZh: "中山大学因公临时出国（境）情况确认书.pdf",
        departmentZh: "国际合作与交流处",
        fileType: "pdf",
        pageUrl: "https://eao.sysu.edu.cn/download/cgj",
        directFileUrl: "https://eao.sysu.edu.cn/sites/default/files/2025-05/%E4%B8%AD%E5%B1%B1%E5%A4%A7%E5%AD%A6%E5%9B%A0%E5%85%AC%E4%B8%B4%E6%97%B6%E5%87%BA%E5%9B%BD%EF%BC%88%E5%A2%83%EF%BC%89%E6%83%85%E5%86%B5%E7%A1%AE%E8%AE%A4%E4%B9%A6.pdf",
      },
      {
        titleZh: "中山大学因公临时出国（境）纪律责任书.pdf",
        departmentZh: "国际合作与交流处",
        fileType: "pdf",
        pageUrl: "https://eao.sysu.edu.cn/download/cgj",
        directFileUrl: "https://eao.sysu.edu.cn/sites/default/files/2025-05/%E4%B8%AD%E5%B1%B1%E5%A4%A7%E5%AD%A6%E5%9B%A0%E5%85%AC%E4%B8%B4%E6%97%B6%E5%87%BA%E5%9B%BD%EF%BC%88%E5%A2%83%EF%BC%89%E7%BA%AA%E5%BE%8B%E8%B4%A3%E4%BB%BB%E4%B9%A6.pdf",
      },
      {
        titleZh: "中山大学因公临时出国（境）出访事项变更申请表.docx",
        departmentZh: "国际合作与交流处",
        fileType: "docx",
        pageUrl: "https://eao.sysu.edu.cn/download/cgj",
        directFileUrl: "https://eao.sysu.edu.cn/sites/default/files/2025-05/%E4%B8%AD%E5%B1%B1%E5%A4%A7%E5%AD%A6%E5%9B%A0%E5%85%AC%E4%B8%B4%E6%97%B6%E5%87%BA%E5%9B%BD%EF%BC%88%E5%A2%83%EF%BC%89%E5%87%BA%E8%AE%BF%E4%BA%8B%E9%A1%B9%E5%8F%98%E6%9B%B4%E7%94%B3%E8%AF%B7%E8%A1%A8.docx",
      },
      {
        titleZh: "中山大学因公临时出国（境）出访情况报告表.doc",
        departmentZh: "国际合作与交流处",
        fileType: "doc",
        pageUrl: "https://eao.sysu.edu.cn/download/cgj",
        directFileUrl: "https://eao.sysu.edu.cn/sites/default/files/2025-05/%E4%B8%AD%E5%B1%B1%E5%A4%A7%E5%AD%A6%E5%9B%A0%E5%85%AC%E4%B8%B4%E6%97%B6%E5%87%BA%E5%9B%BD%EF%BC%88%E5%A2%83%EF%BC%89%E5%87%BA%E8%AE%BF%E6%83%85%E5%86%B5%E6%8A%A5%E5%91%8A%E8%A1%A8_0.doc",
      },
    ],
  },
  {
    schoolId: "cn-bj-buaa",
    schoolNameZh: "北京航空航天大学",
    verifiedAt: "2026-12",
    workflowModeZh: "北航因公出国（境）信息系统 + 国际合作部/人力资源部配套表",
    onlineSystemLabel: "北航因公出国（境）信息系统（需校园网/VPN）",
    onlineSystemUrl: "https://global.buaa.edu.cn/wsgl/ygcgcj.htm",
    internationalOfficeUrl: "https://global.buaa.edu.cn/wsgl/ygcgcj.htm",
    summaryNoteZh: "通过北航因公出国信息系统填报打印；下方提供人力资源部因公审查表及研究生国际会议资助规定直链。",
    files: [
      {
        titleZh: "因公出国人员审查表.doc",
        departmentZh: "人力资源部",
        fileType: "doc",
        pageUrl: "https://rsc.buaa.edu.cn/info/1175/2780.htm",
        directFileUrl: "https://rsc.buaa.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1748947618&wbfileid=804DECFDDC6EBF1ACB3540974B7360E2",
      },
      {
        titleZh: "北京航空航天大学研究生出国参加国际学术会议资助项目管理规定.doc",
        departmentZh: "研究生院",
        fileType: "doc",
        pageUrl: "https://global.buaa.edu.cn/info/1417/4963.htm",
        directFileUrl: "https://graduate.buaa.edu.cn/beijinghangkonghangtiandaxueyanjiushengchuguocanjiaguojixueshuhuiyizizhuxiangmuguanliguiding.doc",
      },
    ],
  },
  {
    schoolId: "cn-sn-xjtu",
    schoolNameZh: "西安交通大学",
    verifiedAt: "2026-12",
    workflowModeZh: "外事工作服务系统线上审批 + 研院 U1 高水平国际会议资助原表",
    internationalOfficeUrl: "https://gs.xjtu.edu.cn/info/1378/11138.htm",
    graduateOfficeUrl: "https://gs.xjtu.edu.cn/gjjl/xjgjjlxm/U1gspgjxshy.htm",
    summaryNoteZh: "已核验西安交大研究生院 U1 国际会议资助证明、总结报告及成果报告单官方直链。",
    files: [
      {
        titleZh: "U1资助证明-国际会议用.doc",
        departmentZh: "研究生院 · 国际化项目材料",
        fileType: "doc",
        pageUrl: "https://gs.xjtu.edu.cn/info/1378/11138.htm",
        directFileUrl: "http://gs.xjtu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1510757228&wbfileid=13170522",
      },
      {
        titleZh: "U1研究生出国（境）参会总结报告.doc",
        departmentZh: "研究生院",
        fileType: "doc",
        pageUrl: "https://gs.xjtu.edu.cn/info/1378/11138.htm",
        directFileUrl: "http://gs.xjtu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1510757228&wbfileid=13170517",
      },
      {
        titleZh: "U1出国项目成果报告单.docx",
        departmentZh: "研究生院",
        fileType: "docx",
        pageUrl: "https://gs.xjtu.edu.cn/info/1378/11138.htm",
        directFileUrl: "http://gs.xjtu.edu.cn/system/resource/storage/download.jsp?mark=NEM4NzU2NkEzRjY1OThGMEE5QjA2MDBEM0UzMzY4NkQvNEIzOEQzMDAvNDFBQg==",
      },
      {
        titleZh: "研究生因公出访审批流程（G1）与 U1 国际会议报销流程（G3）",
        departmentZh: "研究生院",
        fileType: "portal",
        pageUrl: "https://gs.xjtu.edu.cn/info/1385/10552.htm",
      },
    ],
  },
  {
    schoolId: "cn-sc-uestc",
    schoolNameZh: "电子科技大学",
    verifiedAt: "2026-12",
    workflowModeZh: "外事工作服务系统线上填报 + 国际处下载专区配套表（建议提前 ≥1 个月）",
    internationalOfficeUrl: "https://www.oice.uestc.edu.cn/xiazai.jsp",
    graduateOfficeUrl: "https://gr.uestc.edu.cn/",
    summaryNoteZh: "通过外事工作服务系统提交「学生因公短期出国（境）学术访问」并到清水河校区主楼 B3-204A 备案，不接受事后补批。",
    files: [
      {
        titleZh: "电子科技大学学生短期出国（境）政策与表格指引（含 A 表与专项基金申请表）",
        departmentZh: "国际合作与交流处",
        fileType: "portal",
        pageUrl: "https://www.oice.uestc.edu.cn/info/1104/9837.htm",
      },
      {
        titleZh: "国际合作与交流处官方下载中心",
        departmentZh: "国际合作与交流处",
        fileType: "portal",
        pageUrl: "https://www.oice.uestc.edu.cn/xiazai.jsp",
      },
    ],
  },
  {
    schoolId: "cn-js-seu",
    schoolNameZh: "东南大学",
    verifiedAt: "2026-12",
    workflowModeZh: "ygcg.seu.edu.cn 全线上因公出国申报 + ehall 研究生国际交流资助",
    onlineSystemLabel: "东南大学学生因公出国（境）申报审批系统",
    onlineSystemUrl: "https://ygcg.seu.edu.cn/",
    internationalOfficeUrl: "https://oic.seu.edu.cn/",
    summaryNoteZh: "无独立空白纸质审批表，全流程在 ygcg.seu.edu.cn 审批；国际会议经费资助在 ehall.seu.edu.cn 填报。",
    files: [
      {
        titleZh: "东南大学国际合作处官网与派遣函模板说明",
        departmentZh: "国际合作处",
        fileType: "portal",
        pageUrl: "https://oic.seu.edu.cn/",
      },
      {
        titleZh: "东南大学网上办事大厅（研究生国际交流 M1/M2）",
        departmentZh: "研究生院 / 信息中心",
        fileType: "portal",
        pageUrl: "https://i.seu.edu.cn/",
      },
    ],
  },
  {
    schoolId: "cn-sc-scu",
    schoolNameZh: "四川大学",
    verifiedAt: "2026-12",
    workflowModeZh: "学生出国（境）网上备案系统全线上办理并导出带章审批表",
    onlineSystemLabel: "四川大学学生出国（境）网上备案系统",
    onlineSystemUrl: "https://global.scu.edu.cn/?channel/889",
    internationalOfficeUrl: "https://global.scu.edu.cn/?channel/712",
    summaryNoteZh: "使用学号登录备案系统上传邀请函、录用通知、行程单与境外交流责任书，回国后从系统打印带章审批表报销。",
    files: [
      {
        titleZh: "四川大学国际处学生出国（境）专栏",
        departmentZh: "国际合作与交流处",
        fileType: "portal",
        pageUrl: "https://global.scu.edu.cn/?channel/712",
      },
    ],
  },
  {
    schoolId: "cn-sh-tongji",
    schoolNameZh: "同济大学",
    verifiedAt: "2026-12",
    workflowModeZh: "出国（境）一件事系统全线上签发任务批件 + 研院会议奖励基金",
    onlineSystemLabel: "同济大学出国（境）一件事申报系统",
    onlineSystemUrl: "https://chujing.tongji.edu.cn/",
    internationalOfficeUrl: "https://fao.tongji.edu.cn/",
    graduateOfficeUrl: "https://gs.tongji.edu.cn/",
    summaryNoteZh: "在 chujing.tongji.edu.cn 在线获取《学生因公出国（境）任务批件》；外办相关下载提供准假信与开支标准。",
    files: [
      {
        titleZh: "同济大学外事办公室（出国出境申报指南与相关下载）",
        departmentZh: "外事办公室",
        fileType: "portal",
        pageUrl: "https://fao.tongji.edu.cn/",
      },
      {
        titleZh: "同济大学研究生院（国际学术会议奖励基金与目录）",
        departmentZh: "研究生院",
        fileType: "portal",
        pageUrl: "https://gs.tongji.edu.cn/",
      },
    ],
  },
  {
    schoolId: "cn-gd-scut",
    schoolNameZh: "华南理工大学",
    verifiedAt: "2026-12",
    workflowModeZh: "my.scut.edu.cn 办事大厅线上申报（建议提前 ≥1.5 个月）",
    onlineSystemLabel: "华南理工统一门户办事大厅",
    onlineSystemUrl: "https://my.scut.edu.cn/",
    internationalOfficeUrl: "https://www2.scut.edu.cn/io/",
    graduateOfficeUrl: "https://www2.scut.edu.cn/graduate/",
    summaryNoteZh: "在 my.scut.edu.cn「学生因公出国（境）申报」在线填报，研究生同步在研究生系统备案。",
    files: [
      {
        titleZh: "华南理工大学国际交流与合作处（因公出境流程与表格下载）",
        departmentZh: "国际交流与合作处",
        fileType: "portal",
        pageUrl: "https://www2.scut.edu.cn/io/",
      },
    ],
  },
  {
    schoolId: "cn-fj-xmu",
    schoolNameZh: "厦门大学",
    verifiedAt: "2026-12",
    workflowModeZh: "i.xmu.edu.cn 线上申报（建议提前 ≥2 个月）+ 国际处官方下载",
    onlineSystemLabel: "厦门大学信息门户（学生出国境申请）",
    onlineSystemUrl: "https://i.xmu.edu.cn/",
    internationalOfficeUrl: "https://ice.xmu.edu.cn/ygcj.htm",
    summaryNoteZh: "提前 60 天在 i.xmu.edu.cn 发起申请；国际处官网提供学生因公出国指南、公示表、外航审批表与承诺书下载。",
    files: [
      {
        titleZh: "厦门大学学生因公出国（境）指南及常用表单下载",
        departmentZh: "国际合作与交流处",
        fileType: "portal",
        pageUrl: "https://ice.xmu.edu.cn/info/1018/2502.htm",
      },
      {
        titleZh: "厦门大学因公出境专栏与下载中心",
        departmentZh: "国际合作与交流处",
        fileType: "portal",
        pageUrl: "https://ice.xmu.edu.cn/hwxx/xzyx.htm",
      },
    ],
  },
  {
    schoolId: "cn-bj-bit",
    schoolNameZh: "北京理工大学",
    verifiedAt: "2026-12",
    workflowModeZh: "研究生系统 (gms.bit.edu.cn) 线上审批（提前 3–4 周，严禁补批）",
    onlineSystemLabel: "北理工国际交流合作处官网",
    onlineSystemUrl: "https://international.bit.edu.cn/",
    internationalOfficeUrl: "https://international.bit.edu.cn/",
    graduateOfficeUrl: "https://grd.bit.edu.cn/",
    summaryNoteZh: "须上传会议邀请函、录用通知及《公开发表论文审查表》，审批后在综合服务大厅自助领取《学生出国（境）证明》。",
    files: [
      {
        titleZh: "北京理工大学国际交流合作处（因公出境与学生出国）",
        departmentZh: "国际交流合作处",
        fileType: "portal",
        pageUrl: "https://international.bit.edu.cn/",
      },
    ],
  },
  {
    schoolId: "cn-bj-bnu",
    schoolNameZh: "北京师范大学",
    verifiedAt: "2026-12",
    workflowModeZh: "xsygcf.bnu.edu.cn 学生因公出访系统全线上审批并打印审核结果表",
    onlineSystemLabel: "北师大学生因公出访系统",
    onlineSystemUrl: "http://xsygcf.bnu.edu.cn/",
    internationalOfficeUrl: "https://oiec.bnu.edu.cn/xsfw/xsygcf/xscjsx/xnsp/index.htm",
    summaryNoteZh: "北京及珠海校区学生统一在线上系统提交，审批通过后自行打印「审核结果表」用于财务报销。",
    files: [
      {
        titleZh: "北京师范大学学生因公出访校内审批官方指南",
        departmentZh: "国际交流与合作处",
        fileType: "portal",
        pageUrl: "https://oiec.bnu.edu.cn/xsfw/xsygcf/xscjsx/xnsp/index.htm",
      },
    ],
  },
  {
    schoolId: "cn-bj-ruc",
    schoolNameZh: "中国人民大学",
    verifiedAt: "2026-12",
    workflowModeZh: "数智人大网上办事大厅申报 + 国际交流处因公出境下载中心",
    internationalOfficeUrl: "http://io.ruc.edu.cn/ygcjjl/xzzx/index.htm",
    summaryNoteZh: "国际交流处下载中心公开提供学生用因公出国任务申请表、团组公示表与非国内航司审批表。",
    files: [
      {
        titleZh: "中国人民大学因公出境交流下载中心",
        departmentZh: "国际交流处",
        fileType: "portal",
        pageUrl: "http://io.ruc.edu.cn/ygcjjl/xzzx/index.htm",
      },
      {
        titleZh: "中国人民大学因公出境申报指南",
        departmentZh: "国际交流处",
        fileType: "portal",
        pageUrl: "http://io.ruc.edu.cn/ygcjjl/sbzn/index.htm",
      },
    ],
  },
  {
    schoolId: "cn-sd-sdu",
    schoolNameZh: "山东大学",
    verifiedAt: "2026-12",
    workflowModeZh: "山东大学服务大厅线上审批 + 国际事务部（含济南/青岛/威海）",
    internationalOfficeUrl: "https://www.ipo.sdu.edu.cn/",
    summaryNoteZh: "通过服务大厅提交「因公临时出国（境）出访申请」，研究生国际会议资助在研院系统与国际事务部同步办理。",
    files: [
      {
        titleZh: "山东大学国际事务部官网（含申报表与会议资助申请表）",
        departmentZh: "国际事务部",
        fileType: "portal",
        pageUrl: "https://www.ipo.sdu.edu.cn/",
      },
    ],
  },
  {
    schoolId: "cn-sn-nwpu",
    schoolNameZh: "西北工业大学",
    verifiedAt: "2026-12",
    workflowModeZh: "外事系统 (zsws.nwpu.edu.cn) 线上审批 + 国际合作处下载专区",
    onlineSystemLabel: "西北工业大学外事服务系统",
    onlineSystemUrl: "https://zsws.nwpu.edu.cn/",
    internationalOfficeUrl: "https://guoji.nwpu.edu.cn/info/1180/3334.htm",
    summaryNoteZh: "提前 1.5–2 个月登录外事系统填报；国际合作处官网下载专区提供在读/出访证明模板与经费标准。",
    files: [
      {
        titleZh: "西北工业大学国际合作处常用文件下载专区",
        departmentZh: "国际合作处",
        fileType: "portal",
        pageUrl: "https://guoji.nwpu.edu.cn/info/1180/3334.htm",
      },
    ],
  },
  {
    schoolId: "cn-ln-dlut",
    schoolNameZh: "大连理工大学",
    verifiedAt: "2026-12",
    workflowModeZh: "校园门户办事中心线上申报 + 国际合作与交流处资料下载",
    internationalOfficeUrl: "https://dutdice.dlut.edu.cn/",
    summaryNoteZh: "国际处与学生服务中心提供学生个人/团组因公出国审批表、行程表与预算审批意见表原件下载。",
    files: [
      {
        titleZh: "大连理工大学国际合作与交流处资料下载",
        departmentZh: "国际合作与交流处",
        fileType: "portal",
        pageUrl: "https://dutdice.dlut.edu.cn/",
      },
      {
        titleZh: "大连理工大学学生服务中心表格下载",
        departmentZh: "学生服务中心",
        fileType: "portal",
        pageUrl: "https://ssc.dlut.edu.cn/",
      },
    ],
  },
  {
    schoolId: "cn-ln-neu",
    schoolNameZh: "东北大学",
    verifiedAt: "2026-12",
    workflowModeZh: "智慧东大办事大厅 + 国际合作与交流处因公出境下载专区",
    internationalOfficeUrl: "https://int.neu.edu.cn/gjc/ygcj/xzqz.htm",
    summaryNoteZh: "官方下载专区提供《东北大学学生因公出境审批表》（A4 双面打印）与预算审批意见表。",
    files: [
      {
        titleZh: "东北大学国际处因公出境表格下载专区",
        departmentZh: "国际合作与交流处",
        fileType: "portal",
        pageUrl: "https://int.neu.edu.cn/gjc/ygcj/xzqz.htm",
      },
    ],
  },
  {
    schoolId: "cn-bj-ucas",
    schoolNameZh: "中国科学院大学",
    verifiedAt: "2026-12",
    workflowModeZh: "校部走教育云网上办事大厅 / 各培养研究所走中科院 ARP 国际合作模块",
    internationalOfficeUrl: "https://www.ucas.ac.cn/s/181/t/2037/p/1/c/5253/list.htm",
    summaryNoteZh: "京内外各中科院研究所研究生请优先通过本所 ARP 系统与教育处办理因公出国任务批件；校部学院学生通过教育云大厅办理。",
    files: [
      {
        titleZh: "中国科学院大学国际合作专栏",
        departmentZh: "国际合作处",
        fileType: "portal",
        pageUrl: "https://www.ucas.ac.cn/s/181/t/2037/p/1/c/5253/list.htm",
      },
    ],
  },
  {
    "schoolId": "cn-bj-cau",
    "schoolNameZh": "中国农业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内网上办事大厅（因公出境）在线审批 + 下载模板签字盖章上传",
    "onlineSystemLabel": "中国农业大学网上办事大厅（因公出境）",
    "onlineSystemUrl": "http://onehall.cau.edu.cn/tp_fp/view?m=fp#from=hall&serveID=028d8e4e-7ac5-4332-93c0-bf12cd4763c9&act=fp/serveapply",
    "internationalOfficeUrl": "https://global.cau.edu.cn/",
    "graduateOfficeUrl": "https://gradsch1.cau.edu.cn/col/col40280/index.html",
    "summaryNoteZh": "已核验中国农业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "【学生】单位因公出国（境）校内申请流程与导师同意申请表模板.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://global.cau.edu.cn/art/2024/6/6/art_52268_1028101.html",
        "directFileUrl": "https://global.cau.edu.cn/module/download/downfile.jsp?classid=0&filename=5fe60f679ef94ad390e023a5e3450c99.docx",
        "noteZh": "原页另含出国（境）反间谍安全防范承诺书、因公出国（境）变更申请表等附件"
      },
      {
        "titleZh": "出国（境）反间谍安全防范承诺书.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://global.cau.edu.cn/art/2024/6/6/art_52268_1028101.html",
        "directFileUrl": "https://global.cau.edu.cn/module/download/downfile.jsp?classid=0&filename=bd1aee32fd7d40dba9bc32cc539ea159.docx"
      },
      {
        "titleZh": "中国农业大学资助博士研究生出国出境参加国际学术会议项目申请表.doc",
        "departmentZh": "研究生院",
        "fileType": "doc",
        "pageUrl": "https://gradsch1.cau.edu.cn/art/2026/2/5/art_55875_1115667.html",
        "directFileUrl": "https://gradsch1.cau.edu.cn/module/download/downfile.jsp?classid=0&filename=95f6d90580234e9f8c2360abb335adb1.doc"
      }
    ]
  },
  {
    "schoolId": "cn-bj-muc",
    "schoolNameZh": "中央民族大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作处因公出境审核 + 研究生院公派出国项目审核",
    "internationalOfficeUrl": "https://oir.muc.edu.cn/",
    "graduateOfficeUrl": "https://grs.muc.edu.cn/info/1122/7814.htm",
    "summaryNoteZh": "已核验中央民族大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "中央民族大学国际合作处因公出境政策法规与下载中心",
        "departmentZh": "国际合作处（港澳台事务办公室）",
        "fileType": "portal",
        "pageUrl": "https://oir.muc.edu.cn/ygcj/zcfg.htm"
      },
      {
        "titleZh": "中央民族大学研究生公派出国留学项目申请表（研究生用表）.doc",
        "departmentZh": "国际合作处（港澳台事务办公室）",
        "fileType": "doc",
        "pageUrl": "https://oir.muc.edu.cn/info/1024/2537.htm",
        "directFileUrl": "https://oir.muc.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1505236113&wbfileid=54AEAB6DB375B9DEFF429E03C4E30295"
      },
      {
        "titleZh": "公派研究生项目校内审查意见表（2026年）.doc",
        "departmentZh": "研究生院",
        "fileType": "doc",
        "pageUrl": "https://grs.muc.edu.cn/info/1122/7814.htm",
        "directFileUrl": "https://grs.muc.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1499287447&wbfileid=193E2CB24E2EB786614CCC47022F8B4D"
      }
    ]
  },
  {
    "schoolId": "cn-tj-nankai",
    "schoolNameZh": "南开大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅（出国（境）服务系统）在线审批 + 国际处常用表格下载",
    "onlineSystemLabel": "南开大学出国（境）服务系统（网上办事大厅）",
    "onlineSystemUrl": "http://online.nankai.edu.cn/taskcenter",
    "internationalOfficeUrl": "https://international.nankai.edu.cn/",
    "graduateOfficeUrl": "https://graduate.nankai.edu.cn/",
    "summaryNoteZh": "已核验南开大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公临时出国（境）团组经费预算表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://international.nankai.edu.cn/13554/list.htm",
        "directFileUrl": "https://international.nankai.edu.cn/_upload/article/files/5e/2c/912dbaec4a3182de5cffa8da9774/6cf39bbe-3e85-4dc5-8492-f40acf019789.doc"
      },
      {
        "titleZh": "南开大学使用外汇申请表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://international.nankai.edu.cn/13533/list.htm",
        "directFileUrl": "https://international.nankai.edu.cn/_upload/article/files/26/bd/604302d44fd3b33cadac03fcf02a/c4df49d4-26e4-4d8e-8244-5abc55ca84a2.doc"
      },
      {
        "titleZh": "因公出国（境）办理指南（含学生出国（境）办理流程与博士生国际会议资助指南）",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://international.nankai.edu.cn/13561/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-tj-tju",
    "schoolNameZh": "天津大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "教职工因公出国境管理信息系统 / 综合服务平台学生因公出国（境）申请",
    "onlineSystemLabel": "天津大学因公出国境管理信息系统",
    "onlineSystemUrl": "http://global.tju.edu.cn/",
    "internationalOfficeUrl": "https://ico.tju.edu.cn/",
    "graduateOfficeUrl": "https://gs.tju.edu.cn/pygz/gjjl.htm",
    "summaryNoteZh": "已核验天津大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "学生因公出国（境）申请指引（综合服务平台）",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "http://ico.tju.edu.cn/info/1003/2129.htm"
      },
      {
        "titleZh": "天津大学外事服务平台文件下载专栏",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://ico.tju.edu.cn/wsfwpt/wjxz.htm"
      },
      {
        "titleZh": "研究生院出国研学与国际交流办事指南",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://gs.tju.edu.cn/bszn/zxs/fwsxl/cgyx.htm"
      }
    ]
  },
  {
    "schoolId": "cn-jl-jlu",
    "schoolNameZh": "吉林大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事出国（境）系统（oge.jlu.edu.cn）教职工及学生线上申报 + 常用下载表格",
    "onlineSystemLabel": "吉林大学因公临时出国（境）/学生出国（境）申报系统",
    "onlineSystemUrl": "https://oge.jlu.edu.cn/#/login",
    "internationalOfficeUrl": "http://oic.jlu.edu.cn/",
    "graduateOfficeUrl": "http://yjsy.jlu.edu.cn/",
    "summaryNoteZh": "已核验吉林大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "吉林大学教职工因公临时出国（境）审批表",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "http://oic.jlu.edu.cn/ygcg_j_/cyxzx/cgj.htm",
        "directFileUrl": "http://oic.jlu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1404019289&wbfileid=14431225"
      },
      {
        "titleZh": "吉林大学教职工因公临时出国（境）线下申办材料清单",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "http://oic.jlu.edu.cn/ygcg_j_/cyxzx/cgj.htm",
        "directFileUrl": "http://oic.jlu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1404019289&wbfileid=16668471"
      },
      {
        "titleZh": "吉林大学学生出国（境）申办流程",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "http://oic.jlu.edu.cn/info/1606/9215.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sh-ecnu",
    "schoolNameZh": "华东师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内签报/师生综合服务平台在线审批 + 国际合作与交流处及研究生院表格下载",
    "internationalOfficeUrl": "https://ied.ecnu.edu.cn/37458/list.htm",
    "graduateOfficeUrl": "http://www.yjsy.ecnu.edu.cn/gjjl/list.htm",
    "summaryNoteZh": "已核验华东师范大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "华东师范大学研究生参加国（境）外国际会议资助申请表.doc",
        "departmentZh": "研究生院",
        "fileType": "doc",
        "pageUrl": "https://yjsy.ecnu.edu.cn/8d/12/c3610a101650/page.htm",
        "directFileUrl": "https://yjsy.ecnu.edu.cn/_upload/article/files/7a/38/b966a3fd4c79b9de652432ed18ce/8ef5fdd1-6b04-4e39-9add-cff5b8d3e07a.doc"
      },
      {
        "titleZh": "教职工因公出国或赴港澳任务申请表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://ied.ecnu.edu.cn/8f/ae/c37488a626606/page.htm",
        "directFileUrl": "https://ied.ecnu.edu.cn/_upload/article/files/38/5b/f694d14f4df6b5a3f2edaf3a2269/2dc85f04-28f4-4b20-9afb-97cbb7c88625.doc"
      },
      {
        "titleZh": "因公出国（境）知情同意书.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://ied.ecnu.edu.cn/37488/list.htm",
        "directFileUrl": "https://ied.ecnu.edu.cn/_upload/article/files/e8/9c/369809934eaca1bf6c1cdb4569c4/e414060f-4baa-4cc8-ac3f-135ccb335e5d.docx"
      },
      {
        "titleZh": "华东师范大学学生因公出国（境）管理办法.pdf",
        "departmentZh": "信息公开 / 国际处",
        "fileType": "pdf",
        "pageUrl": "https://xxgk.ecnu.edu.cn/_upload/article/files/18/b3/ffdc4d2b46f38b098b5bc5bfeaaf/fb5cb585-ba7f-43c6-ac92-5b8c71d9ca1c.pdf",
        "directFileUrl": "https://xxgk.ecnu.edu.cn/_upload/article/files/18/b3/ffdc4d2b46f38b098b5bc5bfeaaf/fb5cb585-ba7f-43c6-ac92-5b8c71d9ca1c.pdf"
      }
    ]
  },
  {
    "schoolId": "cn-sd-ouc",
    "schoolNameZh": "中国海洋大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅与研究生综合管理系统审批 + 国际合作与交流处及研究生院表格下载",
    "onlineSystemLabel": "中国海洋大学研究生综合管理系统",
    "onlineSystemUrl": "http://graduate.ouc.edu.cn/index.do",
    "internationalOfficeUrl": "http://intl.ouc.edu.cn/",
    "graduateOfficeUrl": "http://grad.ouc.edu.cn/",
    "summaryNoteZh": "已核验中国海洋大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "中国海洋大学研究生学术活动审核表.docx",
        "departmentZh": "研究生院",
        "fileType": "docx",
        "pageUrl": "http://grad.ouc.edu.cn/13056/list.htm",
        "directFileUrl": "http://grad.ouc.edu.cn/_upload/article/files/cc/55/3ffda4fb4abeaddf3143dbd2fc22/f438ddc0-1917-4fba-98e1-90e921bb134c.docx"
      },
      {
        "titleZh": "中国海洋大学学生赴海外高校交流学习申请表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "http://intl.ouc.edu.cn/zlxz2/list.htm",
        "directFileUrl": "http://intl.ouc.edu.cn/_upload/article/files/18/b5/006c39bb4c3ba1a090501cd24209/182a7953-74a8-451b-b4f9-f7be4b664fcd.doc"
      },
      {
        "titleZh": "国际合作与交流处出国出境与申报指南专栏",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "http://intl.ouc.edu.cn/cgcj/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hn-hnu",
    "schoolNameZh": "湖南大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事工作与港澳台事务管理系统（hdwsfw.hnu.edu.cn）全线上提前申报",
    "onlineSystemLabel": "湖南大学外事工作与港澳台事务管理系统",
    "onlineSystemUrl": "http://hdwsfw.hnu.edu.cn/",
    "internationalOfficeUrl": "https://wsc.hnu.edu.cn/",
    "graduateOfficeUrl": "https://gra.hnu.edu.cn/gjjl/gspgjxshy1/tzgg.htm",
    "summaryNoteZh": "已核验湖南大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "湖南大学学生因公出国（境）及参加线上外事活动审批手续办理指南.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://wsc.hnu.edu.cn/info/1148/4544.htm",
        "directFileUrl": "https://wsc.hnu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1458357928&wbfileid=16144754"
      },
      {
        "titleZh": "湖南大学教职工因公出国审批手续办理说明及常见问答.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://wsc.hnu.edu.cn/info/1148/4544.htm",
        "directFileUrl": "https://wsc.hnu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1458357928&wbfileid=16144753"
      },
      {
        "titleZh": "湖南大学高水平学术会议专项经费资助申请表.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://wsc.hnu.edu.cn/gjhzyjlc/newxshy/xgxz.htm",
        "directFileUrl": "https://wsc.hnu.edu.cn/xiazaihunandaxuegaoshuipingxueshuhuiyizhuanxiangjingfeizizhushenqingbiao.docx"
      }
    ]
  },
  {
    "schoolId": "cn-hn-csu",
    "schoolNameZh": "中南大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅教职工/学生因公出国（境）全线上审批（终止线下纸质表）+ 研究生国际会议资助系统",
    "internationalOfficeUrl": "https://iecd.csu.edu.cn/",
    "graduateOfficeUrl": "https://gra.csu.edu.cn/info/1065/14469.htm",
    "summaryNoteZh": "已核验中南大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "中南大学出国出境相关下载专栏",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://iecd.csu.edu.cn/cgcj/xgxz1.htm"
      },
      {
        "titleZh": "中南大学因公出国（境）行前须知.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://iecd.csu.edu.cn/cgcj.htm",
        "directFileUrl": "https://iecd.csu.edu.cn/xingqianxuzhi.pdf"
      },
      {
        "titleZh": "学生因公出国（境）线上审批系统启用通知与研究生高水平国际会议资助流程",
        "departmentZh": "国际处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "https://iecd.csu.edu.cn/info/1092/10583.htm"
      }
    ]
  },
  {
    "schoolId": "cn-cq-cqu",
    "schoolNameZh": "重庆大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "教职工因公临时出国（境）一件事平台 + 学生国际化项目管理平台（学术会议参会管理）",
    "onlineSystemLabel": "重庆大学学生国际化项目管理平台（学术会议）",
    "onlineSystemUrl": "http://xscgjjl.cqu.edu.cn/",
    "internationalOfficeUrl": "https://intex.cqu.edu.cn/",
    "summaryNoteZh": "已核验重庆大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "重庆大学教职工因公临时出国（境）一件事平台办理流程.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://intex.cqu.edu.cn/cyxz/cgcj.htm",
        "directFileUrl": "https://intex.cqu.edu.cn/__local/A/01/06/6E7938CCD813793976B8714C918_41F28F86_1D8A6.pdf?e=.pdf"
      },
      {
        "titleZh": "研究生赴国（境）外参加学术会议线上审批及备案通知",
        "departmentZh": "国际处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "https://intex.cqu.edu.cn/info/1027/5631.htm"
      },
      {
        "titleZh": "国际合作与交流处出国出境常用下载专栏",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://intex.cqu.edu.cn/cyxz/cgcj.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sn-nwsuaf",
    "schoolNameZh": "西北农林科技大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "因公短期/长期出国（境）网上审批流程 + 国际处表格下载配合审核公示",
    "internationalOfficeUrl": "https://gjc.nwsuaf.edu.cn/cgcj/index.htm",
    "summaryNoteZh": "已核验西北农林科技大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公短期出国（境）网上审批流程.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://gjc.nwsuaf.edu.cn/cgcj/bslc/index.htm",
        "directFileUrl": "https://gjc.nwsuaf.edu.cn/docs/2021-11/8d130b82cd13469582f5bccf13d727b5.pdf"
      },
      {
        "titleZh": "出国出境签证事项表与派遣函模板.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://gjc.nwsuaf.edu.cn/cgcj/bgxz/index.htm",
        "directFileUrl": "https://gjc.nwsuaf.edu.cn/docs/2020-04/4c5fe176075d4fd9987df61ac3f51feb.doc"
      },
      {
        "titleZh": "因公短期出国（港、澳）办理指南",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://gjc.nwsuaf.edu.cn/cgcj/bslc/398400.htm"
      }
    ]
  },
  {
    "schoolId": "cn-gs-lzu",
    "schoolNameZh": "兰州大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅在线审批与公示 + 国际处与财务处审批/预算表下载审核",
    "internationalOfficeUrl": "https://faoffice.lzu.edu.cn/",
    "summaryNoteZh": "已核验兰州大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "兰州大学因公临时出国（境）办理流程与审批文件.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://faoffice.lzu.edu.cn/hdmbi/bas/col.php?sn=bslcs",
        "directFileUrl": "https://faoffice.lzu.edu.cn/HdAtt/att/2017/12/20171201120325159002.pdf"
      },
      {
        "titleZh": "财务处因公临时出国经费预算审批表下载入口",
        "departmentZh": "财务处",
        "fileType": "portal",
        "pageUrl": "https://cwc.lzu.edu.cn/changyongxiazai/2014/0909/198401.html"
      }
    ]
  },
  {
    "schoolId": "cn-bj-bjtu",
    "schoolNameZh": "北京交通大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内MIS/外事系统在线审批 + 国际合作交流处办理指南与表格下载",
    "internationalOfficeUrl": "https://intl.bjtu.edu.cn/",
    "summaryNoteZh": "已核验北京交通大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公出国（境）业务办理指南（证照、签证与报销）",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://intl.bjtu.edu.cn/ygcgcj/blzn/index.htm"
      },
      {
        "titleZh": "行前教育记录表.docx",
        "departmentZh": "国际合作交流处",
        "fileType": "docx",
        "pageUrl": "https://intl.bjtu.edu.cn/cyxz/cgcj/index.htm",
        "directFileUrl": "https://intl.bjtu.edu.cn/docs/20200108100432841887.docx"
      },
      {
        "titleZh": "北京交通大学因公临时出国经费管理文件.pdf",
        "departmentZh": "北京交通大学",
        "fileType": "pdf",
        "pageUrl": "https://www.bjtu.edu.cn/docs/2024-05/d4ba9f2c00fa419c8d77c88c02d7dbcf.pdf",
        "directFileUrl": "https://www.bjtu.edu.cn/docs/2024-05/d4ba9f2c00fa419c8d77c88c02d7dbcf.pdf"
      }
    ]
  },
  {
    "schoolId": "cn-bj-bjut",
    "schoolNameZh": "北京工业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内信息门户审批 + 国际交流合作处因公出国（境）流程与表格下载",
    "internationalOfficeUrl": "https://international.bjut.edu.cn/",
    "summaryNoteZh": "已核验北京工业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公出国（境）申请流程与所需材料",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://international.bjut.edu.cn/ygcgj/ygcg_j_sqlc.htm"
      },
      {
        "titleZh": "北京工业大学因公出国（境）出访总结.docx",
        "departmentZh": "国际交流合作处",
        "fileType": "docx",
        "pageUrl": "https://international.bjut.edu.cn/info/1052/1246.htm",
        "directFileUrl": "https://international.bjut.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1870602992&wbfileid=553C9E28F287E52391CDEE0A49384EEC"
      },
      {
        "titleZh": "北京工业大学因公出国（境）情况回访记录表.pdf",
        "departmentZh": "国际交流合作处",
        "fileType": "pdf",
        "pageUrl": "https://international.bjut.edu.cn/info/1052/1247.htm",
        "directFileUrl": "https://international.bjut.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1870602992&wbfileid=879ED6F1DE5FCA1DFD1784361D3C878B"
      }
    ]
  },
  {
    "schoolId": "cn-bj-ustb",
    "schoolNameZh": "北京科技大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "北京科技大学服务网（h.ustb.edu.cn）外事系统线上申报 + 国际处线下核验领件",
    "onlineSystemLabel": "北京科技大学服务网（外事系统）",
    "onlineSystemUrl": "http://h.ustb.edu.cn/",
    "internationalOfficeUrl": "https://oice.ustb.edu.cn/ygcg/index.htm",
    "summaryNoteZh": "已核验北京科技大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "学生因公出国（境）线上申报系统操作流程.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://oice.ustb.edu.cn/ygcg/xsygcgj/cfsx_/index.htm",
        "directFileUrl": "https://oice.ustb.edu.cn/docs/2020-05/126525bfac77477796deaf1ceb090574.pdf"
      },
      {
        "titleZh": "教师因公出国（境）办理流程及申报材料清单.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://oice.ustb.edu.cn/ygcg/jsygcgj/bllc/index.htm",
        "directFileUrl": "https://oice.ustb.edu.cn/docs/2023-12/51c355a0343646659a50ad2f3dd8ad88.pdf"
      },
      {
        "titleZh": "北京科技大学学生因公出国（境）行前教育.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://oice.ustb.edu.cn/ygcg/xsygcgj/cfsx_/index.htm",
        "directFileUrl": "https://oice.ustb.edu.cn/docs/2020-05/47bc2a75a05546f59b5b9c68860c96ef.pdf"
      }
    ]
  },
  {
    "schoolId": "cn-bj-buct",
    "schoolNameZh": "北京化工大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际处信息平台/i北化服务门户线上申报 + 常用下载与事前公示",
    "onlineSystemLabel": "北京化工大学国际处信息平台入口",
    "onlineSystemUrl": "http://iecd.buct.edu.cn/2927/list.htm",
    "internationalOfficeUrl": "https://iecd.buct.edu.cn/main.htm",
    "graduateOfficeUrl": "https://graduate.buct.edu.cn/1400/list.htm",
    "summaryNoteZh": "已核验北京化工大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "教职工因公临时出访所需准备材料及要求.pdf",
        "departmentZh": "国际交流与合作处",
        "fileType": "pdf",
        "pageUrl": "https://iecd.buct.edu.cn/2869/list.htm",
        "directFileUrl": "https://iecd.buct.edu.cn/_upload/article/files/06/bc/3c8bad4f4376bddb8d6120438b8f/580b19e5-5afc-4cdf-a3c4-cebe4c7dd3ea.pdf"
      },
      {
        "titleZh": "学生因公临时出国（赴港澳）办理流程专栏",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://iecd.buct.edu.cn/xsyglscgwfgaw/list.htm"
      },
      {
        "titleZh": "研究生院学术交流与国际会议资助专栏",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://graduate.buct.edu.cn/1422/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-bj-bupt",
    "schoolNameZh": "北京邮电大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际处服务指南入口进入因公出国（境）任务申报系统线上申报",
    "internationalOfficeUrl": "https://io.bupt.edu.cn/",
    "summaryNoteZh": "已核验北京邮电大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "国际合作与交流处办事指南（因公出国任务申报与涉外报销指南）",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://io.bupt.edu.cn/fwzn/bszn.htm"
      },
      {
        "titleZh": "国际合作与交流处机构设置与师生派出负责科室",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://io.bupt.edu.cn/gywm/jgsz.htm"
      }
    ]
  },
  {
    "schoolId": "cn-bj-bjfu",
    "schoolNameZh": "北京林业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流系统申报/科研类因公临时出国审批流程 + 学生赴外交流一表通线上办理",
    "onlineSystemLabel": "北京林业大学国际交流与合作申报系统",
    "onlineSystemUrl": "http://internationalservice.bjfu.edu.cn/",
    "internationalOfficeUrl": "https://international.bjfu.edu.cn/",
    "graduateOfficeUrl": "https://graduate.bjfu.edu.cn/",
    "summaryNoteZh": "已核验北京林业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "北京林业大学学生赴外交流申请一表通使用说明.docx",
        "departmentZh": "国际交流与合作处",
        "fileType": "docx",
        "pageUrl": "https://international.bjfu.edu.cn/sytzgg/ef3890d010a34d04aad8053b9205f6fd.html",
        "directFileUrl": "https://international.bjfu.edu.cn/docs/2024-02/c1ebd094484840a384eea9324a49dc2f.docx"
      },
      {
        "titleZh": "因公出国（境）办事流程与相关下载专区",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://international.bjfu.edu.cn/ygcg/ygcgxgxz/index.html"
      }
    ]
  },
  {
    "schoolId": "cn-bj-cuc",
    "schoolNameZh": "中国传媒大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内办事门户（i.cuc.edu.cn）全线上审批 + 国际处下载专区出访须知与告知书",
    "onlineSystemLabel": "中国传媒大学线上办事门户（因公出访审批）",
    "onlineSystemUrl": "https://i.cuc.edu.cn/",
    "internationalOfficeUrl": "https://international.cuc.edu.cn/",
    "summaryNoteZh": "已核验中国传媒大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公出国（境）出访须知.pdf",
        "departmentZh": "国际交流与合作处",
        "fileType": "pdf",
        "pageUrl": "https://international.cuc.edu.cn/3196/list.htm",
        "directFileUrl": "https://international.cuc.edu.cn/_upload/article/files/ba/81/158174394124b83262bb1150baf2/cf778854-b378-4fea-bdc6-469ed9220a5b.pdf"
      },
      {
        "titleZh": "中国传媒大学因公出国（境）行前教育告知书.pdf",
        "departmentZh": "国际交流与合作处",
        "fileType": "pdf",
        "pageUrl": "https://international.cuc.edu.cn/3196/list.htm",
        "directFileUrl": "https://international.cuc.edu.cn/_upload/article/files/b6/dc/bccd02e04a649e514b3986ffb57e/05668191-2c30-4e9a-b650-9266ba1dbc51.pdf"
      },
      {
        "titleZh": "因公出境线上审批专栏",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://international.cuc.edu.cn/3094/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-bj-cufe",
    "schoolNameZh": "中央财经大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅（ehall.cufe.edu.cn）+ 国际合作处备案表/预算审批意见表及公示",
    "onlineSystemLabel": "中央财经大学网上办事大厅",
    "onlineSystemUrl": "https://ehall.cufe.edu.cn/v2/site/index",
    "internationalOfficeUrl": "http://int.cufe.edu.cn/",
    "graduateOfficeUrl": "http://gs.cufe.edu.cn/",
    "summaryNoteZh": "已核验中央财经大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公临时出国、赴港澳人员备案表.doc",
        "departmentZh": "国际合作处",
        "fileType": "doc",
        "pageUrl": "http://int.cufe.edu.cn/info/1052/1401.htm",
        "directFileUrl": "http://int.cufe.edu.cn/__local/B/1C/BA/C037F96B5224E9AE78CA82DA2E4_6C1836D6_A000.doc?e=.doc"
      },
      {
        "titleZh": "因公临时出国任务和预算审批意见表.doc",
        "departmentZh": "国际合作处",
        "fileType": "doc",
        "pageUrl": "http://int.cufe.edu.cn/info/1052/1401.htm",
        "directFileUrl": "http://int.cufe.edu.cn/__local/0/23/9B/3F680DBE2F011BB686933A6C6D3_3D055085_DC00.doc?e=.doc"
      },
      {
        "titleZh": "中央财经大学因公临时出国（境）流程说明.pdf",
        "departmentZh": "国际合作处",
        "fileType": "pdf",
        "pageUrl": "http://int.cufe.edu.cn/info/1052/1415.htm",
        "directFileUrl": "http://int.cufe.edu.cn/__local/F/4A/8C/8F4046547E79C05FC5E313E830D_F8602D85_AD6EA.pdf?e=.pdf"
      }
    ]
  },
  {
    "schoolId": "cn-bj-uibe",
    "schoolNameZh": "对外经济贸易大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作交流处因公出国（境）申报指南流程 + 申请表与出访总结下载",
    "internationalOfficeUrl": "https://international.uibe.edu.cn/",
    "summaryNoteZh": "已核验对外经济贸易大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公出国（境）申报指南（含因公出国、赴港澳流程）",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://international.uibe.edu.cn/ygcgj/sbzn/index.htm"
      },
      {
        "titleZh": "对外经济贸易大学因公出国（境）申请表（常用下载原页含 .xlsx）",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://international.uibe.edu.cn/ygcgj/cyxzn/a4736bcc618c4a3db1628678469ea519.htm"
      },
      {
        "titleZh": "出访总结模板.docx",
        "departmentZh": "国际合作交流处",
        "fileType": "docx",
        "pageUrl": "https://international.uibe.edu.cn/ygcgj/cyxzn/8e3f39fa6e7240ceb62765358e550332.htm",
        "directFileUrl": "https://international.uibe.edu.cn/docs/2025-07/0878e1a1e9c6498c9c354378c68f0082.docx"
      }
    ]
  },
  {
    "schoolId": "cn-bj-cupl",
    "schoolNameZh": "中国政法大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "“智慧法大”统一身份认证校内办事大厅及 WebVPN 内网在线办理",
    "onlineSystemLabel": "智慧法大（统一身份认证办事大厅）",
    "onlineSystemUrl": "https://ca.cupl.edu.cn/",
    "internationalOfficeUrl": "https://www.cupl.edu.cn/",
    "graduateOfficeUrl": "https://yjsy.cupl.edu.cn/",
    "summaryNoteZh": "已核验中国政法大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "智慧法大统一身份认证入口（外事系统与出国境申报）",
        "departmentZh": "信息门户 / 国际处",
        "fileType": "portal",
        "pageUrl": "https://ca.cupl.edu.cn/"
      },
      {
        "titleZh": "中国政法大学校外 WebVPN 入口（访问内网表格下载）",
        "departmentZh": "信息化建设办公室",
        "fileType": "portal",
        "pageUrl": "https://v.cupl.edu.cn/"
      }
    ]
  },
  {
    "schoolId": "cn-bj-ncepu",
    "schoolNameZh": "华北电力大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作处办事指南与成套材料清单下载 + 校内审核报批",
    "internationalOfficeUrl": "https://icd.ncepu.edu.cn/",
    "summaryNoteZh": "已核验华北电力大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "学生持因私护照赴境外（港澳）学术交流申请材料（北京校部）.doc",
        "departmentZh": "国际合作处",
        "fileType": "doc",
        "pageUrl": "https://icd.ncepu.edu.cn/ygcg%EF%BC%88j%EF%BC%89/xgxz/c5d5d756a7b84b75a4bf0959c7c7a585.htm",
        "directFileUrl": "https://icd.ncepu.edu.cn/docs/2026-06/e8373753da4343deb036d6e1c1d0309a.doc",
        "noteZh": "原页含学生预算审批意见表、任务情况表与日程安排"
      },
      {
        "titleZh": "教职工因公出国（赴港澳）申请表与成套材料清单.doc",
        "departmentZh": "国际合作处",
        "fileType": "doc",
        "pageUrl": "https://icd.ncepu.edu.cn/ygcg%EF%BC%88j%EF%BC%89/xgxz/a258983d6d3f46ad93f6d5784e249995.htm",
        "directFileUrl": "https://icd.ncepu.edu.cn/docs/2026-06/e2f312f9881048c192462c5c23c61731.doc"
      },
      {
        "titleZh": "国际合作处因公出国（境）办事指南与国际会议审批流程",
        "departmentZh": "国际合作处",
        "fileType": "portal",
        "pageUrl": "https://icd.ncepu.edu.cn/ygcg%EF%BC%88j%EF%BC%89/bszn/index.htm"
      }
    ]
  },
  {
    "schoolId": "cn-bj-cumtb",
    "schoolNameZh": "中国矿业大学（北京）",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内 OA 系统（因公出访申请）在线填报 + 国际处初审与学院 5 个工作日公示",
    "internationalOfficeUrl": "https://international.cumtb.edu.cn/",
    "summaryNoteZh": "已核验中国矿业大学（北京）官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公出国（境）手续办事指南与因公出访流程图（2026）.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://international.cumtb.edu.cn/cgcj/ygcg_j_sx.htm",
        "directFileUrl": "https://international.cumtb.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1385918509&wbfileid=1B976BF183109070863BBC4D6E586DDB"
      },
      {
        "titleZh": "中国矿业大学（北京）因公出访费用标准.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://international.cumtb.edu.cn/cgcj/ygcg_j_sx.htm",
        "directFileUrl": "https://international.cumtb.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1385918509&wbfileid=5043AC2ABE524F270603BBF299A8998C"
      }
    ]
  },
  {
    "schoolId": "cn-bj-cup",
    "schoolNameZh": "中国石油大学（北京）",
    "verifiedAt": "2026-12",
    "workflowModeZh": "E服务平台（sso.cup.edu.cn）在线申请 + 国际处学生申请表/承诺书下载",
    "onlineSystemLabel": "中国石油大学（北京）E服务统一认证平台",
    "onlineSystemUrl": "https://sso.cup.edu.cn/login",
    "internationalOfficeUrl": "https://www.cup.edu.cn/international/",
    "summaryNoteZh": "已核验中国石油大学（北京）官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "学生因公出国出境（含线上活动）申请表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://www.cup.edu.cn/international/cgcj/xscg/bszna/index.htm",
        "directFileUrl": "https://www.cup.edu.cn/international/docs/2022-05/2a0f815d8d2047a99c7ddae842b2b1d2.doc"
      },
      {
        "titleZh": "学生出国（境）交流学习资助管理实施办法（试行）.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://www.cup.edu.cn/international/ggfw/xzzq/xscgb/index.htm",
        "directFileUrl": "https://www.cup.edu.cn/international/docs/2026-01/13f5e2ce67c3479694a6e6a6e887a422.pdf"
      },
      {
        "titleZh": "教工出国（境）办事指南及报销手续",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://www.cup.edu.cn/international/cgcj/jgcg/bszn/index.htm"
      }
    ]
  },
  {
    "schoolId": "cn-bj-cugb",
    "schoolNameZh": "中国地质大学（北京）",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事工作服务系统线上填报审批 + 国际处下载中心操作手册与总结模板",
    "internationalOfficeUrl": "https://gjhzc.cugb.edu.cn/xzzx/ygcgj/",
    "summaryNoteZh": "已核验中国地质大学（北京）官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公出国（境）总结模板.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://gjhzc.cugb.edu.cn/c/2021-09-16/708499.shtml",
        "directFileUrl": "https://gjhzc.cugb.edu.cn/upload/resources/file/2021/09/16/144711.docx"
      },
      {
        "titleZh": "因公出国（境）审批系统操作手册与办理流程专栏",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://gjhzc.cugb.edu.cn/ygcgj/bllc/"
      }
    ]
  },
  {
    "schoolId": "cn-sh-ecust",
    "schoolNameZh": "华东理工大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作与交流处/研究生院表格与研究生综合管理系统协同审批（另设研究生参加国际高水平会议资助项目）",
    "onlineSystemLabel": "华东理工大学研究生综合管理系统",
    "onlineSystemUrl": "https://graduate.ecust.edu.cn/",
    "internationalOfficeUrl": "https://ice.ecust.edu.cn/",
    "graduateOfficeUrl": "https://gschool.ecust.edu.cn/",
    "summaryNoteZh": "已核验华东理工大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "华东理工大学因公出国经费审核表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://ice.ecust.edu.cn/abroad21-1.aspx",
        "directFileUrl": "https://ice.ecust.edu.cn/upload/file/20190612/20190612151737_1033.doc"
      },
      {
        "titleZh": "2027年资助研究生参加国际高水平会议和访学项目通知（原页含申请表压缩包）",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://gschool.ecust.edu.cn/2026/1106/c12714a195393/page.htm"
      },
      {
        "titleZh": "国际合作与交流处学生出国流程",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://ice.ecust.edu.cn/student93-1.aspx"
      }
    ]
  },
  {
    "schoolId": "cn-sh-dhu",
    "schoolNameZh": "东华大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "统一身份认证外事系统线上申报 + 国际合作处因公出国（境）任务审核与校内公示",
    "onlineSystemLabel": "东华大学外事系统（统一身份认证）",
    "onlineSystemUrl": "https://cas.dhu.edu.cn/identity/login?app=wzq_ico",
    "internationalOfficeUrl": "https://ico.dhu.edu.cn/",
    "graduateOfficeUrl": "https://gs.dhu.edu.cn/9635/list.htm",
    "summaryNoteZh": "已核验东华大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "东华大学教职工因公临时出国（境）管理办法.pdf",
        "departmentZh": "国际合作处 / 信息公开",
        "fileType": "pdf",
        "pageUrl": "https://ico.dhu.edu.cn/ygcgwfga/list.htm",
        "directFileUrl": "https://xxgk.dhu.edu.cn/_upload/article/files/db/3b/49965579454390ad67155d3c1e99/6f8291de-c105-4f63-8d47-913e78239c1b.pdf"
      },
      {
        "titleZh": "因公出国、赴港澳专栏与办理流程（含成员信息表 .xlsx）",
        "departmentZh": "国际合作处",
        "fileType": "portal",
        "pageUrl": "https://ico.dhu.edu.cn/2020/0217/c18525a237629/page.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sh-sufe",
    "schoolNameZh": "上海财经大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际（港澳台）事务平台线上申报 + 研究生院培养办高水平学术会议资助审批",
    "onlineSystemLabel": "上海财经大学国际（港澳台）事务平台",
    "onlineSystemUrl": "https://isys2.sufe.edu.cn/fa-sys/public/myForeignAffairs",
    "internationalOfficeUrl": "https://ieco.sufe.edu.cn/",
    "graduateOfficeUrl": "https://gs.sufe.edu.cn/Home/List/68",
    "summaryNoteZh": "已核验上海财经大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "研究生院国际学术交流管理文件.pdf",
        "departmentZh": "研究生院",
        "fileType": "pdf",
        "pageUrl": "https://gs.sufe.edu.cn/Home/Detail/5452",
        "directFileUrl": "https://gs.sufe.edu.cn/Service/UeditorDownload?name=upload/file/20170922/6364171887379818108110581.pdf"
      },
      {
        "titleZh": "国际处出国出境申报流程与国际会议办事指南",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://ieco.sufe.edu.cn/17836/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sh-shu",
    "schoolNameZh": "上海大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "统一身份认证（PIM流程平台 / 国际部OA / 研究生管理信息系统 GMIS）全线上报批",
    "onlineSystemLabel": "上海大学研究生管理信息系统（GMIS）",
    "onlineSystemUrl": "https://gmis.shu.edu.cn/gmis/",
    "internationalOfficeUrl": "https://global.shu.edu.cn/",
    "graduateOfficeUrl": "https://gs.shu.edu.cn/gjjl.htm",
    "summaryNoteZh": "已核验上海大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "上海大学 PIM 校内流程审批平台（出国境线上审批）",
        "departmentZh": "国际部 / 信息办",
        "fileType": "portal",
        "pageUrl": "https://pim.shu.edu.cn/"
      },
      {
        "titleZh": "上海大学研究生院国际交流与海外学习专项资金管理办法",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://xxgk.shu.edu.cn/info/1538/6219.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sh-shanghaitech",
    "schoolNameZh": "上海科技大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内 eGate 系统学生出国（境）备案与预算流程 + 按季度学生国际会议资助评审",
    "internationalOfficeUrl": "https://oaa.shanghaitech.edu.cn/4081/list.htm",
    "graduateOfficeUrl": "https://oaa.shanghaitech.edu.cn/zxsq/list.htm",
    "summaryNoteZh": "已核验上海科技大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "上海科技大学学生出国（境）申请注意事项.docx",
        "departmentZh": "教务处 / 研究生院",
        "fileType": "docx",
        "pageUrl": "https://oaa.shanghaitech.edu.cn/2025/0327/c4441a1108626/page.htm",
        "directFileUrl": "https://oaa.shanghaitech.edu.cn/_upload/article/files/50/4e/aef969714f5dbc4cf9aede544763/3b7417be-bb40-4713-bf7a-d43ff67d24cc.docx"
      },
      {
        "titleZh": "学生国际会议资助有关事项通知与出国（境）手续办理说明",
        "departmentZh": "教务处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "https://oaa.shanghaitech.edu.cn/2025/1106/c4107a1116623/page.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-suda",
    "schoolNameZh": "苏州大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "师生网上事务中心线上出国审批 + 国际合作交流处每月 1–25 日受理研究生国际学术会议资助",
    "onlineSystemLabel": "苏州大学师生网上事务中心（出国境申报）",
    "onlineSystemUrl": "https://my.suda.edu.cn/default/work/suda/dqygcgrysb/dqygcgselect.jsp",
    "internationalOfficeUrl": "https://international.suda.edu.cn/main.htm",
    "graduateOfficeUrl": "https://yjs.suda.edu.cn/8367/list.htm",
    "summaryNoteZh": "已核验苏州大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "苏州大学研究生参加国际学术会议资助申请表（2026年）.doc",
        "departmentZh": "国际合作交流处",
        "fileType": "doc",
        "pageUrl": "https://international.suda.edu.cn/a6/6d/c12523a697965/page.htm",
        "directFileUrl": "https://international.suda.edu.cn/_upload/article/files/bc/99/1612f8d747f79e5401647f29bdb2/edff2060-f840-4113-9c66-62fd504d08a3.doc"
      },
      {
        "titleZh": "研究生国际学术会议相关表格打包（每月 1–25 日受理）.zip",
        "departmentZh": "国际合作交流处",
        "fileType": "zip",
        "pageUrl": "https://international.suda.edu.cn/a6/6d/c12523a697965/page.htm",
        "directFileUrl": "https://international.suda.edu.cn/_upload/article/files/24/4f/45cba9cd4c42968629611d2cbd5a/3b141daa-99fe-4914-8c5b-18565a193be6.zip"
      },
      {
        "titleZh": "教职工因公短期出国（境）办理专栏",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://international.suda.edu.cn/37236/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-nuaa",
    "schoolNameZh": "南京航空航天大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事工作服务系统（ims.nuaa.edu.cn）线上填报审批 + 研究生院博士生国际学术交流基金资助",
    "onlineSystemLabel": "南京航空航天大学外事工作服务系统",
    "onlineSystemUrl": "http://ims.nuaa.edu.cn/",
    "internationalOfficeUrl": "http://ico.nuaa.edu.cn/94/list.htm",
    "graduateOfficeUrl": "https://www.graduate.nuaa.edu.cn/2118/list.htm",
    "summaryNoteZh": "已核验南京航空航天大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "归国报销手续附件模板.docx",
        "departmentZh": "国际合作处",
        "fileType": "docx",
        "pageUrl": "https://ico.nuaa.edu.cn/ggbxsx/list.htm",
        "directFileUrl": "https://ico.nuaa.edu.cn/_upload/article/files/05/2d/02ad83254e09818d1e8e4efb8952/debc6ecf-8507-46b9-93fe-980e30e89183.docx"
      },
      {
        "titleZh": "国际合作处出国出境申请须知与归国报销流程",
        "departmentZh": "国际合作处",
        "fileType": "portal",
        "pageUrl": "http://ico.nuaa.edu.cn/sqxz/list.htm"
      },
      {
        "titleZh": "博士生国际学术交流基金资助通知专栏",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://www.graduate.nuaa.edu.cn/2026/1013/c2145a414725/page.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-njust",
    "schoolNameZh": "南京理工大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "研究生管理信息系统/学校因公出国系统线上报批 + 研究生院分批次资助国际学术会议",
    "internationalOfficeUrl": "https://gjc.njust.edu.cn/7072/list.htm",
    "graduateOfficeUrl": "https://gs.njust.edu.cn/_t221/gjjl/list2.htm",
    "summaryNoteZh": "已核验南京理工大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "南京理工大学资助研究生出国（境）参加国际学术交流活动规定.pdf",
        "departmentZh": "研究生院",
        "fileType": "pdf",
        "pageUrl": "https://gs.njust.edu.cn/af/a5/c14688a372645/page.htm",
        "directFileUrl": "https://gs.njust.edu.cn/_upload/article/files/f0/5a/d92055cf44be8031979f133a9d93/bcdd8da4-135b-49c9-8b62-71570f9f5649.pdf"
      },
      {
        "titleZh": "南京理工大学研究生参加国际会议国（境）外生活补助标准.doc",
        "departmentZh": "研究生院",
        "fileType": "doc",
        "pageUrl": "https://gs.njust.edu.cn/af/a5/c14688a372645/page.htm",
        "directFileUrl": "https://gs.njust.edu.cn/_upload/article/files/f0/5a/d92055cf44be8031979f133a9d93/c34b90fc-583c-438f-addd-062afc2e99bb.doc"
      },
      {
        "titleZh": "2026年学校资助研究生出国（境）参加国际学术交流活动申报通知",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://gs.njust.edu.cn/af/a5/c14688a372645/page.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-cumt",
    "schoolNameZh": "中国矿业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "研究生培养管理信息系统国际学术会议资助备案 + 外事工作服务系统因公临时出国审批",
    "internationalOfficeUrl": "https://international.cumt.edu.cn/crjgl/list.htm",
    "graduateOfficeUrl": "https://gs.cumt.edu.cn/index/gjjl.htm",
    "summaryNoteZh": "已核验中国矿业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "研究生申请资助出国（境）参加国际学术会议操作指南（学生端）.pdf",
        "departmentZh": "研究生院",
        "fileType": "pdf",
        "pageUrl": "https://gs.cumt.edu.cn/info/1059/4220.htm",
        "directFileUrl": "https://gs.cumt.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1865961035&wbfileid=18008299"
      },
      {
        "titleZh": "中国矿业大学研究生出国（境）管理办法（原页附 PDF）",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://gs.cumt.edu.cn/info/1059/4350.htm"
      },
      {
        "titleZh": "中国矿业大学因公出国（境）管理规定（试行）",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://international.cumt.edu.cn/7b/9e/c6553a555934/page.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-hhu",
    "schoolNameZh": "河海大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "因公出国（境）审批管理系统（统一身份认证）线上申报 + 研究生院资助参加国际学术交流申请",
    "onlineSystemLabel": "河海大学外事系统（因公出国境）",
    "onlineSystemUrl": "http://authserver.hhu.edu.cn/authserver/login?service=http%3A%2F%2Fwsxt.hhu.edu.cn%2F",
    "internationalOfficeUrl": "https://gjhzc.hhu.edu.cn/",
    "graduateOfficeUrl": "https://gs.hhu.edu.cn/17268/list.htm",
    "summaryNoteZh": "已核验河海大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "河海大学资助研究生参加国际学术交流申请表.doc",
        "departmentZh": "研究生院",
        "fileType": "doc",
        "pageUrl": "https://gs.hhu.edu.cn/2012/0608/c17283a254733/page.htm",
        "directFileUrl": "https://gs.hhu.edu.cn/_upload/article/files/b4/16/0e1b00ba410ba30deac782249498/cf8a3f3c-4a09-4dd8-8200-76ed2edc5934.doc"
      },
      {
        "titleZh": "国际合作处因公出国（境）审批流程与国际会议申报",
        "departmentZh": "国际合作处",
        "fileType": "portal",
        "pageUrl": "https://gjhzc.hhu.edu.cn/16497/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-jiangnan",
    "schoolNameZh": "江南大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流合作处因公团组/学生出国交流表格提交审批 + 国际学术会议专项基金",
    "internationalOfficeUrl": "https://guojiaochu.jiangnan.edu.cn/pzyz/gjxshy.htm",
    "summaryNoteZh": "已核验江南大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "学生出国交流申请表格下载包.rar",
        "departmentZh": "国际交流合作处",
        "fileType": "rar",
        "pageUrl": "https://guojiaochu.jiangnan.edu.cn/xsjl/jlxmxx/cgjlsqcxybgxz.htm",
        "directFileUrl": "https://guojiaochu.jiangnan.edu.cn/__local/B/BD/B3/139736356E311AD1435ACBB58AD_2BA07C13_19552.rar?e=.rar"
      },
      {
        "titleZh": "因公团组出国办理指南与教师参加国际学术会议专项基金流程",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://guojiaochu.jiangnan.edu.cn/info/1091/2226.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-njau",
    "schoolNameZh": "南京农业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "教师因公出国（境）管理服务系统 / 学生信息门户线上申报 + 国际处与研究生院审批",
    "onlineSystemLabel": "南京农业大学因公出国（境）管理服务系统",
    "onlineSystemUrl": "http://cgj.njau.edu.cn/Main/LeftMenuT.do",
    "internationalOfficeUrl": "https://intl.njau.edu.cn/",
    "graduateOfficeUrl": "https://grasch.njau.edu.cn/pygz/gjjl.htm",
    "summaryNoteZh": "已核验南京农业大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "南京农业大学学生赴国（境）外交流学习相关表格与下载专区",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://intl.njau.edu.cn/cjlx/gzzdjxzzq.htm"
      },
      {
        "titleZh": "研究生国际学术交流基金通知专栏",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://grasch.njau.edu.cn/pygz/gjjl/tzgg/yjsgjxsjljj.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-njnu",
    "schoolNameZh": "南京师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅因公出国（境）申请系统线上流转审批 + 国际合作与交流处管理",
    "internationalOfficeUrl": "https://gjc.njnu.edu.cn/",
    "summaryNoteZh": "已核验南京师范大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "南京师范大学网上办事大厅因公出国（境）申请说明",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://www.njnu.edu.cn/info/1098/1798.htm"
      },
      {
        "titleZh": "国际合作与交流处因公出国（境）办理通知",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://gjc.njnu.edu.cn/info/1035/7494.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-njupt",
    "schoolNameZh": "南京邮电大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事管理系统（dice.njupt.edu.cn）全流程线上申报审批因公临时出国（境）",
    "onlineSystemLabel": "南京邮电大学外事管理系统",
    "onlineSystemUrl": "https://dice.njupt.edu.cn/fa-sys/public/home",
    "internationalOfficeUrl": "https://exchange.njupt.edu.cn/",
    "summaryNoteZh": "已核验南京邮电大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "因公临时出国（境）申请操作手册（2024.9版）",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://exchange.njupt.edu.cn/2024/0910/c7442a269573/page.htm"
      },
      {
        "titleZh": "国际交流合作处因公出国（境）办理须知与报批表附件页",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://exchange.njupt.edu.cn/7451/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-js-nuist",
    "schoolNameZh": "南京信息工程大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作与交流处归口审批因公临时出国（境）与学生交流资助 + 财务处经费预算审核",
    "internationalOfficeUrl": "https://ico.nuist.edu.cn/main.htm",
    "summaryNoteZh": "已核验南京信息工程大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "南京信息工程大学在校生出国（境）交流资助申请表.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://ico.nuist.edu.cn/5179/list.htm",
        "directFileUrl": "https://ico.nuist.edu.cn/_upload/article/files/af/e3/799037534298bd3318b9affd7bcf/c4dedcd2-f134-40d4-805e-2157143a0c54.docx"
      },
      {
        "titleZh": "财务处因公临时出国经费管理文件.pdf",
        "departmentZh": "财务处",
        "fileType": "pdf",
        "pageUrl": "https://ico.nuist.edu.cn/2025/0226/c5259a282542/page.htm",
        "directFileUrl": "https://cwc.nuist.edu.cn/__local/8/B6/81/115AE93384BC0BCC197A5633F6B_B8E4CBF5_F0F5E.pdf"
      },
      {
        "titleZh": "南京信息工程大学因公出国（境）审批管理办法（2025版）",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://ico.nuist.edu.cn/2025/0226/c5259a282542/page.htm"
      }
    ]
  },
  {
    "schoolId": "cn-ah-ahu",
    "schoolNameZh": "安徽大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作与交流处学术交流备案/因公出国审批 + 分学期学生海外交流学习资助",
    "internationalOfficeUrl": "https://gjc.ahu.edu.cn/",
    "summaryNoteZh": "已核验安徽大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "安徽大学学生海外交流学习资助管理办法（修订）.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://gjc.ahu.edu.cn/2026/0728/c10032a398152/page.htm",
        "directFileUrl": "http://www.ahu.edu.cn/_upload/article/files/56/a1/6997338d4b0e86823108b05dc6e0/42443207-ba5b-42c2-a971-3462dc80f4a4.pdf"
      },
      {
        "titleZh": "国际合作与交流处办事指南与下载专区（因公出国/学术交流备案）",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://gjc.ahu.edu.cn/9996/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-ah-hfut",
    "schoolNameZh": "合肥工业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事工作服务系统线上审批教职工因公出国 + 学生短期出国校内申请备案表",
    "onlineSystemLabel": "合肥工业大学外事系统",
    "onlineSystemUrl": "http://ims.hfut.edu.cn/HFUTHome.aspx",
    "internationalOfficeUrl": "http://international.hfut.edu.cn/sy.htm",
    "graduateOfficeUrl": "http://yjsy.hfut.edu.cn/",
    "summaryNoteZh": "已核验合肥工业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "合肥工业大学学生短期出国校内申请备案表.doc",
        "departmentZh": "国际交流与合作处",
        "fileType": "doc",
        "pageUrl": "http://international.hfut.edu.cn/info/1151/2962.htm",
        "directFileUrl": "http://international.hfut.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1684262971&wbfileid=14814269"
      },
      {
        "titleZh": "国际交流与合作处出国出境下载列表与教职工办理流程",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "http://international.hfut.edu.cn/cgcj/xzlb.htm"
      }
    ]
  },
  {
    "schoolId": "cn-fj-fzu",
    "schoolNameZh": "福州大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "对外合作与交流处成套申请材料清单与表格下载 + 国际学术交流基金专项资助",
    "internationalOfficeUrl": "https://oce.fzu.edu.cn/ygcj/ygcgjfga.htm",
    "graduateOfficeUrl": "https://yjsy.fzu.edu.cn/zhgl/gpcglx.htm",
    "summaryNoteZh": "已核验福州大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "学生出国或赴港澳申请材料清单及相关表格（2026年12月更新）.zip",
        "departmentZh": "对外合作与交流处",
        "fileType": "zip",
        "pageUrl": "https://oce.fzu.edu.cn/info/1017/4737.htm",
        "directFileUrl": "https://oce.fzu.edu.cn/xueshengchuguohuofugangaoshenqingcailiaoqingdanjixiangguanbiaoge-zhizhibanyudianzibanjunxutigong2026nian12yue8rigengxin2.zip"
      },
      {
        "titleZh": "（因公出国或赴港澳）参会申请材料指南（2026年更新）.docx",
        "departmentZh": "对外合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://oce.fzu.edu.cn/info/1017/4737.htm",
        "directFileUrl": "https://oce.fzu.edu.cn/yingongchuguohuofugangaocanhuishenqingcailiaozhinan2026nian6yue11rigengxin.docx"
      },
      {
        "titleZh": "福州大学国际及台港澳学术交流基金专项资助申报通知",
        "departmentZh": "对外合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://oce.fzu.edu.cn/info/1016/7958.htm"
      }
    ]
  },
  {
    "schoolId": "cn-jx-ncu",
    "schoolNameZh": "南昌大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流处与研究生院协同审核学生/研究生出国（境）交流项目备案及因公出国手续",
    "internationalOfficeUrl": "https://gjc.ncu.edu.cn/",
    "graduateOfficeUrl": "https://yjsy.ncu.edu.cn/",
    "summaryNoteZh": "已核验南昌大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "南昌大学学生出国（境）交流项目备案审批表.docx",
        "departmentZh": "国际交流处 · 出国境表格",
        "fileType": "docx",
        "pageUrl": "http://gjc.ncu.edu.cn/cgjjl/gggs/index.htm",
        "directFileUrl": "http://gjc.ncu.edu.cn/docs/2025-10/271770c044314618b027ccfb02e88101.docx",
        "noteZh": "本硕博学生赴国（境）外交流/参会备案核心原表"
      },
      {
        "titleZh": "南昌大学在校研究生出国（境）交流学习申请表.docx",
        "departmentZh": "国际交流处 · 出国境表格",
        "fileType": "docx",
        "pageUrl": "http://gjc.ncu.edu.cn/cgjjl/gggs/index.htm",
        "directFileUrl": "http://gjc.ncu.edu.cn/docs/2025-10/86c30f17dad94b2bb57df9305c9ef289.docx",
        "noteZh": "研究生赴国（境）外学术交流与参会申请原表"
      },
      {
        "titleZh": "南昌大学国际交流处相关下载中心",
        "departmentZh": "国际交流处",
        "fileType": "portal",
        "pageUrl": "https://gjc.ncu.edu.cn/xzzx/index.htm"
      }
    ]
  },
  {
    "schoolId": "cn-jx-jxufe",
    "schoolNameZh": "江西财经大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作与交流处分类审批（学术会议类填写 I-300 审批表）+ 校内 OA 公示与批件办理",
    "internationalOfficeUrl": "https://oec.jxufe.edu.cn/",
    "summaryNoteZh": "已核验江西财经大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "江西财经大学出国（境）申请审批表—学术会议类（I-300）.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://oec.jxufe.edu.cn/news-show-3209.html",
        "directFileUrl": "https://oec.jxufe.edu.cn/uploadfile/112/Attachment/dfa3bee1eb.pdf"
      },
      {
        "titleZh": "短期因公出国（境）申请材料与流程通知",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "http://oec.jxufe.edu.cn/news-show-2574.html"
      },
      {
        "titleZh": "国际合作与交流处下载中心",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://oec.jxufe.edu.cn/news-list-xiaezaihzhongjxinm.html"
      }
    ]
  },
  {
    "schoolId": "cn-jx-ecjtu",
    "schoolNameZh": "华东交通大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作交流处外事综合科归口审批因公临时出国（境）任务 + 学生国际交流奖学金申请",
    "internationalOfficeUrl": "https://gjc.ecjtu.edu.cn/",
    "summaryNoteZh": "已核验华东交通大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "华东交通大学因公临时出国（境）任务申请表.doc",
        "departmentZh": "国际合作交流处",
        "fileType": "doc",
        "pageUrl": "https://gjc.ecjtu.edu.cn/cgcj/gwsxbl.htm",
        "directFileUrl": "https://gjc.ecjtu.edu.cn/__local/E/32/1A/BCC90310212697B008730421F3B_FBB9A9CD_B000.doc?e=.doc"
      },
      {
        "titleZh": "华东交通大学学生国际交流奖学金申请表（A表）.doc",
        "departmentZh": "国际合作交流处",
        "fileType": "doc",
        "pageUrl": "https://gjc.ecjtu.edu.cn/cgcj/gwsxbl.htm",
        "directFileUrl": "https://gjc.ecjtu.edu.cn/__local/D/7D/FE/E3A3E003661790D62AAFCF8EB14_E0E12255_9200.doc?e=.doc"
      },
      {
        "titleZh": "国际合作交流处公务手续办理与管理规定",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://gjc.ecjtu.edu.cn/zynr/glgd.htm"
      }
    ]
  },
  {
    "schoolId": "cn-zj-hdu",
    "schoolNameZh": "杭州电子科技大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流合作处（港澳台办）统筹学生出国（境）与因公出访审批 + 研究生院协同管理",
    "internationalOfficeUrl": "http://foreign.hdu.edu.cn/main.htm",
    "graduateOfficeUrl": "https://grs.hdu.edu.cn/",
    "summaryNoteZh": "已核验杭州电子科技大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "杭州电子科技大学国际交流合作处学生出国（境）专栏",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "http://foreign.hdu.edu.cn/xscgwjw/list.htm"
      },
      {
        "titleZh": "研究生院研究生培养与境外交流通知专栏",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://grs.hdu.edu.cn/yjsgz/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-zj-zjut",
    "schoolNameZh": "浙江工业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "研究生系统报备 + 国际交流与合作处短期出访申请备案 + 研究生国际化培养专项（瀚海计划）",
    "internationalOfficeUrl": "http://www.wsc.zjut.edu.cn/",
    "graduateOfficeUrl": "http://www.gs.zjut.edu.cn/",
    "summaryNoteZh": "已核验浙江工业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "浙江工业大学研究生“瀚海计划”报销流程说明.docx",
        "departmentZh": "研究生院 / 学院专栏",
        "fileType": "docx",
        "pageUrl": "http://www.wsc.zjut.edu.cn/2633/list.htm",
        "directFileUrl": "https://cs.zjut.edu.cn/ueditor/jsp/upload/file/20261014/1791945215383075641.docx"
      },
      {
        "titleZh": "国际化培养专项项目管理办法（浙工大〔2022〕24号）.pdf",
        "departmentZh": "国际交流与合作处",
        "fileType": "pdf",
        "pageUrl": "http://www.wsc.zjut.edu.cn/2626/list.htm",
        "directFileUrl": "https://cs.zjut.edu.cn/ueditor/jsp/upload/file/20250919/1758269788705090754.pdf"
      },
      {
        "titleZh": "国际交流与合作处因公出国（境）下载专区",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "http://www.wsc.zjut.edu.cn/2633/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-zj-nbu",
    "schoolNameZh": "宁波大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "宁波大学网上办事大厅（ehall）线上申报审核因公出国（境）及学生出国（境）学习项目",
    "onlineSystemLabel": "宁波大学网上办事大厅（因公出国境/学生出国审批）",
    "onlineSystemUrl": "https://ehall.nbu.edu.cn/new/index.html",
    "internationalOfficeUrl": "https://wsc.nbu.edu.cn/",
    "graduateOfficeUrl": "https://graduate.nbu.edu.cn/",
    "summaryNoteZh": "已核验宁波大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "宁波大学因公出国流程详版.docx",
        "departmentZh": "国际交流学院 / 国际处",
        "fileType": "docx",
        "pageUrl": "https://wsc.nbu.edu.cn/info/1042/2684.htm",
        "directFileUrl": "https://wsc.nbu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1653148510&wbfileid=95C8CB0CD4F355E9A9FB7EE16F2EBEC8"
      },
      {
        "titleZh": "学生海外学习申请流程与教师出国办事流程",
        "departmentZh": "国际处",
        "fileType": "portal",
        "pageUrl": "https://wsc.nbu.edu.cn/hwxx/sqlc.htm"
      }
    ]
  },
  {
    "schoolId": "cn-zj-westlake",
    "schoolNameZh": "西湖大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内一网通办（one.westlake.edu.cn InfoPlus 因公临时出国境表单）全线上审批",
    "onlineSystemLabel": "西湖大学一网通办因公临时出国（境）申请表单",
    "onlineSystemUrl": "https://one.westlake.edu.cn/infoplus/form/YGLSCGJ/start",
    "internationalOfficeUrl": "https://international.westlake.edu.cn/",
    "summaryNoteZh": "已核验西湖大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "西湖大学国际事务部 Faculty/Staff Portal（因公出访与国际会议入口）",
        "departmentZh": "国际事务部",
        "fileType": "portal",
        "pageUrl": "https://international.westlake.edu.cn/FacultyStaffPortal/"
      },
      {
        "titleZh": "西湖大学学生国际交流与 Study Abroad 指南",
        "departmentZh": "国际事务部",
        "fileType": "portal",
        "pageUrl": "https://international.westlake.edu.cn/study_abroad/"
      }
    ]
  },
  {
    "schoolId": "cn-ha-zzu",
    "schoolNameZh": "郑州大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "导师推荐 + 学院审核公示 + 国际交流与合作处复审及出境备案",
    "internationalOfficeUrl": "https://www5.zzu.edu.cn/",
    "graduateOfficeUrl": "https://gs.zzu.edu.cn/",
    "summaryNoteZh": "已核验郑州大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "郑州大学师生参加国际学术会议资助审批表.doc",
        "departmentZh": "国际交流与合作处",
        "fileType": "doc",
        "pageUrl": "https://www7.zzu.edu.cn/etaa/info/1036/1103.htm",
        "directFileUrl": "https://www5.zzu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1329666317&wbfileid=15019066"
      },
      {
        "titleZh": "研究生院因公临时出国经费管理办法",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://gs.zzu.edu.cn/info/1074/13040.htm"
      }
    ]
  },
  {
    "schoolId": "cn-ha-henu",
    "schoolNameZh": "河南大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅 / 教师出国（境）系统线上填报审批与公示 + 国际处下载中心表格",
    "onlineSystemLabel": "河南大学网上办事大厅（因公出国境流程）",
    "onlineSystemUrl": "https://ehall.henu.edu.cn/",
    "internationalOfficeUrl": "https://iao.henu.edu.cn/",
    "graduateOfficeUrl": "https://grs.henu.edu.cn/",
    "summaryNoteZh": "已核验河南大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "国际合作与交流处出国（境）办理与国际会议下载中心",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://iao.henu.edu.cn/zw/xzzx1/gjhy.htm"
      },
      {
        "titleZh": "河南大学教师出国（境）业务系统入口",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://ims.henu.edu.cn/Main/LeftMenuT.do"
      }
    ]
  },
  {
    "schoolId": "cn-hb-cug",
    "schoolNameZh": "中国地质大学（武汉）",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作处因公临时出国网报与审核 + 研究生院国际学术会议系统填报及报销",
    "internationalOfficeUrl": "https://gjhzc.cug.edu.cn/",
    "graduateOfficeUrl": "https://graduate.cug.edu.cn/",
    "summaryNoteZh": "已核验中国地质大学（武汉）官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "2026 因公出国相关材料表格成套模板.rar",
        "departmentZh": "国际合作处",
        "fileType": "rar",
        "pageUrl": "https://gjhzc.cug.edu.cn/info/1070/4845.htm",
        "directFileUrl": "https://gjhzc.cug.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=2142126587&wbfileid=01CA7274842F54336DC62F625C89C1F4"
      },
      {
        "titleZh": "研究生院国际会议与联培报销单填写说明.pdf",
        "departmentZh": "研究生院",
        "fileType": "pdf",
        "pageUrl": "https://graduate.cug.edu.cn/",
        "directFileUrl": "https://graduate.cug.edu.cn/__local/4/9F/CC/072EC2A78E6719DB08F6148B119_7B3A61E0_9E04E.pdf"
      },
      {
        "titleZh": "国际合作处因公出国办理流程",
        "departmentZh": "国际合作处",
        "fileType": "portal",
        "pageUrl": "https://gjhzc.cug.edu.cn/ygcg/bllc.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hb-whut",
    "schoolNameZh": "武汉理工大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "下载审批表与资助申请表 -> 导师及学院审核 -> 研究生院/国际交流与合作处审批",
    "internationalOfficeUrl": "http://gjc.whut.edu.cn/bsdt/xgxz/201606/t20160614_1284751.shtml",
    "graduateOfficeUrl": "http://gd.whut.edu.cn/zhgl/gzzd/xxwj/py/202007/t20200721_451892.shtml",
    "summaryNoteZh": "已核验武汉理工大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "学生办理因公临时出国、赴港澳申请相关文档下载页",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "http://gjc.whut.edu.cn/bsdt/xgxz/201410/t20141028_1284749.shtml"
      },
      {
        "titleZh": "武汉理工大学研究生国际学术交流资助申请表（学生用）",
        "departmentZh": "研究生院 / 学院专栏",
        "fileType": "portal",
        "pageUrl": "http://sfl.whut.edu.cn/yjsjy/xgxz/202311/t20231128_971780.shtml"
      },
      {
        "titleZh": "教职工因公临时出国、赴港澳申请相关文档下载页",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "http://gjc.whut.edu.cn/bsdt/xgxz/201606/t20160614_1284751.shtml"
      }
    ]
  },
  {
    "schoolId": "cn-hb-hzau",
    "schoolNameZh": "华中农业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "教职工因公临时出国管理信息系统 / 学生出国境管理信息平台线上申报审批",
    "onlineSystemLabel": "华中农业大学学生出国境管理信息平台",
    "onlineSystemUrl": "https://global.hzau.edu.cn/studentAbroad/index",
    "internationalOfficeUrl": "https://fao.hzau.edu.cn/",
    "graduateOfficeUrl": "https://yjs.hzau.edu.cn/",
    "summaryNoteZh": "已核验华中农业大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "国际合作与交流部因公出访常用下载专区",
        "departmentZh": "国际合作与交流部",
        "fileType": "portal",
        "pageUrl": "https://fao.hzau.edu.cn/cyx/ygcf.htm"
      },
      {
        "titleZh": "教职工因公临时出国（境）管理信息系统操作说明与国际会议申报流程",
        "departmentZh": "国际合作与交流部",
        "fileType": "portal",
        "pageUrl": "https://fao.hzau.edu.cn/gjh/slc.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hb-ccnu",
    "schoolNameZh": "华中师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作部因公出国提前 1.5–2 个月申报 + 研究生院国际会议资助审批表审批",
    "internationalOfficeUrl": "https://iec.ccnu.edu.cn/",
    "graduateOfficeUrl": "https://gs.ccnu.edu.cn/jgjj/zlxzzx/pygz.htm",
    "summaryNoteZh": "已核验华中师范大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "华中师范大学研究生申请国际会议资助审批表.doc",
        "departmentZh": "研究生院",
        "fileType": "doc",
        "pageUrl": "https://gs.ccnu.edu.cn/jgjj/zlxzzx/pygz.htm",
        "directFileUrl": "https://gs.ccnu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1925099496&wbfileid=987153F711CF9A4DDF273864E08A8C8B"
      },
      {
        "titleZh": "国际合作部因公出国相关下载与办理时限规定",
        "departmentZh": "国际合作部",
        "fileType": "portal",
        "pageUrl": "https://iec.ccnu.edu.cn/ygcg/xgxz/1.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hb-zuel",
    "schoolNameZh": "中南财经政法大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "参会前学院党委与国际交流部审批 + 参会后凭导师签字资助申请表与证明报销",
    "internationalOfficeUrl": "https://gjc.zuel.edu.cn/",
    "graduateOfficeUrl": "https://yjsy.zuel.edu.cn/mainm.htm",
    "summaryNoteZh": "已核验中南财经政法大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "国际教育学院下载中心（含出国境审批表）",
        "departmentZh": "国际交流部 / 国际教育学院",
        "fileType": "portal",
        "pageUrl": "https://ies.zuel.edu.cn/12583/list.htm"
      },
      {
        "titleZh": "研究生参加学术会议资助管理办法及审批流程说明",
        "departmentZh": "研究生院 / 学院专栏",
        "fileType": "portal",
        "pageUrl": "https://kjxy.zuel.edu.cn/2024/1021/c16202a430414/page.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hn-hunnu",
    "schoolNameZh": "湖南师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内 OA/外事审批 + 研究生院高水平国际会议资助项目申报公示",
    "internationalOfficeUrl": "https://oiec.hunnu.edu.cn/",
    "graduateOfficeUrl": "https://yjsy.hunnu.edu.cn/gjjl/gspgjhy.htm",
    "summaryNoteZh": "已核验湖南师范大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "湖南师范大学研究生高水平国际学术会议资助项目选派流程.pdf",
        "departmentZh": "研究生院",
        "fileType": "pdf",
        "pageUrl": "https://yjsy.hunnu.edu.cn/gjjl/gspgjhy.htm",
        "directFileUrl": "https://yjsy.hunnu.edu.cn/__local/1/BA/56/9F217173024A19F3E71313CA262_EBE71EFB_1C007.pdf"
      },
      {
        "titleZh": "国际交流合作处因公出国境文件下载与手续办理",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://oiec.hunnu.edu.cn/ygcgj/wjxz.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hn-xtu",
    "schoolNameZh": "湘潭大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流处归口因公出国（境）审批，研究生填报《研究生申请出国（境）审批表》分级审批",
    "internationalOfficeUrl": "https://gjjlc.xtu.edu.cn/",
    "summaryNoteZh": "已核验湘潭大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "国际交流处因公出国（境）手续办理与文件下载",
        "departmentZh": "国际交流处",
        "fileType": "portal",
        "pageUrl": "https://gjjlc.xtu.edu.cn/cgcj/xzxg.htm"
      },
      {
        "titleZh": "湘潭大学研究生申请出国（境）审批表原页",
        "departmentZh": "研究生院 / 学院专栏",
        "fileType": "portal",
        "pageUrl": "https://business.xtu.edu.cn/index.jsp?cc=mf&cd=news&newsclass=zlxz_mf&ac=view&id=5283"
      }
    ]
  },
  {
    "schoolId": "cn-gd-jnu",
    "schoolNameZh": "暨南大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流合作处因公出访分类申办（教职工短期出国、学生任务报备及线上境外会议申办）",
    "internationalOfficeUrl": "https://wsc.jnu.edu.cn/",
    "summaryNoteZh": "已核验暨南大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "暨南大学教职工因公临时出国审批表.doc",
        "departmentZh": "国际交流合作处",
        "fileType": "doc",
        "pageUrl": "https://wsc.jnu.edu.cn/23465/list.htm",
        "directFileUrl": "https://wxy.jnu.edu.cn/_upload/article/files/be/6d/05afd4714ddda6cc1151e10052e0/95d1bddc-b93c-45d6-89aa-f97cfbf85e0a.doc"
      },
      {
        "titleZh": "国际交流合作处因公出访申报指南（含2026短期出国与线上会议程序）",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://wsc.jnu.edu.cn/23465/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-gd-scnu",
    "schoolNameZh": "华南师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "综合服务平台/外事服务系统线上提交（导师 -> 学院 -> 研究生院 -> 国际交流合作处审批）",
    "internationalOfficeUrl": "https://io.scnu.edu.cn/",
    "summaryNoteZh": "已核验华南师范大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "学生因公临时出国（境）申请及总结流程（2026更新）",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "http://io.scnu.edu.cn/a/20260805/1964.html"
      },
      {
        "titleZh": "因公出访办事流程与国际会议申报流程",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://io.scnu.edu.cn/yingongchufang/banshiliucheng/"
      }
    ]
  },
  {
    "schoolId": "cn-gd-scau",
    "schoolNameZh": "华南农业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流处统一归口管理因公临时出国（境）材料申报与学生境外交流基金资助",
    "internationalOfficeUrl": "https://fao.scau.edu.cn/4653/list.htm",
    "summaryNoteZh": "已核验华南农业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "华南农业大学因公临时出访申请材料包.rar",
        "departmentZh": "国际交流处",
        "fileType": "rar",
        "pageUrl": "https://fao.scau.edu.cn/4695/list.htm",
        "directFileUrl": "https://fao.scau.edu.cn/_upload/article/files/95/d9/e080994d4357930fab338d978ea6/b1daa44d-3302-4e76-8c90-8b68814d1e0b.rar"
      },
      {
        "titleZh": "国际交流处学生项目申请流程与国际会议专栏",
        "departmentZh": "国际交流处",
        "fileType": "portal",
        "pageUrl": "https://fao.scau.edu.cn/xsxmsqlc/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-gd-szu",
    "schoolNameZh": "深圳大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "OA 系统提前提交因公出国（境）报批 + 学生项目申报系统申请“学术启航奖学金”国际会议资助",
    "onlineSystemLabel": "深圳大学学生项目申报系统（学术会议资助）",
    "onlineSystemUrl": "https://szupu.szu.edu.cn/fa/project/115",
    "internationalOfficeUrl": "https://io.szu.edu.cn/business/go-abroad",
    "summaryNoteZh": "已核验深圳大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "深圳大学“学术启航奖学金”（学术会议类）资助通知与申请指引",
        "departmentZh": "国际交流与合作部",
        "fileType": "portal",
        "pageUrl": "https://io.szu.edu.cn/study-abroad/study-funding/386.html"
      },
      {
        "titleZh": "国际交流与合作部因公出国（境）业务与报批流程",
        "departmentZh": "国际交流与合作部",
        "fileType": "portal",
        "pageUrl": "https://io.szu.edu.cn/business/go-abroad"
      }
    ]
  },
  {
    "schoolId": "cn-gd-sustech",
    "schoolNameZh": "南方科技大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "教职工通过外事信息系统（ws.sustech.edu.cn）线上审批；学生经境外交流信息平台申报并提交声明",
    "onlineSystemLabel": "南方科技大学外事信息系统（CAS 认证）",
    "onlineSystemUrl": "https://ws.sustech.edu.cn/",
    "internationalOfficeUrl": "https://global.sustech.edu.cn/",
    "graduateOfficeUrl": "https://gs.sustech.edu.cn/",
    "summaryNoteZh": "已核验南方科技大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "南方科技大学境外交流学生声明.pdf",
        "departmentZh": "学生事务中心 / 国际合作部",
        "fileType": "pdf",
        "pageUrl": "https://sscsop.sustech.edu.cn/2023/1108/c1118a7355/page.htm",
        "directFileUrl": "https://sscsop.sustech.edu.cn/_upload/article/files/1a/90/3972fe744cbab5452666bfff44c5/4baca69f-b06e-45a8-9a04-84ef186220e9.pdf"
      },
      {
        "titleZh": "海外学习/交流报告格式模板.docx",
        "departmentZh": "学生事务中心",
        "fileType": "docx",
        "pageUrl": "https://sscsop.sustech.edu.cn/2023/1108/c1118a7355/page.htm",
        "directFileUrl": "https://sscsop.sustech.edu.cn/_upload/article/files/1a/90/3972fe744cbab5452666bfff44c5/a4d9fb12-77e3-4d92-932e-fcde019e2375.docx"
      }
    ]
  },
  {
    "schoolId": "cn-gd-gzhu",
    "schoolNameZh": "广州大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流合作处归口因公临时出国（境）与国际会议审批；研究生境外交流资助由学院与研究生院评审",
    "internationalOfficeUrl": "http://wsc.gzhu.edu.cn/",
    "summaryNoteZh": "已核验广州大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "广州大学因公临时出国（境）访问规定.doc",
        "departmentZh": "国际交流合作处",
        "fileType": "doc",
        "pageUrl": "http://wsc.gzhu.edu.cn/zcfg.htm",
        "directFileUrl": "http://wsc.gzhu.edu.cn/__local/2/C0/96/CEF8B26FB34CB7E36FB16A6C764_0C6974B9_E600.doc?e=.doc"
      },
      {
        "titleZh": "国际交流合作处国际会议专栏与文件下载",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://wsc.gzhu.edu.cn/xmyyw/gjhy.htm"
      }
    ]
  },
  {
    "schoolId": "cn-gd-gdut",
    "schoolNameZh": "广东工业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅（e.gdut.edu.cn）线上因公出国（境）审批 + 研究生院离校手续办理单",
    "onlineSystemLabel": "广东工业大学网上办事大厅",
    "onlineSystemUrl": "https://e.gdut.edu.cn/",
    "internationalOfficeUrl": "https://nic.gdut.edu.cn/wlaqyyyb/wsbsdt.htm",
    "graduateOfficeUrl": "https://yjs.gdut.edu.cn/pygz/gjjl.htm",
    "summaryNoteZh": "已核验广东工业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "广东工业大学出国（境）研究生离校手续办理单.docx",
        "departmentZh": "研究生院",
        "fileType": "docx",
        "pageUrl": "https://yjs.gdut.edu.cn/info/1113/2506.htm",
        "directFileUrl": "https://yjs.gdut.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=2134851561&wbfileid=17592879"
      },
      {
        "titleZh": "研究生院国际交流与专项资助通知专栏",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://yjs.gdut.edu.cn/pygz/gjjl.htm"
      }
    ]
  },
  {
    "schoolId": "cn-gx-gxu",
    "schoolNameZh": "广西大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作与交流处学生出境表格审批（导师/学院/研院/国合处）+ 研究生院高水平国际会议资助",
    "internationalOfficeUrl": "https://gjjl.gxu.edu.cn/",
    "summaryNoteZh": "已核验广西大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "广西大学研究生出国申请表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://gjjl.gxu.edu.cn/info/1017/2373.htm",
        "directFileUrl": "https://gjjl.gxu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1692565276&wbfileid=17918643"
      },
      {
        "titleZh": "国际合作与交流处学生出境表格下载专区与高水平会议资助通知",
        "departmentZh": "国际处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "https://gjjl.gxu.edu.cn/xscj/bgxz.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hi-hainanu",
    "schoolNameZh": "海南大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "新版学生出国（境）申请系统线上全流程审批（含国际学术会议）；教职工经 OA 与国际交流平台报批",
    "internationalOfficeUrl": "https://global.hainanu.edu.cn/",
    "summaryNoteZh": "已核验海南大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "海南大学因公出国（境）审批表.doc",
        "departmentZh": "国际合作交流处",
        "fileType": "doc",
        "pageUrl": "https://global.hainanu.edu.cn/ygcg/xzzq.htm",
        "directFileUrl": "https://global.hainanu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1640731783&wbfileid=DC7C84CB6A13FBCBE0EBA607554BB82B"
      },
      {
        "titleZh": "新版学生出国（境）申请系统上线通知与教职工申办指南",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://global.hainanu.edu.cn/info/1011/12585.htm"
      }
    ]
  },
  {
    "schoolId": "cn-cq-swu",
    "schoolNameZh": "西南大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "因公临时出国（境）年度计划申报 + 国际合作与交流处归口审批公示 + 研究生国际学术交流资助",
    "internationalOfficeUrl": "https://gjc.swu.edu.cn/",
    "summaryNoteZh": "已核验西南大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "西南大学研究生国际学术交流资助实施办法",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://yjsyygb.swu.edu.cn/info/1017/6353.htm"
      },
      {
        "titleZh": "国际合作与交流处因公出国及涉外会议报批指引",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://gjc.swu.edu.cn/bmjj/gzzz.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sc-swjtu",
    "schoolNameZh": "西南交通大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事管理系统提前申请备案及奖学金资助 + 研究生院国际学术会议专项资助",
    "internationalOfficeUrl": "https://fad.swjtu.edu.cn/sy.htm",
    "graduateOfficeUrl": "https://gsnews.swjtu.edu.cn/xzzx/gjjl.htm",
    "summaryNoteZh": "已核验西南交通大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "西南交通大学国际会议申报流程（试行）.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://fad.swjtu.edu.cn/sy.htm",
        "directFileUrl": "https://fad.swjtu.edu.cn/xinanjiaotongdaxueguojihuiyishenbaoliuchengshixing.pdf"
      },
      {
        "titleZh": "学生出国（境）交流经费资助申报通知与研究生院国际交流下载中心",
        "departmentZh": "国际处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "https://fad.swjtu.edu.cn/info/1041/23162.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sc-swufe",
    "schoolNameZh": "西南财经大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际合作与交流处因公出国（境）与国际会议预报制度；学生经交流生平台在线申请",
    "onlineSystemLabel": "西南财经大学出国（境）项目及交流生平台",
    "onlineSystemUrl": "https://global.swufe.edu.cn/",
    "internationalOfficeUrl": "https://oiec.swufe.edu.cn/",
    "summaryNoteZh": "已核验西南财经大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "西南财经大学国际会议计划表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://oiec.swufe.edu.cn/hwjl/gjhy.htm",
        "directFileUrl": "https://oiec.swufe.edu.cn/conferenceplan.doc"
      },
      {
        "titleZh": "国际会议管理规定与申报流程图",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://oiec.swufe.edu.cn/info/1059/1252.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sc-cdut",
    "schoolNameZh": "成都理工大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "“砚湖易办”校内统一门户与国际交流合作处因公出国事前审批 + 财务报销核查",
    "onlineSystemLabel": "成都理工大学“砚湖易办”网上办事大厅",
    "onlineSystemUrl": "https://bsdt.cdut.edu.cn/EIP/nonlogin/homePage.htm",
    "internationalOfficeUrl": "https://www.cdut.edu.cn/",
    "graduateOfficeUrl": "https://gra.cdut.edu.cn/",
    "summaryNoteZh": "已核验成都理工大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "成都理工大学财务报销应知应会手册（含因公出国及国际会议报销材料清单）.pdf",
        "departmentZh": "计划财务处",
        "fileType": "pdf",
        "pageUrl": "https://bsdt.cdut.edu.cn/EIP/nonlogin/homePage.htm",
        "directFileUrl": "https://jcc.cdut.edu.cn/__local/D/23/C5/05E72CFA4532D2A2946EBEBE258_FFC48E39_8EEE3.pdf"
      }
    ]
  },
  {
    "schoolId": "cn-gz-gzu",
    "schoolNameZh": "贵州大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "国际交流与合作处下载专区提交出国（境）申请表与审查备案表 -> 学院推荐与国际处评审",
    "internationalOfficeUrl": "http://oir.gzu.edu.cn/mainm.htm",
    "summaryNoteZh": "已核验贵州大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "2026贵州大学学生出国（境）留学资助报名表.docx",
        "departmentZh": "国际交流与合作处",
        "fileType": "docx",
        "pageUrl": "http://oir.gzu.edu.cn/2026/1105/c18453a281815/pagem.htm",
        "directFileUrl": "http://oir.gzu.edu.cn/_upload/article/files/13/de/09ae423d4d3b881577f7549f27c6/f7b8ab94-6e69-4866-bac5-5fa8039cf03e.docx"
      },
      {
        "titleZh": "国际交流与合作处海外学习专栏",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "http://oir.gzu.edu.cn/18293/listm.htm"
      }
    ]
  },
  {
    "schoolId": "cn-yn-ynu",
    "schoolNameZh": "云南大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "对外合作交流处归口因公出国（境）与国际会议审批 + 研究生院协同办理公派出国交流",
    "internationalOfficeUrl": "http://www.iep.ynu.edu.cn/",
    "graduateOfficeUrl": "http://www.grs.ynu.edu.cn/",
    "summaryNoteZh": "已核验云南大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "对外合作交流处出国出境材料下载专区",
        "departmentZh": "对外合作交流处",
        "fileType": "portal",
        "pageUrl": "http://www.iep.ynu.edu.cn/cgcj/clxz.htm"
      },
      {
        "titleZh": "出国出境办事流程与研究生院对外交流项目专栏",
        "departmentZh": "对外合作交流处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "http://www.iep.ynu.edu.cn/cgcj/bslc.htm"
      }
    ]
  },
  {
    "schoolId": "cn-tj-hebut",
    "schoolNameZh": "河北工业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "因公出国（境）申请系统（abroad.hebut.edu.cn）线上申报 + 公示与核销模板下载",
    "onlineSystemLabel": "河北工业大学因公出国（境）申请系统",
    "onlineSystemUrl": "https://abroad.hebut.edu.cn",
    "internationalOfficeUrl": "https://io.hebut.edu.cn/",
    "graduateOfficeUrl": "https://yjs.hebut.edu.cn/",
    "summaryNoteZh": "已核验河北工业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "河北工业大学因公出国（境）公示模板.doc",
        "departmentZh": "国际交流与合作处",
        "fileType": "doc",
        "pageUrl": "https://io.hebut.edu.cn/cgcj/index.htm",
        "directFileUrl": "https://io.hebut.edu.cn/docs/2022-11/7ac02e1e93644fd2bbd8c7aff8fafdf1.doc"
      },
      {
        "titleZh": "河北工业大学因公出访核销填表说明.doc",
        "departmentZh": "国际交流与合作处",
        "fileType": "doc",
        "pageUrl": "https://io.hebut.edu.cn/cgcj/index.htm",
        "directFileUrl": "https://io.hebut.edu.cn/docs/2020-01/20200107164735363950.doc"
      },
      {
        "titleZh": "因公出国（境）申请系统入口与使用说明",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://io.hebut.edu.cn/cgcj/ygcgjsqxt/index.htm"
      }
    ]
  },
  {
    "schoolId": "cn-he-ysu",
    "schoolNameZh": "燕山大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "下载因公学术出国（境）材料包 + 学院与国际合作处分级审批",
    "internationalOfficeUrl": "http://gjhzc.ysu.edu.cn/",
    "graduateOfficeUrl": "http://gs.ysu.edu.cn/",
    "summaryNoteZh": "已核验燕山大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "燕山大学因公学术出国（境）相关表格材料包.zip",
        "departmentZh": "国际合作处",
        "fileType": "zip",
        "pageUrl": "http://gjhzc.ysu.edu.cn/info/1036/5472.htm",
        "directFileUrl": "http://gjhzc.ysu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1696988714&wbfileid=16616240"
      },
      {
        "titleZh": "燕山大学因公学术出国（境）手续办理流程及说明",
        "departmentZh": "国际合作处",
        "fileType": "portal",
        "pageUrl": "http://gjhzc.ysu.edu.cn/info/1126/5341.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sx-tyut",
    "schoolNameZh": "太原理工大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "因公临时出国（境）申报系统线上申报 + 学生交流资助申请表提交",
    "onlineSystemLabel": "太原理工大学因公临时出国（境）申报系统",
    "onlineSystemUrl": "http://crjgl.tyut.edu.cn/Home/Login",
    "internationalOfficeUrl": "https://ices.tyut.edu.cn/",
    "graduateOfficeUrl": "http://www.gs.tyut.edu.cn/",
    "summaryNoteZh": "已核验太原理工大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "学生出国（境）交流资助申请额度汇总表.docx",
        "departmentZh": "国际合作部",
        "fileType": "docx",
        "pageUrl": "https://ices.tyut.edu.cn/info/1047/6315.htm",
        "directFileUrl": "https://ices.tyut.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1488887828&wbfileid=87106C24F5629AD2544F3A379313B236"
      },
      {
        "titleZh": "太原理工大学因公出国（境）校内手续办理与报批通知",
        "departmentZh": "国际合作部",
        "fileType": "portal",
        "pageUrl": "https://ices.tyut.edu.cn/info/1047/6155.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sx-sxu",
    "schoolNameZh": "山西大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "数智山大办公系统线上审批 + 外事材料包与经费审核提交",
    "onlineSystemLabel": "数智山大网上办事门户",
    "onlineSystemUrl": "http://nehall.sxu.edu.cn/",
    "internationalOfficeUrl": "https://wsc.sxu.edu.cn/",
    "graduateOfficeUrl": "http://gs.sxu.edu.cn/pygc/index.htm",
    "summaryNoteZh": "已核验山西大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "山西大学办理因公出国（境）手续所需材料（2026更新）.zip",
        "departmentZh": "国际合作与交流处",
        "fileType": "zip",
        "pageUrl": "https://wsc.sxu.edu.cn/ygcg/xgxzb/index.htm",
        "directFileUrl": "https://wsc.sxu.edu.cn/docs/2026-05/767b1654a8024b729518e18bf1d32da1.zip"
      },
      {
        "titleZh": "因公临时出国（境）办理附件.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://wsc.sxu.edu.cn/ygcg/xgxzb/index.htm",
        "directFileUrl": "https://wsc.sxu.edu.cn/docs/2019-09/e21c62ef969c4a26942f7d43aeaafca4.docx"
      },
      {
        "titleZh": "因公临时出国（境）手续办理流程（90天以内）",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://wsc.sxu.edu.cn/ygcg/bslc/2cfbe8224d1c43958a0dabf2167357e0.htm"
      }
    ]
  },
  {
    "schoolId": "cn-nm-imu",
    "schoolNameZh": "内蒙古大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "下载材料模板准备申请 + 学院签章后报国际合作交流处审批",
    "internationalOfficeUrl": "https://ice.imu.edu.cn/",
    "graduateOfficeUrl": "https://gs.imu.edu.cn/",
    "summaryNoteZh": "已核验内蒙古大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公临时出国（境）人员所需材料及模板.rar",
        "departmentZh": "国际合作交流处",
        "fileType": "rar",
        "pageUrl": "https://ice.imu.edu.cn/info/1018/1627.htm",
        "directFileUrl": "https://ice.imu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1263063623&wbfileid=DD689EBDAEA976F32C2204FE32684F1D"
      },
      {
        "titleZh": "内蒙古大学出国人员审批手续流程与出访申报专栏",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://ice.imu.edu.cn/info/1015/1242.htm"
      }
    ]
  },
  {
    "schoolId": "cn-ln-lnu",
    "schoolNameZh": "辽宁大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "下载因公临时出国申报材料包及外事活动报备表 + 国际交流处审核",
    "internationalOfficeUrl": "https://gjjlc.lnu.edu.cn/",
    "graduateOfficeUrl": "https://grs.lnu.edu.cn/",
    "summaryNoteZh": "已核验辽宁大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "辽宁大学因公临时出国申报材料包.zip",
        "departmentZh": "国际交流处",
        "fileType": "zip",
        "pageUrl": "https://gjjlc.lnu.edu.cn/bscx/xzzq.htm",
        "directFileUrl": "https://gjjlc.lnu.edu.cn/__local/4/27/41/6B54E47553EA17563CB675D1CE5_C19F640E_1ADE49.zip"
      },
      {
        "titleZh": "辽宁大学教职员工外事活动报备表.docx",
        "departmentZh": "国际交流处",
        "fileType": "docx",
        "pageUrl": "https://gjjlc.lnu.edu.cn/bscx/xzzq.htm",
        "directFileUrl": "https://gjjlc.lnu.edu.cn/__local/2/4F/7B/F0B029129A04E929CE1D124D7F3_F770C877_33C6.docx"
      },
      {
        "titleZh": "辽宁大学因公临时出国（境）办理流程及所需材料",
        "departmentZh": "国际交流处",
        "fileType": "portal",
        "pageUrl": "https://gjjlc.lnu.edu.cn/info/14093/70260.htm"
      }
    ]
  },
  {
    "schoolId": "cn-ln-dlmu",
    "schoolNameZh": "大连海事大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内服务大厅/办公系统发起审批 + 因公临时出国人员备案表存档",
    "internationalOfficeUrl": "https://www.dlmu.edu.cn/wzsy/hzjl.htm",
    "graduateOfficeUrl": "https://grs.dlmu.edu.cn/",
    "summaryNoteZh": "已核验大连海事大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公临时出国人员备案表.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://www.dlmu.edu.cn/info/1080/9507.htm",
        "directFileUrl": "https://www.dlmu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1374724092&wbfileid=EA3BED2CB54D1D61E9FBF9AAB41C19D7"
      },
      {
        "titleZh": "大连海事大学出国指南专栏与研究生国际会议资助流程",
        "departmentZh": "国际处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "https://www.dlmu.edu.cn/syjz/hzjl1/cgcj/cgzn.htm"
      }
    ]
  },
  {
    "schoolId": "cn-jl-nenu",
    "schoolNameZh": "东北师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "学校服务大厅在线申报审批 + 官网行前公示与备案表下载",
    "internationalOfficeUrl": "https://oice.nenu.edu.cn/",
    "graduateOfficeUrl": "https://yjsy.nenu.edu.cn/",
    "summaryNoteZh": "已核验东北师范大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "东北师范大学因公临时出国人员备案表.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://oice.nenu.edu.cn/info/1363/4353.htm",
        "directFileUrl": "https://oice.nenu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1743434712&wbfileid=6A9A6CE249CB43C889553190ED1E7F95"
      },
      {
        "titleZh": "因公出访申请指南与下载中心",
        "departmentZh": "国际合作与交流处",
        "fileType": "portal",
        "pageUrl": "https://oice.nenu.edu.cn/xzzx1/ygcf.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hl-hrbeu",
    "schoolNameZh": "哈尔滨工程大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事综合管理系统（wsgl.hrbeu.edu.cn）线上办理 + 国际处/研究生院成套表格下载",
    "onlineSystemLabel": "哈尔滨工程大学外事综合管理系统",
    "onlineSystemUrl": "https://wsgl.hrbeu.edu.cn/",
    "internationalOfficeUrl": "https://fao.hrbeu.edu.cn/",
    "graduateOfficeUrl": "https://yjsy.hrbeu.edu.cn/3016/list.htm",
    "summaryNoteZh": "已核验哈尔滨工程大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "哈尔滨工程大学学生公派出国（境）审批表.doc",
        "departmentZh": "国际交流与合作处",
        "fileType": "doc",
        "pageUrl": "https://fao.hrbeu.edu.cn/4820/list.htm",
        "directFileUrl": "https://fao.hrbeu.edu.cn/_upload/article/files/b0/67/58edae6b48b18292e886d84648d8/d2aff0ca-5ff8-4f4e-b255-d94c1bd1cefd.doc"
      },
      {
        "titleZh": "研究生国际交流申请及报销流程材料包.zip",
        "departmentZh": "研究生院",
        "fileType": "zip",
        "pageUrl": "https://yjsy.hrbeu.edu.cn/3016/list.htm",
        "directFileUrl": "https://yjsy.hrbeu.edu.cn/_upload/article/files/ad/c5/8fdf4760442f999547568da9ecd9/085064ec-0822-41ab-9b5b-67de260d8630.zip"
      },
      {
        "titleZh": "教职工因公出国成套表格.zip",
        "departmentZh": "国际交流与合作处",
        "fileType": "zip",
        "pageUrl": "https://fao.hrbeu.edu.cn/4820/list.htm",
        "directFileUrl": "https://fao.hrbeu.edu.cn/_upload/article/files/78/e6/108386bd41ecb73006a915c9af07/0163617d-136b-4847-933e-15a79e58275b.zip"
      }
    ]
  },
  {
    "schoolId": "cn-hl-neau",
    "schoolNameZh": "东北农业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "下载研究生/教职工因公出国审批表线下签批并提交国际交流合作处",
    "internationalOfficeUrl": "https://gjjl.neau.edu.cn/",
    "graduateOfficeUrl": "https://graduate.neau.edu.cn/",
    "summaryNoteZh": "已核验东北农业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "东北农业大学研究生因公（短期）出国（境）审批表.doc",
        "departmentZh": "国际交流合作处",
        "fileType": "doc",
        "pageUrl": "https://gjjl.neau.edu.cn/info/1101/1737.htm",
        "directFileUrl": "https://gjjl.neau.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=2077923695&wbfileid=15149781"
      },
      {
        "titleZh": "学生因公出国专栏与常用表格下载专区",
        "departmentZh": "国际交流合作处",
        "fileType": "portal",
        "pageUrl": "https://gjjl.neau.edu.cn/lxfw/cybg.htm"
      }
    ]
  },
  {
    "schoolId": "cn-hl-nefu",
    "schoolNameZh": "东北林业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "数字东林外事工作服务系统线上申报 + 研究生出国（境）申请表下载",
    "internationalOfficeUrl": "https://ico.nefu.edu.cn/",
    "graduateOfficeUrl": "https://gra.nefu.edu.cn/",
    "summaryNoteZh": "已核验东北林业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "东北林业大学优秀学生海外交流项目资助申请表.doc",
        "departmentZh": "国际合作处",
        "fileType": "doc",
        "pageUrl": "https://ico.nefu.edu.cn/xsxm/glgd.htm",
        "directFileUrl": "https://ico.nefu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1481686484&wbfileid=1968D5343D56BECA23DB6851A7616BB9"
      },
      {
        "titleZh": "东北林业大学研究生出国（境）申请表原页",
        "departmentZh": "国际合作处",
        "fileType": "portal",
        "pageUrl": "https://ico.nefu.edu.cn/info/1073/1460.htm"
      },
      {
        "titleZh": "出国出境计划申报专栏",
        "departmentZh": "国际合作处",
        "fileType": "portal",
        "pageUrl": "https://ico.nefu.edu.cn/cgcj/jhsb.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sd-upc",
    "schoolNameZh": "中国石油大学（华东）",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事综合管理系统线上申报审批 + 因公临时出国（境）审批管理办法规范",
    "internationalOfficeUrl": "https://io.upc.edu.cn/",
    "graduateOfficeUrl": "https://gs.upc.edu.cn/wdxz/list.htm",
    "summaryNoteZh": "已核验中国石油大学（华东）官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "中国石油大学（华东）因公临时出国（境）审批管理办法.pdf",
        "departmentZh": "国际合作与交流处",
        "fileType": "pdf",
        "pageUrl": "https://io.upc.edu.cn/2023/0221/c18591a394781/page.htm",
        "directFileUrl": "https://io.upc.edu.cn/_upload/article/files/4a/78/9394dd6845aeab3903d5be4f4ede/df60eda5-5e6f-4825-9a0a-05c74c2650b6.pdf"
      },
      {
        "titleZh": "国际合作与交流处因公出访专栏与研究生院文档下载",
        "departmentZh": "国际处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "https://io.upc.edu.cn/ygcf/list.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sd-qdu",
    "schoolNameZh": "青岛大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "教职工由国际交流合作处审批，研究生通过出国留学教育中心/研究生院下载审批表办理",
    "onlineSystemLabel": "青岛大学研究生综合管理系统",
    "onlineSystemUrl": "http://yjsxt.qdu.edu.cn",
    "internationalOfficeUrl": "https://international.qdu.edu.cn/",
    "graduateOfficeUrl": "http://grad.qdu.edu.cn/",
    "summaryNoteZh": "已核验青岛大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "青岛大学研究生出国（境）申请表.doc",
        "departmentZh": "出国留学教育中心 / 研究生院",
        "fileType": "doc",
        "pageUrl": "https://oec.qdu.edu.cn/xzzx.htm",
        "directFileUrl": "https://oec.qdu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1268418384&wbfileid=12282737"
      },
      {
        "titleZh": "2025版-青岛大学教职工因公临时出国（境）申请表.doc",
        "departmentZh": "国际交流合作处",
        "fileType": "doc",
        "pageUrl": "https://international.qdu.edu.cn/jscg/sblc.htm",
        "directFileUrl": "https://international.qdu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1253599283&wbfileid=15124855"
      }
    ]
  },
  {
    "schoolId": "cn-sd-sdnu",
    "schoolNameZh": "山东师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内办事大厅/线下呈报表并轨申报 + 国际处审核报省外办批件及团组公示",
    "internationalOfficeUrl": "https://oip.sdnu.edu.cn/",
    "graduateOfficeUrl": "http://yjs.sdnu.edu.cn/",
    "summaryNoteZh": "已核验山东师范大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "山东省因公出国（境）呈报表.doc",
        "departmentZh": "国际交流与合作处",
        "fileType": "doc",
        "pageUrl": "https://oip.sdnu.edu.cn/info/1036/1955.htm",
        "directFileUrl": "https://oip.sdnu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1140495306&wbfileid=51C54811DE9901DCF88601AE975AD0B5"
      },
      {
        "titleZh": "山东师范大学因公派出办事流程专栏",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://oip.sdnu.edu.cn/ygpc/bslc.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sn-nwu",
    "schoolNameZh": "西北大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事系统（oip.nwu.edu.cn）线上申请审批 + 学生/教师在线申请操作手册",
    "onlineSystemLabel": "西北大学外事系统",
    "onlineSystemUrl": "https://oip.nwu.edu.cn/Main/LeftMenuT.do",
    "internationalOfficeUrl": "https://gj.nwu.edu.cn/index.htm",
    "graduateOfficeUrl": "https://yjs.nwu.edu.cn/index.htm",
    "summaryNoteZh": "已核验西北大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "学生赴国（境）外交流学习在线申请操作手册.pdf",
        "departmentZh": "国际合作部",
        "fileType": "pdf",
        "pageUrl": "https://gj.nwu.edu.cn/cgcj/xscg_j_lc.htm",
        "directFileUrl": "https://gj.nwu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1605692674&wbfileid=053DEACEA99C844CFCEAC7C21F7B9771"
      },
      {
        "titleZh": "西北大学出国（赴港澳）申办流程（教师因公临时出国境）.pdf",
        "departmentZh": "国际合作部",
        "fileType": "pdf",
        "pageUrl": "https://gj.nwu.edu.cn/cgcj/jsyglscg_j_.htm",
        "directFileUrl": "https://gj.nwu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1605692674&wbfileid=88FEFF9F4B090CF0A3FE524E3012845C"
      }
    ]
  },
  {
    "schoolId": "cn-sn-xidian",
    "schoolNameZh": "西安电子科技大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事综合管理平台（xdws.xidian.edu.cn）线上申请审批 + 研究生高水平国际会议资助申报",
    "onlineSystemLabel": "西安电子科技大学外事综合管理平台",
    "onlineSystemUrl": "https://xdws.xidian.edu.cn/",
    "internationalOfficeUrl": "https://oice.xidian.edu.cn/",
    "graduateOfficeUrl": "https://gr.xidian.edu.cn/",
    "summaryNoteZh": "已核验西安电子科技大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "学生因公出国（境）办理流程与材料手册",
        "departmentZh": "国际合作与交流部",
        "fileType": "portal",
        "pageUrl": "https://oice.xidian.edu.cn/cghfw/xsjl/ygcgjcl.htm"
      },
      {
        "titleZh": "教师因公出国（境）办理流程",
        "departmentZh": "国际合作与交流部",
        "fileType": "portal",
        "pageUrl": "https://oice.xidian.edu.cn/cghfw/jsjl/jsygcgj.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sn-chd",
    "schoolNameZh": "长安大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事工作服务系统（ims.chd.edu.cn）线上审批 + 行前公示表下载与研究生国际会议资助",
    "onlineSystemLabel": "长安大学外事工作服务系统（因公出访）",
    "onlineSystemUrl": "http://ims.chd.edu.cn/Main/LeftMenuT.do?functionCode=0202",
    "internationalOfficeUrl": "http://gjhz.chd.edu.cn/",
    "graduateOfficeUrl": "https://graduate.chd.edu.cn/",
    "summaryNoteZh": "已核验长安大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "因公出访任务行前公示表.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "http://gjhz.chd.edu.cn/xzzx/cgcj.htm",
        "directFileUrl": "http://gjhz.chd.edu.cn/File/yingongchufangrenwuxingqiangongshibiao2.docx"
      },
      {
        "titleZh": "长安大学研究生参加高水平学术会议资助办法与出国出境专栏",
        "departmentZh": "国际处 / 研究生院",
        "fileType": "portal",
        "pageUrl": "https://graduate.chd.edu.cn/xwgz/2019/0709/c10039a215028/page.htm"
      }
    ]
  },
  {
    "schoolId": "cn-sn-snnu",
    "schoolNameZh": "陕西师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "外事信息管理系统线上申报 + 备案表与行前公示表下载",
    "onlineSystemLabel": "陕西师范大学外事信息管理系统",
    "onlineSystemUrl": "https://cas.snnu.edu.cn/authserver/login?service=http%3a%2f%2fwsxt.snnu.edu.cn%2flogin.aspx",
    "internationalOfficeUrl": "https://ipo.snnu.edu.cn/",
    "graduateOfficeUrl": "https://newyjs.snnu.edu.cn/",
    "summaryNoteZh": "已核验陕西师范大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "陕西师范大学因公临时出国人员备案表.docx",
        "departmentZh": "国际交流与合作处",
        "fileType": "docx",
        "pageUrl": "https://ipo.snnu.edu.cn/xzzq/cgcj.htm",
        "directFileUrl": "https://ipo.snnu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=2112624148&wbfileid=146B00561D428F4844B9FD5FA50454DF"
      },
      {
        "titleZh": "因公出访任务行前公示表.docx",
        "departmentZh": "国际交流与合作处",
        "fileType": "docx",
        "pageUrl": "https://ipo.snnu.edu.cn/xzzq/cgcj.htm",
        "directFileUrl": "https://ipo.snnu.edu.cn/yingongchufangrenwuxingqiangongshibiao.docx"
      },
      {
        "titleZh": "因公临时出国（境）办理指南",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://ipo.snnu.edu.cn/cgcj/yglscg_j_blzn.htm"
      }
    ]
  },
  {
    "schoolId": "cn-qh-qhu",
    "schoolNameZh": "青海大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校园统一平台因公出国（境）线上申请 + 审批表与备案表模板下载",
    "onlineSystemLabel": "青海大学因公出国（境）申请系统",
    "onlineSystemUrl": "https://devplatform.qhu.edu.cn/casCampus/sw/425/login?redirectUrl=https://devplatform.qhu.edu.cn/web/?projectId=425000021&redirectSuffix=/system/425000012?checkToken=0",
    "internationalOfficeUrl": "https://wsb1.qhu.edu.cn/",
    "graduateOfficeUrl": "https://yjs.qhu.edu.cn/",
    "summaryNoteZh": "已核验青海大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "青海大学因公出国（境）人员审批表（模板）.docx",
        "departmentZh": "国际合作与交流处",
        "fileType": "docx",
        "pageUrl": "https://wsb1.qhu.edu.cn/cgsw/xgxz.htm",
        "directFileUrl": "https://wsb1.qhu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1770671773&wbfileid=31D758749FD66C4FE1F043762020F51F&deal=1"
      },
      {
        "titleZh": "因公临时出国人员备案表（模板）.doc",
        "departmentZh": "国际合作与交流处",
        "fileType": "doc",
        "pageUrl": "https://wsb1.qhu.edu.cn/cgsw/xgxz.htm",
        "directFileUrl": "https://wsb1.qhu.edu.cn/system/_content/download.jsp?urltype=news.DownloadAttachUrl&owner=1770671773&wbfileid=87B20CAFAB60E118FBEF8892ABE5148A&deal=1"
      }
    ]
  },
  {
    "schoolId": "cn-nx-nxu",
    "schoolNameZh": "宁夏大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "对外合作交流处/校内 OA 系统审批 + 研究生赴国（境）外交流访学办理流程指引",
    "internationalOfficeUrl": "https://hzjl.nxu.edu.cn/",
    "graduateOfficeUrl": "http://graduate.nxu.edu.cn/",
    "summaryNoteZh": "已核验宁夏大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "宁夏大学研究生个人申请赴国（境）外交流访学办理流程.pdf",
        "departmentZh": "对外合作交流处",
        "fileType": "pdf",
        "pageUrl": "https://hzjl.nxu.edu.cn/info/1026/1616.htm",
        "directFileUrl": "https://hzjl.nxu.edu.cn/__local/4/EE/E9/07A799AEE460E2857C561B7194F_EC7E3873_16EB4.pdf?e=.pdf"
      },
      {
        "titleZh": "学生出国（境）指南与教师因公出国（境）专栏",
        "departmentZh": "对外合作交流处",
        "fileType": "portal",
        "pageUrl": "https://hzjl.nxu.edu.cn/index/xscg_j_zn.htm"
      }
    ]
  },
  {
    "schoolId": "cn-xj-xju",
    "schoolNameZh": "新疆大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "网上办事大厅/OA 系统线上审批 + 师生短期出国（境）（含线上参会）分类办理",
    "onlineSystemLabel": "新疆大学网上办事大厅",
    "onlineSystemUrl": "http://ehall.xju.edu.cn/",
    "internationalOfficeUrl": "https://gjjlc.xju.edu.cn/",
    "graduateOfficeUrl": "https://gs.xju.edu.cn/",
    "summaryNoteZh": "已核验新疆大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "学生公派出国（境）（含线上参会）办理指南",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://gjjlc.xju.edu.cn/sscg_j_/xsgpcg_j__hxsch.htm"
      },
      {
        "titleZh": "教师短期出国（境）（含线上参会）办理指南",
        "departmentZh": "国际交流与合作处",
        "fileType": "portal",
        "pageUrl": "https://gjjlc.xju.edu.cn/sscg_j_/jsdqcg_j__hxsch.htm"
      }
    ]
  },
  {
    "schoolId": "cn-bj-cnu",
    "schoolNameZh": "首都师范大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "校内办公系统（oa.cnu.edu.cn）线上审批 + 国际合作交流处与研究生院国际交流归口管理",
    "onlineSystemLabel": "首都师范大学校内办公系统",
    "onlineSystemUrl": "https://oa.cnu.edu.cn/seeyon/index.jsp",
    "internationalOfficeUrl": "https://io-hkmt.cnu.edu.cn/",
    "graduateOfficeUrl": "https://grad.cnu.edu.cn/py1/gjjl/index.htm",
    "summaryNoteZh": "已核验首都师范大学官方 .edu.cn 国际合作与交流处/线上办事大厅真实入口，提交出国参会审批请直接进入本校官方入口办理。",
    "files": [
      {
        "titleZh": "国际合作交流处 / 港澳台事务办公室门户",
        "departmentZh": "国际合作交流处",
        "fileType": "portal",
        "pageUrl": "https://io-hkmt.cnu.edu.cn/"
      },
      {
        "titleZh": "研究生院国际交流与学籍下载专栏",
        "departmentZh": "研究生院",
        "fileType": "portal",
        "pageUrl": "https://grad.cnu.edu.cn/py1/gjjl/index.htm"
      }
    ]
  },
  {
    "schoolId": "cn-tj-tiangong",
    "schoolNameZh": "天津工业大学",
    "verifiedAt": "2026-12",
    "workflowModeZh": "因公出国（境）校内申请审批信息化系统线上办理 + 研究生赴国（境）外学习申请表下载",
    "onlineSystemLabel": "天津工业大学研究生管理系统",
    "onlineSystemUrl": "http://tguyjsy.tiangong.edu.cn/gmis5/home/stulogin",
    "internationalOfficeUrl": "https://io.tiangong.edu.cn/",
    "graduateOfficeUrl": "https://yjsb.tiangong.edu.cn/",
    "summaryNoteZh": "已核验天津工业大学官方 .edu.cn 网站出国（境）/国际会议真实审批流程与可下载原表，请优先以本校最新原表与线上系统为准。",
    "files": [
      {
        "titleZh": "天津工业大学研究生赴国（境）外学习申请表.doc",
        "departmentZh": "国际交流与合作处",
        "fileType": "doc",
        "pageUrl": "https://io.tiangong.edu.cn/bgxz/list.htm",
        "directFileUrl": "https://io.tiangong.edu.cn/_upload/article/files/fc/71/14b752744bb8bbe4d65d902fa9f9/454cfb8b-0150-4b9d-9e57-a6f029f7e12c.doc"
      },
      {
        "titleZh": "因公出国（境）校内申请、审批信息化系统操作说明.pdf",
        "departmentZh": "国际交流与合作处",
        "fileType": "pdf",
        "pageUrl": "https://io.tiangong.edu.cn/3043/list.htm",
        "directFileUrl": "https://io.tiangong.edu.cn/_upload/article/files/bc/03/c1e7dae54ceb8b59e3d76e88b9b6/825f6a0c-84da-4dcd-bdf0-4c4aedda5071.pdf"
      }
    ]
  }
];

export function findOfficialSchoolForms(
  schoolId: string,
  campusId?: string
): OfficialSchoolFormDirectory | null {
  if (campusId) {
    const campusMatch = OFFICIAL_SCHOOL_FORMS_DIRECTORY.find(
      (d) => d.schoolId === schoolId && d.campusId === campusId
    );
    if (campusMatch) return campusMatch;
  }
  return (
    OFFICIAL_SCHOOL_FORMS_DIRECTORY.find((d) => d.schoolId === schoolId && !d.campusId) ??
    OFFICIAL_SCHOOL_FORMS_DIRECTORY.find((d) => d.schoolId === schoolId) ??
    null
  );
}

/**
 * 为尚未单独收录官方原表直链的高校，生成一键检索其官方 .edu.cn 网站真实表格的直达检索链接（绝不伪造文件）。
 */
export function buildOfficialEduFormSearchUrl(universityNameZh: string, eduDomains: string[]): string {
  const rootDomain = eduDomains[0]?.trim();
  const q = rootDomain
    ? `site:${rootDomain} 出国 学术会议 申请表 OR 审批表 OR 因公临时出国`
    : `${universityNameZh} 国际合作与交流处 OR 研究生院 因公出国 学术会议 申请表 下载`;
  return `https://www.bing.com/search?q=${encodeURIComponent(q)}`;
}
