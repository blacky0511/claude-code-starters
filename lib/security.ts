import { createHmac, timingSafeEqual } from "crypto"
import { headers } from "next/headers"

/**
 * 보안 유틸리티
 * HMAC 서명 검증, origin 검증, 허니팟 체크 등
 */

/**
 * HMAC 서명 검증
 * 웹훅이나 크론 요청의 무결성을 확인합니다.
 */
export function verifyHmacSignature(
  payload: string,
  signature: string,
  secret: string,
  algorithm: "sha256" | "sha1" = "sha256"
): boolean {
  if (!signature || !secret) return false

  try {
    const expectedSignature = createHmac(algorithm, secret)
      .update(payload, "utf8")
      .digest("hex")

    // 타이밍 공격 방지를 위한 안전한 비교
    const sigBuffer = Buffer.from(signature, "hex")
    const expectedBuffer = Buffer.from(expectedSignature, "hex")

    if (sigBuffer.length !== expectedBuffer.length) return false

    return timingSafeEqual(sigBuffer, expectedBuffer)
  } catch {
    return false
  }
}

/**
 * 웹훅 서명 검증 헤더 파싱
 * 다양한 웹훅 서비스 형식 지원
 */
export function parseWebhookSignature(
  headerName: string,
  headerValue: string | null
): { signature: string; timestamp?: string } | null {
  if (!headerValue) return null

  // Stripe 형식: t=timestamp,v1=signature
  if (headerValue.includes("t=") && headerValue.includes("v1=")) {
    const parts = headerValue.split(",")
    const timestamp = parts.find((p) => p.startsWith("t="))?.slice(2)
    const signature = parts.find((p) => p.startsWith("v1="))?.slice(3)
    if (signature) return { signature, timestamp }
  }

  // GitHub 형식: sha256=signature
  if (headerValue.startsWith("sha256=")) {
    return { signature: headerValue.slice(7) }
  }

  // 일반 형식: 그냥 서명값
  return { signature: headerValue }
}

/**
 * Origin/Referer 검증
 * 허용된 도메인에서의 요청인지 확인합니다.
 */
export async function verifyOrigin(allowedOrigins: string[]): Promise<boolean> {
  const headersList = await headers()
  const origin = headersList.get("origin")
  const referer = headersList.get("referer")

  // origin이 있으면 origin으로 검증
  if (origin) {
    return allowedOrigins.some((allowed) => {
      if (allowed === "*") return true
      return origin === allowed || origin.endsWith(`.${allowed.replace(/^https?:\/\//, "")}`)
    })
  }

  // referer로 검증
  if (referer) {
    try {
      const refererUrl = new URL(referer)
      return allowedOrigins.some((allowed) => {
        if (allowed === "*") return true
        const allowedHost = allowed.replace(/^https?:\/\//, "")
        return (
          refererUrl.host === allowedHost ||
          refererUrl.host.endsWith(`.${allowedHost}`)
        )
      })
    } catch {
      return false
    }
  }

  // origin도 referer도 없으면 서버 사이드 요청일 수 있음
  // 필요에 따라 true/false 반환
  return false
}

/**
 * 허니팟 필드 체크
 * 숨겨진 필드에 값이 있으면 봇으로 판단합니다.
 */
export function checkHoneypot(formData: Record<string, unknown>): boolean {
  const honeypotFields = ["website", "url", "homepage", "fax", "company_website"]

  for (const field of honeypotFields) {
    const value = formData[field]
    if (value && String(value).trim().length > 0) {
      return true // 봇으로 의심
    }
  }

  return false
}

/**
 * 의심스러운 User-Agent 체크
 */
export function isSuspiciousUserAgent(userAgent: string | null): boolean {
  if (!userAgent) return true

  const suspiciousPatterns = [
    /bot/i,
    /crawler/i,
    /spider/i,
    /scraper/i,
    /curl/i,
    /wget/i,
    /python/i,
    /java/i,
    /libwww/i,
    /httpclient/i,
  ]

  // 일반적인 브라우저가 아니면서 의심 패턴 매칭
  const isBrowser = /mozilla|chrome|safari|firefox|edge|opera/i.test(userAgent)
  if (!isBrowser) return true

  return suspiciousPatterns.some((pattern) => pattern.test(userAgent))
}

/**
 * 크론 요청 인증
 * Vercel Cron 또는 커스텀 크론 서비스의 요청을 검증합니다.
 */
export async function verifyCronRequest(): Promise<boolean> {
  const headersList = await headers()

  // Vercel Cron 헤더 검증
  const vercelCronHeader = headersList.get("x-vercel-cron")
  if (vercelCronHeader) {
    // Vercel 환경에서는 이 헤더가 있으면 유효한 크론 요청
    return true
  }

  // 커스텀 크론 서명 검증
  const cronSignature = headersList.get("x-cron-signature")
  const cronSecret = process.env.CRON_SIGNING_SECRET

  if (cronSignature && cronSecret) {
    // 타임스탬프 기반 서명 검증 (5분 이내 유효)
    const timestamp = headersList.get("x-cron-timestamp")
    if (timestamp) {
      const timestampNum = parseInt(timestamp, 10)
      const now = Date.now()
      if (Math.abs(now - timestampNum) > 5 * 60 * 1000) {
        return false // 타임스탬프가 5분 이상 차이나면 거부
      }
    }

    const payload = `${timestamp || ""}`
    return verifyHmacSignature(payload, cronSignature, cronSecret)
  }

  return false
}

/**
 * IP 주소 추출 (프록시 지원)
 */
export async function getClientIp(): Promise<string | null> {
  const headersList = await headers()

  // Vercel/Cloudflare 등 프록시 환경
  const forwardedFor = headersList.get("x-forwarded-for")
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim()
  }

  // Cloudflare
  const cfConnectingIp = headersList.get("cf-connecting-ip")
  if (cfConnectingIp) return cfConnectingIp

  // 일반
  const realIp = headersList.get("x-real-ip")
  if (realIp) return realIp

  return null
}
