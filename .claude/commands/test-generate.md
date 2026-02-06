지정한 파일에 대한 테스트 코드를 생성해주세요.

## 입력 정보
- 대상 파일: $ARGUMENTS (예: "app/api/leads/route.ts", "lib/permissions.ts", "components/ui/button.tsx")

다음 정보를 사용자에게 물어보세요:
1. 테스트 범위 (단위 테스트만, 통합 테스트 포함, 전체)
2. 특별히 테스트하고 싶은 케이스가 있는지

## 테스트 프레임워크

이 프로젝트는 Vitest를 사용합니다. 설치되어 있지 않으면 안내:
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

`vitest.config.ts`가 없으면 생성을 제안하세요.

## 테스트 파일 생성 규칙

### 1. 파일 위치
- `{원본경로}/__tests__/{원본파일명}.test.ts(x)` 형식
- 예: `app/api/leads/route.ts` → `app/api/leads/__tests__/route.test.ts`
- 예: `lib/permissions.ts` → `lib/__tests__/permissions.test.ts`
- 예: `components/ui/button.tsx` → `components/ui/__tests__/button.test.tsx`

### 2. API 라우트 테스트 패턴

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest"
import { NextRequest } from "next/server"
import { GET, POST } from "../route"

// 모킹
vi.mock("@/lib/db", () => ({
  db: {
    // 필요한 모델 모킹
  },
}))

vi.mock("@/lib/permissions", () => ({
  requirePermission: vi.fn(),
}))

vi.mock("@/lib/ratelimit", () => ({
  checkRateLimit: vi.fn().mockResolvedValue({ success: true }),
  RATE_LIMIT_PRESETS: { API_GENERAL: {} },
}))

describe("API: /api/경로", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("GET", () => {
    it("권한이 있으면 목록을 반환해야 함", async () => {
      // 준비
      const { requirePermission } = await import("@/lib/permissions")
      vi.mocked(requirePermission).mockResolvedValue({ userId: "user-1", role: "ADMIN" })

      const request = new NextRequest("http://localhost/api/org/org-1/items")
      const params = Promise.resolve({ orgId: "org-1" })

      // 실행
      const response = await GET(request, { params })
      const data = await response.json()

      // 검증
      expect(response.status).toBe(200)
      expect(requirePermission).toHaveBeenCalledWith("org-1", expect.any(String))
    })

    it("권한이 없으면 403을 반환해야 함", async () => {
      const { requirePermission } = await import("@/lib/permissions")
      vi.mocked(requirePermission).mockRejectedValue(new Error("권한이 없습니다."))

      const request = new NextRequest("http://localhost/api/org/org-1/items")
      const params = Promise.resolve({ orgId: "org-1" })

      const response = await GET(request, { params })

      expect(response.status).toBe(403)
    })
  })

  describe("POST", () => {
    it("유효한 데이터로 생성되어야 함", async () => {
      // ...
    })

    it("유효하지 않은 데이터는 400을 반환해야 함", async () => {
      // ...
    })

    it("Rate Limit 초과 시 429를 반환해야 함", async () => {
      const { checkRateLimit } = await import("@/lib/ratelimit")
      vi.mocked(checkRateLimit).mockResolvedValue({ success: false, remaining: 0 })

      // ...
      expect(response.status).toBe(429)
    })
  })
})
```

### 3. 권한별 테스트 케이스 (RBAC)

```typescript
describe("권한별 테스트", () => {
  const roles = ["ADMIN", "MANAGER", "VIEWER"] as const

  describe.each(roles)("%s 역할", (role) => {
    it("역할에 맞는 권한을 가져야 함", async () => {
      const { requirePermission } = await import("@/lib/permissions")
      vi.mocked(requirePermission).mockResolvedValue({ userId: "user-1", role })

      // 역할별 동작 테스트
    })
  })

  it("ADMIN만 삭제할 수 있어야 함", async () => {
    // ADMIN 허용, MANAGER/VIEWER 거부 테스트
  })
})
```

### 4. Zod 스키마 테스트 패턴

```typescript
import { describe, it, expect } from "vitest"
import { createLeadSchema, updateLeadSchema } from "../lead"

describe("createLeadSchema", () => {
  it("유효한 데이터를 통과시켜야 함", () => {
    const validData = {
      name: "홍길동",
      email: "hong@example.com",
      phone: "010-1234-5678",
    }

    const result = createLeadSchema.safeParse(validData)
    expect(result.success).toBe(true)
  })

  it("필수 필드가 없으면 실패해야 함", () => {
    const invalidData = { name: "" }

    const result = createLeadSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })

  it("이메일 형식이 잘못되면 실패해야 함", () => {
    const invalidData = {
      name: "홍길동",
      email: "invalid-email",
    }

    const result = createLeadSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toContain("email")
  })

  it("전화번호 형식을 검증해야 함", () => {
    // 올바른 형식: 010-1234-5678, 01012345678
    // 잘못된 형식: 123-456-7890, abc
  })
})
```

### 5. React 컴포넌트 테스트 패턴

```tsx
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { ComponentName } from "../component-name"

// 필요한 Provider 모킹
const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
)

describe("ComponentName", () => {
  it("렌더링되어야 함", () => {
    render(<ComponentName />, { wrapper: Wrapper })
    expect(screen.getByText("예상 텍스트")).toBeInTheDocument()
  })

  it("사용자 상호작용에 반응해야 함", async () => {
    render(<ComponentName />, { wrapper: Wrapper })

    fireEvent.click(screen.getByRole("button", { name: "버튼명" }))

    await waitFor(() => {
      expect(screen.getByText("변경된 텍스트")).toBeInTheDocument()
    })
  })

  it("폼 제출이 동작해야 함", async () => {
    const onSubmit = vi.fn()
    render(<ComponentName onSubmit={onSubmit} />, { wrapper: Wrapper })

    fireEvent.change(screen.getByLabelText("이름"), {
      target: { value: "홍길동" },
    })
    fireEvent.submit(screen.getByRole("form"))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
        name: "홍길동",
      }))
    })
  })

  it("에러 상태를 표시해야 함", async () => {
    // 에러 발생 시 UI 테스트
  })

  it("로딩 상태를 표시해야 함", () => {
    // 로딩 중 UI 테스트
  })
})
```

### 6. 유틸 함수 테스트 패턴

```typescript
import { describe, it, expect } from "vitest"
import { utilFunction } from "../util"

describe("utilFunction", () => {
  it("정상 입력에 올바른 결과를 반환해야 함", () => {
    expect(utilFunction("input")).toBe("expected")
  })

  it("엣지 케이스를 처리해야 함", () => {
    expect(utilFunction("")).toBe("default")
    expect(utilFunction(null)).toBe("default")
    expect(utilFunction(undefined)).toBe("default")
  })

  it("에러를 적절히 발생시켜야 함", () => {
    expect(() => utilFunction("invalid")).toThrow("예상 에러 메시지")
  })
})
```

## 테스트 케이스 도출 규칙

### API 라우트
1. 정상 케이스 (Happy path)
2. 권한 없음 (403)
3. 인증 없음 (401)
4. 유효하지 않은 입력 (400)
5. 리소스 없음 (404)
6. Rate Limit 초과 (429)
7. 서버 오류 처리 (500)

### Zod 스키마
1. 유효한 데이터 통과
2. 필수 필드 누락
3. 타입 불일치
4. 형식 검증 (email, phone, url)
5. 길이/범위 제한
6. 커스텀 검증 규칙

### 컴포넌트
1. 초기 렌더링
2. Props 변화에 따른 렌더링
3. 사용자 상호작용 (클릭, 입력, 제출)
4. 로딩 상태
5. 에러 상태
6. 빈 상태

## 출력 형식

```
## 생성된 테스트 파일

- `{테스트 파일 경로}`

## 테스트 커버리지

| 테스트 케이스 | 설명 |
|--------------|------|
| ✅ 정상 케이스 | ... |
| ✅ 권한 없음 | ... |
| ✅ 유효하지 않은 입력 | ... |

## 실행 방법

\`\`\`bash
npm run test {테스트 파일 경로}
\`\`\`
```

## 참조 파일
- schemas/*.ts - Zod 스키마 (테스트 케이스 도출용)
- lib/permissions.ts - 권한 목록
- lib/ratelimit.ts - Rate Limit 프리셋
