import { z } from "zod"

/**
 * 공통 Zod 스키마
 * 여러 곳에서 재사용되는 기본 스키마들
 */

// 한국 전화번호 (하이픈 있거나 없거나)
export const phoneSchema = z
  .string()
  .regex(
    /^01[0-9]-?[0-9]{3,4}-?[0-9]{4}$/,
    "올바른 휴대폰 번호를 입력해주세요"
  )
  .transform((val) => val.replace(/-/g, "")) // 하이픈 제거

// 이메일
export const emailSchema = z
  .string()
  .email("올바른 이메일 주소를 입력해주세요")
  .toLowerCase()
  .trim()

// 비밀번호 (최소 8자, 영문+숫자 조합)
export const passwordSchema = z
  .string()
  .min(8, "비밀번호는 최소 8자 이상이어야 합니다")
  .regex(
    /^(?=.*[A-Za-z])(?=.*\d)/,
    "비밀번호는 영문과 숫자를 포함해야 합니다"
  )

// 이름 (2-50자)
export const nameSchema = z
  .string()
  .min(2, "이름은 최소 2자 이상이어야 합니다")
  .max(50, "이름은 최대 50자까지 가능합니다")
  .trim()

// 슬러그 (URL용, 영문+숫자+하이픈)
export const slugSchema = z
  .string()
  .min(2, "슬러그는 최소 2자 이상이어야 합니다")
  .max(50, "슬러그는 최대 50자까지 가능합니다")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "슬러그는 영문 소문자, 숫자, 하이픈만 사용 가능합니다"
  )

// ID (cuid)
export const cuidSchema = z.string().cuid()

// 페이지네이션
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

// 정렬
export const sortSchema = z.object({
  sortBy: z.string().optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
})

// 날짜 범위
export const dateRangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})

// UTM 파라미터
export const utmSchema = z.object({
  utm_source: z.string().optional(),
  utm_medium: z.string().optional(),
  utm_campaign: z.string().optional(),
  utm_content: z.string().optional(),
  utm_term: z.string().optional(),
})

// 클릭 ID
export const clickIdSchema = z.object({
  gclid: z.string().optional(),
  fbclid: z.string().optional(),
  wbraid: z.string().optional(),
  gbraid: z.string().optional(),
})
