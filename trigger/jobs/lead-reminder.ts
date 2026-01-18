/**
 * Trigger.dev 작업: 미처리 리드 리마인더
 *
 * 리드 생성 후 N분 동안 status가 NEW인 경우
 * 담당자 또는 채널로 재알림을 발송합니다.
 */

import { db } from "@/lib/db"
import { sendLeadReminder } from "@/lib/discord"

interface LeadReminderPayload {
  organizationId: string
  minutesThreshold?: number // 기본 10분
  discordWebhookUrl: string
  mentions?: string[] // 멘션할 유저 ID
}

/**
 * 미처리 리드 리마인더 작업
 */
export async function handleLeadReminder(
  payload: LeadReminderPayload
): Promise<{ success: boolean; remindersSent: number; error?: string }> {
  try {
    const threshold = payload.minutesThreshold || 10
    const cutoffTime = new Date(Date.now() - threshold * 60 * 1000)

    // 미처리 리드 조회
    const unprocessedLeads = await db.lead.findMany({
      where: {
        organizationId: payload.organizationId,
        status: "NEW",
        createdAt: { lt: cutoffTime },
      },
      select: {
        id: true,
        data: true,
        createdAt: true,
        campaign: { select: { name: true } },
      },
      take: 20, // 최대 20개
      orderBy: { createdAt: "asc" },
    })

    if (unprocessedLeads.length === 0) {
      return { success: true, remindersSent: 0 }
    }

    // 디스코드 리마인더 발송
    const success = await sendLeadReminder(
      payload.discordWebhookUrl,
      unprocessedLeads.map((lead) => ({
        id: lead.id,
        campaignName: lead.campaign.name,
        data: lead.data as Record<string, unknown>,
        createdAt: lead.createdAt,
      })),
      payload.mentions
    )

    return {
      success,
      remindersSent: unprocessedLeads.length,
    }
  } catch (error) {
    console.error("[lead-reminder] 작업 실패:", error)
    return {
      success: false,
      remindersSent: 0,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

/**
 * Trigger.dev v4 스케줄 작업 예시
 * 10분마다 실행
 *
 * trigger.dev 프로젝트 설정 후 아래처럼 사용:
 *
 * @example
 * import { schedules } from "@trigger.dev/sdk/v3"
 *
 * export const leadReminderSchedule = schedules.task({
 *   id: "lead-reminder-schedule",
 *   cron: "0/10 * * * *", // 10분마다
 *   run: async () => {
 *     const organizations = await db.organization.findMany({
 *       select: { id: true, settings: true },
 *     })
 *     for (const org of organizations) {
 *       const settings = org.settings as any
 *       if (settings?.defaultDiscordWebhook) {
 *         await handleLeadReminder({
 *           organizationId: org.id,
 *           discordWebhookUrl: settings.defaultDiscordWebhook,
 *         })
 *       }
 *     }
 *   },
 * })
 */
