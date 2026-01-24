API 라우트를 생성해주세요.

## 입력 정보
- 경로: $ARGUMENTS (예: "org/[orgId]/invoices", "webhooks/stripe")

다음 정보를 사용자에게 물어보세요:
1. HTTP 메소드 (GET, POST, PUT, PATCH, DELETE 중 선택)
2. 필요한 권한 (아래 목록 참조)
3. 인증이 필요한지 여부 (공개 API인 경우 불필요)

## 권한 목록 (lib/permissions.ts 참조)
- org:read, org:update, org:delete, org:invite, org:manage_members
- campaign:read, campaign:create, campaign:update, campaign:delete
- lead:read, lead:update, lead:delete, lead:assign, lead:export
- report:read
- settings:read, settings:update

## 생성 규칙

### 1. 파일 위치
`app/api/{경로}/route.ts` 에 생성

### 2. 필수 패턴

```typescript
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requirePermission } from "@/lib/permissions"
import { checkRateLimit, RATE_LIMIT_PRESETS } from "@/lib/ratelimit"
import { getClientIp } from "@/lib/security"
import { z } from "zod"

// Zod 스키마 정의
const requestSchema = z.object({
  // 필드 정의
})

export async function {METHOD}(
  request: NextRequest,
  { params }: { params: Promise<{ orgId: string }> }
) {
  try {
    // 1. 파라미터 추출
    const { orgId } = await params

    // 2. 권한 체크 (인증 필요한 경우)
    const { userId, role } = await requirePermission(orgId, "{permission}")

    // 3. Rate Limit 체크
    const ip = await getClientIp()
    if (ip) {
      const rateLimit = await checkRateLimit(
        "api-{name}",
        ip,
        RATE_LIMIT_PRESETS.API_GENERAL
      )
      if (!rateLimit.success) {
        return NextResponse.json(
          { error: "너무 많은 요청입니다." },
          { status: 429 }
        )
      }
    }

    // 4. 요청 본문 파싱 및 검증 (POST/PUT/PATCH)
    const body = await request.json()
    const parseResult = requestSchema.safeParse(body)
    if (!parseResult.success) {
      return NextResponse.json(
        { error: "입력 데이터가 올바르지 않습니다.", details: parseResult.error.flatten() },
        { status: 400 }
      )
    }

    // 5. 비즈니스 로직
    // TODO: 구현

    // 6. 응답 반환
    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error("API 오류:", error)

    if (error instanceof Error && error.message.includes("권한")) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }

    return NextResponse.json(
      { error: "서버 오류가 발생했습니다." },
      { status: 500 }
    )
  }
}
```

### 3. Rate Limit 프리셋 (lib/ratelimit.ts)
- `FORM_SUBMIT`: 분당 5회 (폼 제출용)
- `API_GENERAL`: 분당 60회 (일반 API)
- `AUTH_ATTEMPT`: 15분당 5회 (로그인 시도)
- `EVENT_COLLECT`: 분당 100회 (이벤트 수집)

### 4. 스키마 파일
- 새 스키마가 필요하면 `schemas/` 디렉토리에 추가
- `schemas/index.ts`에 export 추가

## 참조 파일
- app/api/leads/route.ts - POST 예시 (리드 제출)
- app/api/events/route.ts - POST 예시 (이벤트 수집)
- lib/permissions.ts - 권한 체크 함수
- lib/ratelimit.ts - Rate Limiting
- lib/security.ts - IP 추출, 보안 유틸
