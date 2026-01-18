import { Redis } from "@upstash/redis"

/**
 * Upstash Redis 클라이언트
 * 캐싱 및 Rate Limiting에 사용됩니다.
 */

let redis: Redis | null = null

export function getRedis(): Redis | null {
  if (redis) return redis

  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!url || !token) {
    console.warn("⚠️ Redis 환경 변수가 설정되지 않았습니다. Redis 기능이 비활성화됩니다.")
    return null
  }

  redis = new Redis({ url, token })
  return redis
}

/**
 * 캐시 유틸리티 함수들
 */
export async function getCache<T>(key: string): Promise<T | null> {
  const redis = getRedis()
  if (!redis) return null

  try {
    return await redis.get<T>(key)
  } catch (error) {
    console.error("Redis GET 오류:", error)
    return null
  }
}

export async function setCache<T>(
  key: string,
  value: T,
  expirationSeconds?: number
): Promise<boolean> {
  const redis = getRedis()
  if (!redis) return false

  try {
    if (expirationSeconds) {
      await redis.setex(key, expirationSeconds, value)
    } else {
      await redis.set(key, value)
    }
    return true
  } catch (error) {
    console.error("Redis SET 오류:", error)
    return false
  }
}

export async function deleteCache(key: string): Promise<boolean> {
  const redis = getRedis()
  if (!redis) return false

  try {
    await redis.del(key)
    return true
  } catch (error) {
    console.error("Redis DEL 오류:", error)
    return false
  }
}

/**
 * 세션 ID 기반 캐시 키 생성
 */
export function sessionCacheKey(sessionId: string, suffix: string): string {
  return `session:${sessionId}:${suffix}`
}
