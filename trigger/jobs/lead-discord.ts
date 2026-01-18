/**
 * Trigger.dev 작업: 리드 접수 즉시 디스코드 알림
 *
 * 리드가 생성되면 해당 캠페인의 디스코드 채널로 알림을 전송합니다.
 * 캠페인별 멘션 설정을 지원합니다.
 *
 * 참고: Trigger.dev v4에서는 @trigger.dev/sdk만 사용합니다.
 * 아래는 템플릿 구조로, 실제 Trigger.dev 프로젝트 설정 후 활성화하세요.
 */

import { sendLeadNotification } from "@/lib/discord"
import type { NotificationConfig } from "@/schemas"

// Trigger.dev 작업 정의 예시
// 실제 사용 시 trigger.dev CLI로 프로젝트 설정 필요

interface LeadDiscordPayload {
  leadId: string
  campaignName: string
  organizationId: string
  data: Record<string, unknown>
  utmSource?: string | null
  utmMedium?: string | null
  createdAt: Date
  notificationConfig: NotificationConfig | null
}

/**
 * 리드 디스코드 알림 작업
 * API 라우트에서 직접 호출하거나 Trigger.dev로 비동기 실행
 */
export async function handleLeadDiscordNotification(
  payload: LeadDiscordPayload
): Promise<{ success: boolean; error?: string }> {
  try {
    const discordConfig = payload.notificationConfig?.discord

    if (!discordConfig?.enabled || !discordConfig.webhookUrl) {
      return { success: true } // 비활성화 상태
    }

    const success = await sendLeadNotification(discordConfig.webhookUrl, {
      campaignName: payload.campaignName,
      data: payload.data,
      utmSource: payload.utmSource,
      utmMedium: payload.utmMedium,
      createdAt: payload.createdAt,
    })

    return { success }
  } catch (error) {
    console.error("[lead-discord] 작업 실패:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

/**
 * Trigger.dev v4 실제 작업 정의 예시
 * trigger.dev 프로젝트 설정 후 아래 코드 사용
 *
 * @example
 * import { task } from "@trigger.dev/sdk/v3"
 *
 * export const leadDiscordTask = task({
 *   id: "lead-discord-notification",
 *   run: async (payload: LeadDiscordPayload) => {
 *     return handleLeadDiscordNotification(payload)
 *   },
 * })
 */
