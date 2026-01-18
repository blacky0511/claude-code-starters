import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { verifyHmacSignature, parseWebhookSignature } from "@/lib/security"

/**
 * POST /api/webhooks/inbound
 * 외부 서비스에서 오는 웹훅을 수신합니다.
 * HMAC 서명 검증을 통해 요청의 무결성을 확인합니다.
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now()
  let signatureValid = false
  let statusCode = 500
  let error: string | undefined

  try {
    // 1. 서명 검증 준비
    const signatureHeader = request.headers.get("x-webhook-signature")
    const secret = process.env.WEBHOOK_SIGNING_SECRET

    if (!secret) {
      statusCode = 500
      error = "웹훅 서명 시크릿이 설정되지 않았습니다."
      throw new Error(error)
    }

    // 2. 요청 본문 읽기
    const rawBody = await request.text()

    // 3. 서명 파싱 및 검증
    const parsedSignature = parseWebhookSignature("x-webhook-signature", signatureHeader)

    if (!parsedSignature) {
      statusCode = 401
      error = "서명이 제공되지 않았습니다."
      throw new Error(error)
    }

    signatureValid = verifyHmacSignature(rawBody, parsedSignature.signature, secret)

    if (!signatureValid) {
      statusCode = 403
      error = "서명 검증에 실패했습니다."
      throw new Error(error)
    }

    // 4. 본문 파싱
    const payload = JSON.parse(rawBody)

    // 5. 웹훅 타입에 따른 처리
    const webhookType = request.headers.get("x-webhook-type") || "unknown"

    // 여기서 웹훅 타입별 비즈니스 로직 처리
    // 예: 결제 완료, 배송 알림, 외부 서비스 이벤트 등
    console.log(`[Webhook] 수신: ${webhookType}`, payload)

    // 필요시 Trigger.dev 작업 트리거
    // await triggerWebhookJob(webhookType, payload)

    statusCode = 200

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("웹훅 처리 오류:", err)

    return NextResponse.json(
      { error: error || "웹훅 처리에 실패했습니다." },
      { status: statusCode }
    )
  } finally {
    // 6. 웹훅 로그 저장 (성공/실패 모두)
    try {
      await db.webhookLog.create({
        data: {
          source: request.headers.get("x-webhook-source") || "unknown",
          endpoint: "/api/webhooks/inbound",
          signatureValid,
          statusCode,
          headers: Object.fromEntries(request.headers.entries()),
          payload: {}, // 실제 운영에서는 민감 데이터 마스킹 필요
          error,
        },
      })
    } catch (logError) {
      console.error("웹훅 로그 저장 실패:", logError)
    }
  }
}
