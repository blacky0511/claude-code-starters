/**
 * 전역 TypeScript 타입 정의
 */

// Prisma에서 생성된 타입 re-export
export type {
  User,
  Organization,
  Membership,
  Campaign,
  Lead,
  LeadNote,
  EventLog,
  AuditLog,
  WebhookLog,
  JobRun,
  Role,
  CampaignStatus,
  LeadStatus,
  NoteType,
  JobStatus,
} from "@prisma/client"

// API 응답 타입
export type ApiResponse<T = unknown> = {
  success: boolean
  data?: T
  error?: string
  details?: unknown
}

// 페이지네이션 응답 타입
export type PaginatedResponse<T> = {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// 검색 필터 타입
export type SearchParams = {
  page?: string
  limit?: string
  search?: string
  sortBy?: string
  sortOrder?: "asc" | "desc"
}

// 세션 유저 타입 (NextAuth 확장)
export type SessionUser = {
  id: string
  email: string
  name?: string | null
  image?: string | null
  organizationId?: string
  organizationRole?: import("@prisma/client").Role
}
