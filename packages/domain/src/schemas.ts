import { z } from "zod";

export const RoleSchema = z.enum(["undergrad", "master", "phd", "postdoc_faculty"]);
export const FundingModeSchema = z.enum(["reimbursed", "self"]);
export const PrioritySchema = z.enum(["compliant", "cheapest", "fastest", "beginner_safe"]);
export const VisaHeldSchema = z.enum(["US", "CA", "SCHENGEN", "UK", "JP"]);
export const ConferenceVisaStatusSchema = z.enum(["not_ready", "approved"]);
export const StageLensSchema = z.enum(["prep_visa", "booking_mates", "onsite", "reimburse"]);
export const HkFeederVariantSchema = z.enum(["direct_rail", "cross_border_bus"]);

export const UserIntentSchema = z.object({
  schoolId: z.string().default("cn-mof-default"),
  campusId: z.string().optional(),
  role: RoleSchema.default("master"),
  conferenceId: z.string().default("aaai-2027"),
  fundingMode: FundingModeSchema.default("reimbursed"),
  visasHeld: z.array(VisaHeldSchema).default([]),
  departCityCode: z.string().default("CN-BJ"),
  returnCityCode: z.string().default("CN-BJ"),
  priority: PrioritySchema.default("compliant"),
  hkFeederVariant: HkFeederVariantSchema.default("direct_rail"),
  referenceDate: z.string().optional(),
});

export type UserIntent = z.infer<typeof UserIntentSchema>;
export type Role = z.infer<typeof RoleSchema>;
export type FundingMode = z.infer<typeof FundingModeSchema>;
export type Priority = z.infer<typeof PrioritySchema>;
export type ConferenceVisaStatus = z.infer<typeof ConferenceVisaStatusSchema>;
export type StageLens = z.infer<typeof StageLensSchema>;

export const PaperVerifyInputSchema = z.object({
  displayName: z.string().min(1, "请填写你的称呼或姓名").max(40),
  eduEmail: z.string().email("请输入有效的邮箱格式"),
  conferenceId: z.string().min(1),
  paperTitle: z.string().min(6, "请输入论文标题或至少 6 字研究内容"),
  abstractOrRef: z.string().max(4000).optional().default(""),
  openreviewUrl: z.string().url().optional().or(z.literal("")),
});

export type PaperVerifyInput = z.infer<typeof PaperVerifyInputSchema>;
