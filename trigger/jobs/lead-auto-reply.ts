/**
 * Trigger.dev 작업: 리드 자동 회신 이메일
 *
 * 리드가 생성되면 접수 확인 이메일을 자동으로 발송합니다.
 * "접수 확인 + 예상 연락 시간 + 추가 질문" 내용을 포함합니다.
 */

import { sendLeadAutoReply } from "@/lib/email"
import type { NotificationConfig } from "@/schemas"

interface LeadAutoReplyPayload {
  leadId: string
  campaignName: string
  data: {
    email?: string
    name?: string
    [key: string]: unknown
  }
  notificationConfig: NotificationConfig | null
}

/**
 * 리드 자동 회신 이메일 작업
 */
export async function handleLeadAutoReply(
  payload: LeadAutoReplyPayload
): Promise<{ success: boolean; error?: string }> {
  try {
    const emailConfig = payload.notificationConfig?.email

    // 자동 회신이 비활성화되어 있거나 이메일이 없으면 스킵
    if (!emailConfig?.autoReply || !payload.data.email) {
      return { success: true }
    }

    const result = await sendLeadAutoReply(payload.data.email, {
      name: payload.data.name,
      campaignName: payload.campaignName,
    })

    return result
  } catch (error) {
    console.error("[lead-auto-reply] 작업 실패:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

/**
 * Trigger.dev v4 실제 작업 정의 예시
 *
 * @example
 * import { task } from "@trigger.dev/sdk/v3"
 *
 * export const leadAutoReplyTask = task({
 *   id: "lead-auto-reply-email",
 *   run: async (payload: LeadAutoReplyPayload) => {
 *     return handleLeadAutoReply(payload)
 *   },
 * })
 */
