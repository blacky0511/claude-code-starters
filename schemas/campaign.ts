import { z } from "zod"
import { slugSchema, cuidSchema } from "./common"

/**
 * 캠페인 관련 Zod 스키마
 */

// 캠페인 상태
export const campaignStatusSchema = z.enum(["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"])
export type CampaignStatus = z.infer<typeof campaignStatusSchema>

// 폼 필드 타입
export const formFieldTypeSchema = z.enum([
  "text",
  "email",
  "phone",
  "textarea",
  "select",
  "radio",
  "checkbox",
  "date",
  "time",
  "number",
])

// 폼 필드 정의
export const formFieldSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  type: formFieldTypeSchema,
  placeholder: z.string().optional(),
  required: z.boolean().default(false),
  options: z.array(z.string()).optional(), // select, radio, checkbox용
  validation: z
    .object({
      min: z.number().optional(),
      max: z.number().optional(),
      pattern: z.string().optional(),
    })
    .optional(),
})

// 랜딩 페이지 설정
export const landingConfigSchema = z.object({
  hero: z
    .object({
      title: z.string().optional(),
      subtitle: z.string().optional(),
      ctaText: z.string().optional(),
      backgroundImage: z.string().optional(),
    })
    .optional(),
  form: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      fields: z.array(formFieldSchema).optional(),
      submitText: z.string().default("문의하기"),
      privacyText: z.string().optional(),
      successMessage: z.string().default("문의가 접수되었습니다."),
    })
    .optional(),
  theme: z
    .object({
      primaryColor: z.string().optional(),
      backgroundColor: z.string().optional(),
      fontFamily: z.string().optional(),
    })
    .optional(),
  seo: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      keywords: z.array(z.string()).optional(),
      ogImage: z.string().optional(),
    })
    .optional(),
})

export type LandingConfig = z.infer<typeof landingConfigSchema>

// 알림 설정
export const notificationConfigSchema = z.object({
  discord: z
    .object({
      enabled: z.boolean().default(false),
      webhookUrl: z.string().url().optional(),
      mentions: z.array(z.string()).optional(), // 유저 ID 또는 역할
    })
    .optional(),
  email: z
    .object({
      enabled: z.boolean().default(false),
      recipients: z.array(z.string().email()).optional(),
      autoReply: z.boolean().default(true),
    })
    .optional(),
})

export type NotificationConfig = z.infer<typeof notificationConfigSchema>

// 캠페인 생성
export const createCampaignSchema = z.object({
  organizationId: cuidSchema,
  name: z.string().min(1, "캠페인 이름을 입력해주세요").max(100),
  slug: slugSchema,
  description: z.string().max(500).optional(),
  landingConfig: landingConfigSchema.optional(),
  notificationConfig: notificationConfigSchema.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
})

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>

// 캠페인 수정
export const updateCampaignSchema = z.object({
  campaignId: cuidSchema,
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  status: campaignStatusSchema.optional(),
  landingConfig: landingConfigSchema.optional(),
  notificationConfig: notificationConfigSchema.optional(),
  startDate: z.coerce.date().nullable().optional(),
  endDate: z.coerce.date().nullable().optional(),
})

export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>

// 캠페인 목록 필터
export const campaignFilterSchema = z.object({
  status: campaignStatusSchema.optional(),
  search: z.string().optional(),
})

export type CampaignFilterInput = z.infer<typeof campaignFilterSchema>
