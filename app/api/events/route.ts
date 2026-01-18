import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { checkRateLimit, RATE_LIMIT_PRESETS } from "@/lib/ratelimit"
import { getClientIp } from "@/lib/security"
import { z } from "zod"

/**
 * 이벤트 수집 스키마
 */
const eventTypeValues = ["page_view", "button_click", "form_focus", "scroll_depth"] as const
const eventSchema = z.object({
  type: z.enum(eventTypeValues),
  campaignSlug: z.string().optional(),
  sessionId: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  // UTM
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
  // 페이지 정보
  path: z.string().optional(),
  referer: z.string().optional(),
})

/**
 * POST /api/events
 * 클라이언트에서 이벤트 데이터를 수집합니다.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // 스키마 검증
    const parseResult = eventSchema.safeParse(body)
    if (!parseResult.success) {
      return NextResponse.json(
        { error: "잘못된 이벤트 데이터입니다." },
        { status: 400 }
      )
    }

    const eventData = parseResult.data

    // Rate limit 체크
    const ip = await getClientIp()
    if (ip) {
      const rateLimit = await checkRateLimit(
        "event-collect",
        ip,
        RATE_LIMIT_PRESETS.EVENT_COLLECT
      )
      if (!rateLimit.success) {
        // 이벤트 수집은 실패해도 클라이언트에 에러 반환 안 함
        return NextResponse.json({ success: true })
      }
    }

    // 캠페인 조회 (슬러그가 있는 경우)
    let organizationId: string | null = null
    let campaignId: string | null = null

    if (eventData.campaignSlug) {
      const campaign = await db.campaign.findFirst({
        where: { slug: eventData.campaignSlug },
        select: { id: true, organizationId: true },
      })

      if (campaign) {
        organizationId = campaign.organizationId
        campaignId = campaign.id
      }
    }

    // 이벤트 로그 저장
    await db.eventLog.create({
      data: {
        organizationId,
        campaignId,
        type: eventData.type,
        payload: (eventData.payload || {}) as object,
        sessionId: eventData.sessionId,
        utmSource: eventData.utmSource,
        utmMedium: eventData.utmMedium,
        utmCampaign: eventData.utmCampaign,
        path: eventData.path,
        referer: eventData.referer,
        ip,
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("이벤트 수집 오류:", error)
    // 이벤트 수집 실패는 조용히 처리
    return NextResponse.json({ success: true })
  }
}
