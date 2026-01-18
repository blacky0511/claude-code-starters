import { z } from "zod"

/**
 * 환경 변수 스키마 정의
 * 서버 시작 시 모든 필수 환경 변수가 올바르게 설정되었는지 검증합니다.
 */

// 서버 측 환경 변수 (브라우저에서 접근 불가)
const serverEnvSchema = z.object({
  // 데이터베이스
  DATABASE_URL: z.string().url("DATABASE_URL은 유효한 URL이어야 합니다"),

  // 인증 (NextAuth)
  NEXTAUTH_SECRET: z.string().min(32, "NEXTAUTH_SECRET은 최소 32자 이상이어야 합니다"),
  NEXTAUTH_URL: z.string().url().optional(),

  // OAuth 제공자 (선택)
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  KAKAO_CLIENT_ID: z.string().optional(),
  KAKAO_CLIENT_SECRET: z.string().optional(),

  // Redis (Upstash)
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),

  // 디스코드 웹훅
  DISCORD_WEBHOOK_URL: z.string().url().optional(),

  // 이메일 (Resend)
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().email().optional(),

  // Trigger.dev
  TRIGGER_API_KEY: z.string().optional(),
  TRIGGER_API_URL: z.string().url().optional(),

  // 보안
  WEBHOOK_SIGNING_SECRET: z.string().optional(),
  CRON_SIGNING_SECRET: z.string().optional(),

  // Sentry (선택)
  SENTRY_DSN: z.string().url().optional(),

  // 환경
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
})

// 클라이언트 측 환경 변수 (NEXT_PUBLIC_ 접두사)
const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  NEXT_PUBLIC_VERCEL_ANALYTICS_ID: z.string().optional(),
})

// 환경 변수 타입
export type ServerEnv = z.infer<typeof serverEnvSchema>
export type ClientEnv = z.infer<typeof clientEnvSchema>

/**
 * 서버 환경 변수 검증 및 반환
 * 서버 컴포넌트나 API 라우트에서만 사용하세요.
 */
function validateServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env)

  if (!parsed.success) {
    console.error("❌ 환경 변수 검증 실패:")
    console.error(parsed.error.flatten().fieldErrors)
    throw new Error("환경 변수 설정이 올바르지 않습니다. 위 오류를 확인하세요.")
  }

  return parsed.data
}

/**
 * 클라이언트 환경 변수 검증 및 반환
 */
function validateClientEnv(): ClientEnv {
  const clientEnv = {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_VERCEL_ANALYTICS_ID: process.env.NEXT_PUBLIC_VERCEL_ANALYTICS_ID,
  }

  const parsed = clientEnvSchema.safeParse(clientEnv)

  if (!parsed.success) {
    console.error("❌ 클라이언트 환경 변수 검증 실패:")
    console.error(parsed.error.flatten().fieldErrors)
    throw new Error("클라이언트 환경 변수 설정이 올바르지 않습니다.")
  }

  return parsed.data
}

// 개발 환경에서는 즉시 검증하지 않고 lazy하게 처리
// 프로덕션에서는 빌드 시 검증됨
let _serverEnv: ServerEnv | null = null
let _clientEnv: ClientEnv | null = null

export function getServerEnv(): ServerEnv {
  if (!_serverEnv) {
    _serverEnv = validateServerEnv()
  }
  return _serverEnv
}

export function getClientEnv(): ClientEnv {
  if (!_clientEnv) {
    _clientEnv = validateClientEnv()
  }
  return _clientEnv
}

// 편의를 위한 개별 환경 변수 접근 함수들
export const env = {
  get DATABASE_URL() {
    return getServerEnv().DATABASE_URL
  },
  get NEXTAUTH_SECRET() {
    return getServerEnv().NEXTAUTH_SECRET
  },
  get NEXTAUTH_URL() {
    return getServerEnv().NEXTAUTH_URL
  },
  get GOOGLE_CLIENT_ID() {
    return getServerEnv().GOOGLE_CLIENT_ID
  },
  get GOOGLE_CLIENT_SECRET() {
    return getServerEnv().GOOGLE_CLIENT_SECRET
  },
  get GITHUB_CLIENT_ID() {
    return getServerEnv().GITHUB_CLIENT_ID
  },
  get GITHUB_CLIENT_SECRET() {
    return getServerEnv().GITHUB_CLIENT_SECRET
  },
  get KAKAO_CLIENT_ID() {
    return getServerEnv().KAKAO_CLIENT_ID
  },
  get KAKAO_CLIENT_SECRET() {
    return getServerEnv().KAKAO_CLIENT_SECRET
  },
  get UPSTASH_REDIS_REST_URL() {
    return getServerEnv().UPSTASH_REDIS_REST_URL
  },
  get UPSTASH_REDIS_REST_TOKEN() {
    return getServerEnv().UPSTASH_REDIS_REST_TOKEN
  },
  get DISCORD_WEBHOOK_URL() {
    return getServerEnv().DISCORD_WEBHOOK_URL
  },
  get RESEND_API_KEY() {
    return getServerEnv().RESEND_API_KEY
  },
  get RESEND_FROM_EMAIL() {
    return getServerEnv().RESEND_FROM_EMAIL
  },
  get TRIGGER_API_KEY() {
    return getServerEnv().TRIGGER_API_KEY
  },
  get WEBHOOK_SIGNING_SECRET() {
    return getServerEnv().WEBHOOK_SIGNING_SECRET
  },
  get CRON_SIGNING_SECRET() {
    return getServerEnv().CRON_SIGNING_SECRET
  },
  get NODE_ENV() {
    return getServerEnv().NODE_ENV
  },
  get isDev() {
    return getServerEnv().NODE_ENV === "development"
  },
  get isProd() {
    return getServerEnv().NODE_ENV === "production"
  },
}
