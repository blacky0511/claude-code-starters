import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { checkRateLimit, checkDuplicateSubmission, RATE_LIMIT_PRESETS } from "@/lib/ratelimit"
import { checkHoneypot, getClientIp } from "@/lib/security"
import { collectTrackingData } from "@/lib/tracking"
import { sendLeadNotification } from "@/lib/discord"
import { sendLeadAutoReply } from "@/lib/email"
import { leadSubmitSchema } from "@/schemas"
import type { NotificationConfig } from "@/schemas"

/**
 * POST /api/leads
 * 랜딩 페이지에서 폼 제출을 받아 리드를 생성합니다.
 */
export async function POST(request: NextRequest) {
  try {
    // 1. 요청 본문 파싱
    const body = await request.json()

    // 2. 스키마 검증
    const parseResult = leadSubmitSchema.safeParse(body)
    if (!parseResult.success) {
      return NextResponse.json(
        { error: "입력 데이터가 올바르지 않습니다.", details: parseResult.error.flatten() },
        { status: 400 }
      )
    }

    const { campaignSlug, data, ...trackingFields } = parseResult.data

    // 3. 허니팟 체크 (스팸 방지)
    if (checkHoneypot(body)) {
      // 봇으로 의심되지만 정상 응답 반환 (봇에게 실패를 알리지 않음)
      console.log("[SPAM] 허니팟 감지:", campaignSlug)
      return NextResponse.json({ success: true })
    }

    // 4. IP 추출 및 Rate Limit 체크
    const ip = await getClientIp()
    if (ip) {
      const rateLimit = await checkRateLimit(
        "lead-submit",
        ip,
        RATE_LIMIT_PRESETS.FORM_SUBMIT
      )
      if (!rateLimit.success) {
        return NextResponse.json(
          { error: "너무 많은 요청입니다. 잠시 후 다시 시도해주세요." },
          { status: 429 }
        )
      }

      // 5. 중복 제출 체크 (같은 IP에서 30초 이내 같은 캠페인에 제출)
      const isDuplicate = await checkDuplicateSubmission(ip, campaignSlug, 30)
      if (isDuplicate) {
        return NextResponse.json(
          { error: "이미 제출되었습니다. 잠시 후 다시 시도해주세요." },
          { status: 429 }
        )
      }
    }

    // 6. 캠페인 조회
    const campaign = await db.campaign.findFirst({
      where: { slug: campaignSlug, status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        organizationId: true,
        notificationConfig: true,
      },
    })

    if (!campaign) {
      return NextResponse.json(
        { error: "유효하지 않은 캠페인입니다." },
        { status: 404 }
      )
    }

    // 7. 추적 데이터 수집
    const tracking = await collectTrackingData(request.url, {
      ...trackingFields,
      ...data,
    })

    // 8. 리드 생성
    const lead = await db.lead.create({
      data: {
        organizationId: campaign.organizationId,
        campaignId: campaign.id,
        data: data as object,
        utmSource: tracking.utmSource,
        utmMedium: tracking.utmMedium,
        utmCampaign: tracking.utmCampaign,
        utmContent: tracking.utmContent,
        utmTerm: tracking.utmTerm,
        gclid: tracking.gclid,
        fbclid: tracking.fbclid,
        wbraid: tracking.wbraid,
        gbraid: tracking.gbraid,
        sessionId: tracking.sessionId,
        landingPath: tracking.landingPath,
        referer: tracking.referer,
        ip: tracking.ip,
        userAgent: tracking.userAgent,
      },
    })

    // 9. 캠페인 리드 카운트 증가
    await db.campaign.update({
      where: { id: campaign.id },
      data: { leadCount: { increment: 1 } },
    })

    // 10. 이벤트 로그 기록
    await db.eventLog.create({
      data: {
        organizationId: campaign.organizationId,
        campaignId: campaign.id,
        type: "lead_submit",
        payload: { leadId: lead.id },
        sessionId: tracking.sessionId,
        utmSource: tracking.utmSource,
        utmMedium: tracking.utmMedium,
        utmCampaign: tracking.utmCampaign,
        path: tracking.landingPath,
        referer: tracking.referer,
        ip: tracking.ip,
        userAgent: tracking.userAgent,
      },
    })

    // 11. 알림 발송 (비동기, 에러 시에도 리드 생성은 성공)
    const notificationConfig = campaign.notificationConfig as NotificationConfig | null

    // 디스코드 알림
    if (notificationConfig?.discord?.enabled && notificationConfig.discord.webhookUrl) {
      sendLeadNotification(notificationConfig.discord.webhookUrl, {
        campaignName: campaign.name,
        data: data as Record<string, unknown>,
        utmSource: tracking.utmSource,
        utmMedium: tracking.utmMedium,
        createdAt: lead.createdAt,
      }).catch((err) => console.error("디스코드 알림 실패:", err))
    }

    // 자동 회신 이메일
    const email = (data as { email?: string }).email
    if (notificationConfig?.email?.autoReply && email) {
      sendLeadAutoReply(email, {
        name: (data as { name?: string }).name,
        campaignName: campaign.name,
      }).catch((err) => console.error("자동 회신 이메일 실패:", err))
    }

    return NextResponse.json({
      success: true,
      leadId: lead.id,
    })
  } catch (error) {
    console.error("리드 생성 오류:", error)
    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
