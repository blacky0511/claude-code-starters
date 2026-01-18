import { handlers } from "@/lib/auth"

/**
 * NextAuth.js API 라우트
 * /api/auth/* 경로에서 인증 처리
 */
export const { GET, POST } = handlers
