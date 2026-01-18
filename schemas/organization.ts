import { z } from "zod"
import { slugSchema, cuidSchema, emailSchema } from "./common"

/**
 * 조직 관련 Zod 스키마
 */

// 역할
export const roleSchema = z.enum(["ADMIN", "MANAGER", "VIEWER"])
export type Role = z.infer<typeof roleSchema>

// 조직 생성
export const createOrganizationSchema = z.object({
  name: z.string().min(2, "조직 이름은 최소 2자 이상이어야 합니다").max(100),
  slug: slugSchema,
  description: z.string().max(500).optional(),
})

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>

// 조직 수정
export const updateOrganizationSchema = z.object({
  organizationId: cuidSchema,
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  logo: z.string().url().optional().nullable(),
  settings: z.record(z.string(), z.unknown()).optional(),
})

export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>

// 멤버 초대
export const inviteMemberSchema = z.object({
  organizationId: cuidSchema,
  email: emailSchema,
  role: roleSchema.default("VIEWER"),
})

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>

// 멤버 역할 변경
export const updateMemberRoleSchema = z.object({
  membershipId: cuidSchema,
  role: roleSchema,
})

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>

// 멤버 제거
export const removeMemberSchema = z.object({
  membershipId: cuidSchema,
})

export type RemoveMemberInput = z.infer<typeof removeMemberSchema>

// 조직 설정
export const organizationSettingsSchema = z.object({
  // 기본 알림 설정
  defaultDiscordWebhook: z.string().url().optional(),
  defaultEmailRecipients: z.array(z.string().email()).optional(),

  // 보안 설정
  webhookSigningSecret: z.string().optional(),

  // 기능 토글
  features: z
    .object({
      autoReplyEmail: z.boolean().default(true),
      leadReminder: z.boolean().default(true),
      dailyReport: z.boolean().default(true),
    })
    .optional(),
})

export type OrganizationSettings = z.infer<typeof organizationSettingsSchema>
