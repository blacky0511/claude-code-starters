/**
 * Trigger.dev 작업: 일일 요약 리포트
 *
 * 매일 오전 10시(KST)에 전일 리드 통계를 집계하고
 * 디스코드 및 이메일로 리포트를 발송합니다.
 */

import { db } from "@/lib/db"
import { sendDailySummary } from "@/lib/discord"
import { sendDailyReportEmail } from "@/lib/email"

interface DailySummaryPayload {
  organizationId: string
  date?: string // YYYY-MM-DD, 기본값 어제
  discordWebhookUrl?: string
  emailRecipients?: string[]
}

interface DailySummaryResult {
  success: boolean
  date: string
  totalLeads: number
  byChannel: Record<string, number>
  byCampaign: Record<string, number>
  error?: string
}

/**
 * 일일 요약 리포트 생성 및 발송
 */
export async function handleDailySummary(
  payload: DailySummaryPayload
): Promise<DailySummaryResult> {
  try {
    // 날짜 계산
    let targetDate: Date
    if (payload.date) {
      targetDate = new Date(payload.date)
    } else {
      targetDate = new Date()
      targetDate.setDate(targetDate.getDate() - 1)
    }
    targetDate.setHours(0, 0, 0, 0)

    const nextDate = new Date(targetDate)
    nextDate.setDate(nextDate.getDate() + 1)

    const dateString = targetDate.toISOString().split("T")[0]

    // 리드 통계 집계
    const leads = await db.lead.findMany({
      where: {
        organizationId: payload.organizationId,
        createdAt: {
          gte: targetDate,
          lt: nextDate,
        },
      },
      select: {
        id: true,
        utmSource: true,
        status: true,
        campaign: { select: { name: true } },
      },
    })

    // 채널별 집계
    const byChannel: Record<string, number> = {}
    leads.forEach((lead) => {
      const channel = lead.utmSource || "직접 유입"
      byChannel[channel] = (byChannel[channel] || 0) + 1
    })

    // 캠페인별 집계
    const byCampaign: Record<string, number> = {}
    leads.forEach((lead) => {
      const campaign = lead.campaign.name
      byCampaign[campaign] = (byCampaign[campaign] || 0) + 1
    })

    // 전환율 계산
    const wonLeads = leads.filter((l) => l.status === "WON").length
    const conversionRate = leads.length > 0 ? wonLeads / leads.length : 0

    const summary = {
      date: dateString,
      totalLeads: leads.length,
      byChannel,
      byCampaign,
      conversionRate,
    }

    // 디스코드 발송
    if (payload.discordWebhookUrl) {
      await sendDailySummary(payload.discordWebhookUrl, summary)
    }

    // 이메일 발송
    if (payload.emailRecipients?.length) {
      await sendDailyReportEmail(payload.emailRecipients, {
        date: dateString,
        totalLeads: leads.length,
        newLeads: leads.filter((l) => l.status === "NEW").length,
        convertedLeads: wonLeads,
        topCampaigns: Object.entries(byCampaign)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 5)
          .map(([name, leads]) => ({ name, leads })),
        dashboardUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/org/${payload.organizationId}`,
      })
    }

    return {
      success: true,
      ...summary,
    }
  } catch (error) {
    console.error("[daily-summary] 작업 실패:", error)
    return {
      success: false,
      date: payload.date || "",
      totalLeads: 0,
      byChannel: {},
      byCampaign: {},
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

/**
 * Trigger.dev v4 스케줄 작업 예시
 * 매일 오전 10시 KST (UTC 1시)
 *
 * @example
 * import { schedules } from "@trigger.dev/sdk/v3"
 *
 * export const dailySummarySchedule = schedules.task({
 *   id: "daily-summary-report",
 *   cron: "0 1 * * *", // UTC 1:00 = KST 10:00
 *   run: async () => {
 *     const organizations = await db.organization.findMany({
 *       select: { id: true, settings: true },
 *     })
 *     const results = []
 *     for (const org of organizations) {
 *       const settings = org.settings as any
 *       if (settings?.features?.dailyReport === false) continue
 *       const result = await handleDailySummary({
 *         organizationId: org.id,
 *         discordWebhookUrl: settings?.defaultDiscordWebhook,
 *         emailRecipients: settings?.defaultEmailRecipients,
 *       })
 *       results.push({ orgId: org.id, ...result })
 *     }
 *     return { processed: results.length, results }
 *   },
 * })
 */
