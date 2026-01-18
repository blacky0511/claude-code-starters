import { Ratelimit } from "@upstash/ratelimit"
import { getRedis } from "./redis"

/**
 * Rate Limiting 유틸리티
 * 폼 스팸, API 남용 방지에 사용됩니다.
 */

// Rate limiter 인스턴스 캐싱
const rateLimiters = new Map<string, Ratelimit>()

type RateLimitConfig = {
  // 허용 요청 수
  requests: number
  // 시간 윈도우 (초)
  windowSeconds: number
}

// 사전 정의된 Rate Limit 프리셋
export const RATE_LIMIT_PRESETS = {
  // 폼 제출: 분당 5회
  FORM_SUBMIT: { requests: 5, windowSeconds: 60 },
  // API 일반: 분당 60회
  API_GENERAL: { requests: 60, windowSeconds: 60 },
  // 인증 시도: 15분당 5회
  AUTH_ATTEMPT: { requests: 5, windowSeconds: 900 },
  // 이벤트 수집: 분당 100회
  EVENT_COLLECT: { requests: 100, windowSeconds: 60 },
} as const

/**
 * Rate limiter 생성 또는 캐시에서 가져오기
 */
function getRateLimiter(name: string, config: RateLimitConfig): Ratelimit | null {
  const redis = getRedis()
  if (!redis) return null

  const cacheKey = `${name}-${config.requests}-${config.windowSeconds}`

  if (rateLimiters.has(cacheKey)) {
    return rateLimiters.get(cacheKey)!
  }

  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(config.requests, `${config.windowSeconds}s`),
    prefix: `ratelimit:${name}`,
    analytics: true,
  })

  rateLimiters.set(cacheKey, limiter)
  return limiter
}

/**
 * Rate limit 체크 결과
 */
export type RateLimitResult = {
  success: boolean
  limit: number
  remaining: number
  reset: number
}

/**
 * Rate limit 체크
 * @param name - Rate limiter 이름 (예: "form-submit", "api-general")
 * @param identifier - 식별자 (IP, 세션 ID 등)
 * @param config - Rate limit 설정
 */
export async function checkRateLimit(
  name: string,
  identifier: string,
  config: RateLimitConfig = RATE_LIMIT_PRESETS.API_GENERAL
): Promise<RateLimitResult> {
  const limiter = getRateLimiter(name, config)

  // Redis가 없으면 항상 통과
  if (!limiter) {
    return {
      success: true,
      limit: config.requests,
      remaining: config.requests,
      reset: Date.now() + config.windowSeconds * 1000,
    }
  }

  try {
    const result = await limiter.limit(identifier)
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
    }
  } catch (error) {
    console.error("Rate limit 체크 오류:", error)
    // 오류 시 통과 (fail-open)
    return {
      success: true,
      limit: config.requests,
      remaining: config.requests,
      reset: Date.now() + config.windowSeconds * 1000,
    }
  }
}

/**
 * IP + 캠페인 기반 중복 제출 방지
 */
export async function checkDuplicateSubmission(
  ip: string,
  campaignId: string,
  cooldownSeconds: number = 30
): Promise<boolean> {
  const redis = getRedis()
  if (!redis) return false // Redis 없으면 중복 체크 불가

  const key = `duplicate:${ip}:${campaignId}`

  try {
    const exists = await redis.exists(key)
    if (exists) {
      return true // 중복
    }

    // 쿨다운 설정
    await redis.setex(key, cooldownSeconds, "1")
    return false
  } catch (error) {
    console.error("중복 제출 체크 오류:", error)
    return false
  }
}
