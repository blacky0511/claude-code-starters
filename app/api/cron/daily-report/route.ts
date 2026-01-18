import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { verifyCronRequest } from "@/lib/security"
import { sendDailySummary } from "@/lib/discord"
import { sendDailyReportEmail } from "@/lib/email"

/**
 * POST /api/cron/daily-report
 * 일일 리드 리포트를 생성하고 알림을 발송합니다.
 * Vercel Cron 또는 외부 크론 서비스에서 호출합니다.
 */
export async function POST(request: NextRequest) {
  try {
    // 1. 크론 요청 인증
    const isValid = await verifyCronRequest()
    if (!isValid && process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "인증되지 않은 요청입니다." },
        { status: 401 }
      )
    }

    // 2. 어제 날짜 범위 계산
    const now = new Date()
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    yesterday.setHours(0, 0, 0, 0)

    const today = new Date(now)
    today.setHours(0, 0, 0, 0)

    const dateString = yesterday.toISOString().split("T")[0]

    // 3. 모든 활성 조직 조회
    const organizations = await db.organization.findMany({
      select: {
        id: true,
        name: true,
        settings: true,
      },
    })

    const results = []

    for (const org of organizations) {
      try {
        // 4. 전일 리드 통계 집계
        const leads = await db.lead.findMany({
          where: {
            organizationId: org.id,
            createdAt: {
              gte: yesterday,
              lt: today,
            },
          },
          select: {
            id: true,
            utmSource: true,
            campaign: { select: { name: true } },
            status: true,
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

        // 5. 알림 발송
        const settings = org.settings as {
          defaultDiscordWebhook?: string
          defaultEmailRecipients?: string[]
          features?: { dailyReport?: boolean }
        } | null

        // 기능이 비활성화되어 있으면 스킵
        if (settings?.features?.dailyReport === false) {
          results.push({ orgId: org.id, skipped: true })
          continue
        }

        // 디스코드 알림
        if (settings?.defaultDiscordWebhook && leads.length > 0) {
          await sendDailySummary(settings.defaultDiscordWebhook, summary)
        }

        // 이메일 알림
        if (settings?.defaultEmailRecipients?.length) {
          await sendDailyReportEmail(settings.defaultEmailRecipients, {
            date: dateString,
            totalLeads: leads.length,
            newLeads: leads.filter((l) => l.status === "NEW").length,
            convertedLeads: wonLeads,
            topCampaigns: Object.entries(byCampaign)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 5)
              .map(([name, leads]) => ({ name, leads })),
            dashboardUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/org/${org.id}`,
          })
        }

        results.push({
          orgId: org.id,
          orgName: org.name,
          leads: leads.length,
          success: true,
        })
      } catch (orgError) {
        console.error(`조직 ${org.id} 리포트 생성 실패:`, orgError)
        results.push({ orgId: org.id, error: String(orgError) })
      }
    }

    // 6. 작업 기록
    await db.jobRun.create({
      data: {
        jobName: "daily-report",
        status: "COMPLETED",
        input: { date: dateString },
        output: { results },
        startedAt: new Date(now.getTime() - (Date.now() - now.getTime())),
        completedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      date: dateString,
      processed: results.length,
      results,
    })
  } catch (error) {
    console.error("일일 리포트 크론 오류:", error)

    // 실패 기록
    await db.jobRun.create({
      data: {
        jobName: "daily-report",
        status: "FAILED",
        error: error instanceof Error ? error.message : String(error),
      },
    })

    return NextResponse.json(
      { error: "리포트 생성에 실패했습니다." },
      { status: 500 }
    )
  }
}
