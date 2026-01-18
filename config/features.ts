/**
 * 기능 플래그 설정
 * 환경별로 기능을 켜고 끌 수 있습니다.
 */

export const featuresConfig = {
  // 인증 관련
  auth: {
    // 소셜 로그인 활성화 여부
    googleLogin: !!process.env.GOOGLE_CLIENT_ID,
    githubLogin: !!process.env.GITHUB_CLIENT_ID,
    kakaoLogin: !!process.env.KAKAO_CLIENT_ID,
    // 이메일/비밀번호 로그인
    credentialsLogin: true,
    // 회원가입 허용
    allowRegistration: true,
  },

  // 알림 관련
  notifications: {
    // 디스코드 알림
    discord: !!process.env.DISCORD_WEBHOOK_URL,
    // 이메일 알림
    email: !!process.env.RESEND_API_KEY,
    // 슬랙 알림 (추후 추가)
    slack: false,
  },

  // 자동화 관련
  automation: {
    // Trigger.dev 활성화
    triggerDev: !!process.env.TRIGGER_API_KEY,
    // 리드 자동 회신
    autoReply: true,
    // 미처리 리마인더
    leadReminder: true,
    // 일일 리포트
    dailyReport: true,
  },

  // 분석 관련
  analytics: {
    // Vercel Analytics
    vercel: true,
    // PostHog (추후 추가)
    posthog: false,
    // Google Analytics (추후 추가)
    googleAnalytics: false,
  },

  // 보안 관련
  security: {
    // Rate limiting
    rateLimit: !!process.env.UPSTASH_REDIS_REST_URL,
    // 웹훅 서명 검증
    webhookSignature: !!process.env.WEBHOOK_SIGNING_SECRET,
    // 감사 로그
    auditLog: true,
  },

  // 실험적 기능
  experimental: {
    // A/B 테스트
    abTesting: false,
    // AI 리드 스코어링
    aiScoring: false,
  },
}

export type FeaturesConfig = typeof featuresConfig

/**
 * 기능 활성화 여부 확인 헬퍼
 */
export function isFeatureEnabled(
  category: keyof FeaturesConfig,
  feature: string
): boolean {
  const categoryConfig = featuresConfig[category] as Record<string, boolean>
  return categoryConfig?.[feature] ?? false
}
