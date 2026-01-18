import { z } from "zod"
import { emailSchema, phoneSchema, nameSchema, cuidSchema, utmSchema, clickIdSchema } from "./common"

/**
 * 리드 관련 Zod 스키마
 */

// 리드 상태
export const leadStatusSchema = z.enum(["NEW", "CONTACTED", "QUALIFIED", "WON", "LOST"])
export type LeadStatus = z.infer<typeof leadStatusSchema>

// 기본 리드 폼 데이터 (캠페인별로 확장 가능)
export const baseLeadFormSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema.optional(),
  message: z.string().max(1000, "메시지는 1000자까지 가능합니다").optional(),
})

// 기본 + 상담 예약
export const consultationLeadFormSchema = baseLeadFormSchema.extend({
  preferredDate: z.string().optional(),
  preferredTime: z.string().optional(),
  budget: z.string().optional(),
})

// 기본 + 견적 요청
export const quoteLeadFormSchema = baseLeadFormSchema.extend({
  companyName: z.string().optional(),
  projectType: z.string().optional(),
  budget: z.string().optional(),
  deadline: z.string().optional(),
})

// 리드 폼 제출 (API용) - 추적 데이터 포함
export const leadSubmitSchema = z.object({
  campaignSlug: z.string().min(1),
  data: z.record(z.string(), z.unknown()), // 동적 폼 필드
  // 허니팟 필드들 (있으면 스팸)
  website: z.string().optional(),
  url: z.string().optional(),
  homepage: z.string().optional(),
  // 추적 데이터 (hidden fields)
  ...utmSchema.shape,
  ...clickIdSchema.shape,
  session_id: z.string().optional(),
  landing_path: z.string().optional(),
  referer: z.string().optional(),
})

export type LeadSubmitInput = z.infer<typeof leadSubmitSchema>

// 리드 상태 업데이트
export const updateLeadStatusSchema = z.object({
  leadId: cuidSchema,
  status: leadStatusSchema,
})

export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>

// 리드 담당자 배정
export const assignLeadSchema = z.object({
  leadId: cuidSchema,
  assigneeId: cuidSchema.nullable(),
})

export type AssignLeadInput = z.infer<typeof assignLeadSchema>

// 리드 메모 추가
export const addLeadNoteSchema = z.object({
  leadId: cuidSchema,
  content: z.string().min(1, "메모 내용을 입력해주세요").max(5000),
  type: z.enum(["NOTE", "CALL", "EMAIL", "MEETING", "STATUS"]).default("NOTE"),
})

export type AddLeadNoteInput = z.infer<typeof addLeadNoteSchema>

// 리드 목록 필터
export const leadFilterSchema = z.object({
  campaignId: cuidSchema.optional(),
  status: leadStatusSchema.optional(),
  assigneeId: cuidSchema.optional(),
  utmSource: z.string().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  search: z.string().optional(), // 이름, 이메일, 전화번호 검색
})

export type LeadFilterInput = z.infer<typeof leadFilterSchema>
