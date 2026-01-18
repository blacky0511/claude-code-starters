import { headers } from "next/headers"
import { getClientIp } from "./security"

/**
 * UTM 및 클릭 ID 추적 유틸리티
 * 마케팅 성과 분석에 필수적인 데이터를 파싱합니다.
 */

// UTM 파라미터 타입
export type UtmParams = {
  utmSource: string | null
  utmMedium: string | null
  utmCampaign: string | null
  utmContent: string | null
  utmTerm: string | null
}

// 광고 플랫폼 클릭 ID 타입
export type ClickIds = {
  gclid: string | null     // Google Ads
  fbclid: string | null    // Facebook/Meta
  wbraid: string | null    // Google Web-to-App
  gbraid: string | null    // Google Web-to-App (브라우저)
  ttclid: string | null    // TikTok
  msclkid: string | null   // Microsoft Ads
}

// 전체 추적 데이터 타입
export type TrackingData = UtmParams &
  ClickIds & {
    sessionId: string | null
    landingPath: string | null
    referer: string | null
    ip: string | null
    userAgent: string | null
  }

/**
 * URL에서 UTM 파라미터 파싱
 */
export function parseUtmParams(url: string | URL): UtmParams {
  const searchParams = typeof url === "string" ? new URL(url).searchParams : url.searchParams

  return {
    utmSource: searchParams.get("utm_source"),
    utmMedium: searchParams.get("utm_medium"),
    utmCampaign: searchParams.get("utm_campaign"),
    utmContent: searchParams.get("utm_content"),
    utmTerm: searchParams.get("utm_term"),
  }
}

/**
 * URL에서 클릭 ID 파싱
 */
export function parseClickIds(url: string | URL): ClickIds {
  const searchParams = typeof url === "string" ? new URL(url).searchParams : url.searchParams

  return {
    gclid: searchParams.get("gclid"),
    fbclid: searchParams.get("fbclid"),
    wbraid: searchParams.get("wbraid"),
    gbraid: searchParams.get("gbraid"),
    ttclid: searchParams.get("ttclid"),
    msclkid: searchParams.get("msclkid"),
  }
}

/**
 * 폼 데이터에서 숨겨진 추적 필드 추출
 * (클라이언트에서 hidden input으로 전달된 경우)
 */
export function extractTrackingFromFormData(
  formData: Record<string, unknown>
): Partial<TrackingData> {
  const trackingFields = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
    "gclid",
    "fbclid",
    "wbraid",
    "gbraid",
    "ttclid",
    "msclkid",
    "session_id",
    "landing_path",
    "referer",
  ]

  const result: Partial<TrackingData> = {}

  for (const field of trackingFields) {
    const value = formData[field]
    if (typeof value === "string" && value.trim()) {
      // snake_case를 camelCase로 변환
      const camelKey = field.replace(/_([a-z])/g, (_, letter) =>
        letter.toUpperCase()
      ) as keyof TrackingData
      result[camelKey] = value.trim() as never
    }
  }

  return result
}

/**
 * 요청 헤더에서 추적 정보 추출
 */
export async function getTrackingFromRequest(): Promise<
  Pick<TrackingData, "referer" | "userAgent" | "ip">
> {
  const headersList = await headers()

  return {
    referer: headersList.get("referer"),
    userAgent: headersList.get("user-agent"),
    ip: await getClientIp(),
  }
}

/**
 * 세션 ID 생성
 * 간단한 UUID v4 생성 (crypto 사용)
 */
export function generateSessionId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  // fallback
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/**
 * UTM 소스로부터 채널 추론
 */
export function inferChannel(utmSource: string | null, utmMedium: string | null): string {
  if (!utmSource) return "direct"

  const source = utmSource.toLowerCase()
  const medium = utmMedium?.toLowerCase() || ""

  // 유료 광고
  if (medium.includes("cpc") || medium.includes("ppc") || medium.includes("paid")) {
    if (source.includes("google")) return "google_ads"
    if (source.includes("facebook") || source.includes("fb") || source.includes("meta")) return "meta_ads"
    if (source.includes("naver")) return "naver_ads"
    if (source.includes("kakao")) return "kakao_ads"
    if (source.includes("tiktok")) return "tiktok_ads"
    return "paid_other"
  }

  // 소셜
  if (source.includes("facebook") || source.includes("fb")) return "facebook"
  if (source.includes("instagram") || source.includes("ig")) return "instagram"
  if (source.includes("twitter") || source.includes("x.com")) return "twitter"
  if (source.includes("linkedin")) return "linkedin"
  if (source.includes("youtube")) return "youtube"
  if (source.includes("tiktok")) return "tiktok"

  // 이메일
  if (medium.includes("email") || source.includes("email")) return "email"

  // 레퍼럴
  if (medium.includes("referral")) return "referral"

  // 오가닉
  if (source.includes("google") || source.includes("naver") || source.includes("daum")) {
    return "organic_search"
  }

  return "other"
}

/**
 * 전체 추적 데이터 수집 (API Route에서 사용)
 */
export async function collectTrackingData(
  url: string | URL,
  formData?: Record<string, unknown>
): Promise<TrackingData> {
  const utmParams = parseUtmParams(url)
  const clickIds = parseClickIds(url)
  const requestInfo = await getTrackingFromRequest()
  const formTracking = formData ? extractTrackingFromFormData(formData) : {}

  // 폼 데이터가 우선, URL 파라미터가 fallback
  return {
    utmSource: formTracking.utmSource || utmParams.utmSource,
    utmMedium: formTracking.utmMedium || utmParams.utmMedium,
    utmCampaign: formTracking.utmCampaign || utmParams.utmCampaign,
    utmContent: formTracking.utmContent || utmParams.utmContent,
    utmTerm: formTracking.utmTerm || utmParams.utmTerm,
    gclid: formTracking.gclid || clickIds.gclid,
    fbclid: formTracking.fbclid || clickIds.fbclid,
    wbraid: formTracking.wbraid || clickIds.wbraid,
    gbraid: formTracking.gbraid || clickIds.gbraid,
    ttclid: clickIds.ttclid,
    msclkid: clickIds.msclkid,
    sessionId: formTracking.sessionId || generateSessionId(),
    landingPath: formTracking.landingPath || null,
    referer: formTracking.referer || requestInfo.referer,
    ip: requestInfo.ip,
    userAgent: requestInfo.userAgent,
  }
}
