지정한 범위의 코드에 대해 보안 검사를 수행해주세요.

## 입력 정보
- 검사 범위: $ARGUMENTS (예: "app/api/", "전체", "lib/", "app/api/leads")

기본값: 인자가 없으면 `app/api/`와 `lib/` 전체를 검사합니다.

다음 정보를 사용자에게 물어보세요:
1. 검사 깊이 (빠른 검사, 상세 검사)
2. 특별히 우려되는 보안 항목이 있는지

## 검사 항목

### 1. 권한 체크 누락 🔐

**검사 대상**: `app/api/**/*.ts`, 서버 액션
**규칙**: 모든 인증 필요 API는 `requirePermission()` 또는 `auth()` 호출 필수

```typescript
// ❌ 잘못된 예 - 권한 체크 없음
export async function GET(request: NextRequest) {
  const data = await db.lead.findMany() // 위험!
  return NextResponse.json(data)
}

// ✅ 올바른 예
export async function GET(request: NextRequest, { params }) {
  const { orgId } = await params
  await requirePermission(orgId, "lead:read") // 권한 체크
  const data = await db.lead.findMany({ where: { organizationId: orgId } })
  return NextResponse.json(data)
}
```

**예외**: 공개 API (`/api/leads` POST, `/api/events` POST, `/api/health`)

### 2. organizationId 필터링 누락 🏢

**검사 대상**: 모든 Prisma 쿼리
**규칙**: 멀티테넌시 모델 쿼리 시 `organizationId` 조건 필수

```typescript
// ❌ 잘못된 예 - 다른 조직 데이터 노출 위험
const leads = await db.lead.findMany({
  where: { status: "NEW" }
})

// ✅ 올바른 예
const leads = await db.lead.findMany({
  where: {
    organizationId: orgId,  // 필수!
    status: "NEW"
  }
})
```

**멀티테넌시 모델 목록**: Lead, Campaign, Landing, Membership, Invitation 등 (organizationId 필드를 가진 모델)

### 3. Rate Limiting 미적용 🚦

**검사 대상**: `app/api/**/*.ts`
**규칙**: 공개 API, 리소스 생성/수정 API에 Rate Limit 필수

```typescript
// ❌ 잘못된 예 - Rate Limit 없음
export async function POST(request: NextRequest) {
  const data = await db.lead.create({ ... })
}

// ✅ 올바른 예
export async function POST(request: NextRequest) {
  const ip = await getClientIp()
  if (ip) {
    const rateLimit = await checkRateLimit("lead-create", ip, RATE_LIMIT_PRESETS.FORM_SUBMIT)
    if (!rateLimit.success) {
      return NextResponse.json({ error: "너무 많은 요청입니다." }, { status: 429 })
    }
  }
  // ...
}
```

**프리셋 (lib/ratelimit.ts)**:
- `FORM_SUBMIT`: 분당 5회 (폼 제출)
- `API_GENERAL`: 분당 60회 (일반 API)
- `AUTH_ATTEMPT`: 15분당 5회 (로그인)
- `EVENT_COLLECT`: 분당 100회 (이벤트)

### 4. 환경 변수 노출 위험 🔑

**검사 대상**: 클라이언트 컴포넌트, `"use client"` 파일
**규칙**: `NEXT_PUBLIC_` 없는 환경 변수는 서버에서만 사용

```typescript
// ❌ 잘못된 예 - 클라이언트에서 비밀 키 노출
"use client"
const apiKey = process.env.STRIPE_SECRET_KEY // 노출 위험!

// ✅ 올바른 예
"use client"
const publicKey = process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY // OK
```

**민감한 변수 목록**: `*_SECRET`, `*_KEY` (NEXT_PUBLIC 아닌 것), `DATABASE_URL`, `NEXTAUTH_SECRET`

### 5. SQL 인젝션 패턴 💉

**검사 대상**: Prisma 쿼리, raw SQL
**규칙**: 사용자 입력을 직접 쿼리에 삽입 금지

```typescript
// ❌ 잘못된 예
const result = await db.$queryRaw`SELECT * FROM users WHERE name = ${userInput}`

// ✅ 올바른 예 - Prisma ORM 사용
const result = await db.user.findMany({
  where: { name: userInput }
})

// ✅ 파라미터화된 쿼리
const result = await db.$queryRaw`SELECT * FROM users WHERE name = ${Prisma.sql`${userInput}`}`
```

### 6. XSS 패턴 🎭

**검사 대상**: React 컴포넌트
**규칙**: `dangerouslySetInnerHTML` 사용 시 반드시 새니타이즈

```typescript
// ❌ 잘못된 예
<div dangerouslySetInnerHTML={{ __html: userContent }} />

// ✅ 올바른 예 - DOMPurify 등으로 새니타이즈
import DOMPurify from "dompurify"
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(userContent) }} />

// ✅ 더 좋은 예 - 가능하면 일반 텍스트 사용
<p>{userContent}</p>
```

### 7. 안전하지 않은 리다이렉트 🔀

**검사 대상**: `redirect()`, `NextResponse.redirect()`
**규칙**: 사용자 입력 기반 리다이렉트 시 화이트리스트 검증

```typescript
// ❌ 잘못된 예 - Open Redirect 취약점
const returnUrl = request.nextUrl.searchParams.get("returnUrl")
return NextResponse.redirect(returnUrl) // 피싱 사이트로 유도 가능

// ✅ 올바른 예
const returnUrl = request.nextUrl.searchParams.get("returnUrl")
const safeUrl = returnUrl?.startsWith("/") ? returnUrl : "/dashboard"
return NextResponse.redirect(new URL(safeUrl, request.url))
```

### 8. 인증 세션 검증 🎫

**검사 대상**: 서버 컴포넌트, API 라우트
**규칙**: 민감한 작업 전 세션 유효성 재확인

```typescript
// ✅ 올바른 패턴
import { auth } from "@/lib/auth"

export default async function ProtectedPage() {
  const session = await auth()
  if (!session) {
    redirect("/login")
  }
  // ...
}
```

## 검사 제외 항목

다음은 검사에서 제외:
- `node_modules/`
- `.next/`
- `*.test.ts`, `*.spec.ts`
- `__tests__/`

## 출력 형식

```markdown
# 🔒 보안 검사 리포트

**검사 일시**: YYYY-MM-DD HH:mm
**검사 범위**: {범위}
**검사 파일 수**: N개

## 📊 요약

| 심각도 | 발견 건수 |
|--------|----------|
| 🔴 심각 (Critical) | N |
| 🟠 높음 (High) | N |
| 🟡 중간 (Medium) | N |
| 🔵 낮음 (Low) | N |

## 🔴 심각 (Critical)

### 1. 권한 체크 누락
**파일**: `app/api/org/[orgId]/leads/route.ts:15`
**설명**: GET 핸들러에서 requirePermission 호출 없음
**영향**: 인증되지 않은 사용자가 데이터에 접근 가능
**해결 방법**:
\`\`\`typescript
// 추가 필요
await requirePermission(orgId, "lead:read")
\`\`\`

---

## 🟠 높음 (High)

### 1. organizationId 필터링 누락
...

## 🟡 중간 (Medium)

### 1. Rate Limiting 미적용
...

## 🔵 낮음 (Low)

### 1. 하드코딩된 값
...

## ✅ 통과한 검사

- [x] SQL 인젝션 패턴 없음
- [x] XSS 취약점 없음
- [x] 환경 변수 노출 없음

## 📝 권장 사항

1. ...
2. ...
```

## 심각도 기준

| 심각도 | 설명 |
|--------|------|
| 🔴 Critical | 즉시 수정 필요. 데이터 유출, 권한 우회 가능 |
| 🟠 High | 빠른 수정 필요. 잠재적 보안 위험 |
| 🟡 Medium | 수정 권장. 보안 강화에 도움 |
| 🔵 Low | 개선 사항. 모범 사례 권장 |

## 참조 파일
- lib/permissions.ts - 권한 체크 함수
- lib/ratelimit.ts - Rate Limiting
- lib/security.ts - 보안 유틸
- lib/auth.ts - 인증 설정
- schemas/*.ts - 입력 검증 스키마
