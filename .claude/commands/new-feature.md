새로운 풀스택 기능을 스캐폴딩해주세요.

## 입력 정보
- 기능명: $ARGUMENTS (예: "invoice", "project", "task")

다음 정보를 사용자에게 물어보세요:
1. 기능 설명 (한 줄)
2. 주요 필드 (예: name, description, status)
3. 권한 레벨: ADMIN만, MANAGER 이상, 모든 멤버

## 생성될 파일 목록

기능명이 `{feature}`인 경우:

```
schemas/{feature}.ts                                    # Zod 스키마
app/api/org/[orgId]/{features}/route.ts                # 목록/생성 API
app/api/org/[orgId]/{features}/[{feature}Id]/route.ts  # 상세/수정/삭제 API
app/(dashboard)/org/[orgId]/{features}/page.tsx        # 목록 페이지
app/(dashboard)/org/[orgId]/{features}/[{feature}Id]/page.tsx  # 상세 페이지
app/(dashboard)/org/[orgId]/{features}/new/page.tsx    # 생성 페이지
components/features/{feature}/{feature}-list.tsx       # 목록 컴포넌트
components/features/{feature}/{feature}-form.tsx       # 폼 컴포넌트
```

## 생성 규칙

### 1. Zod 스키마 (schemas/{feature}.ts)

```typescript
import { z } from "zod"
import { cuidSchema, paginationSchema } from "./common"

/**
 * {Feature} 관련 Zod 스키마
 */

// 생성
export const create{Feature}Schema = z.object({
  name: z.string().min(1, "이름을 입력해주세요").max(100),
  description: z.string().max(500).optional(),
  // 필요한 필드 추가
})

export type Create{Feature}Input = z.infer<typeof create{Feature}Schema>

// 수정
export const update{Feature}Schema = create{Feature}Schema.partial()

export type Update{Feature}Input = z.infer<typeof update{Feature}Schema>

// 목록 필터
export const {feature}FilterSchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  ...paginationSchema.shape,
})

export type {Feature}FilterInput = z.infer<typeof {feature}FilterSchema>
```

**중요**: `schemas/index.ts`에 export 추가:
```typescript
export * from "./{feature}"
```

### 2. API 라우트 - 목록/생성 (app/api/org/[orgId]/{features}/route.ts)

```typescript
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { requirePermission } from "@/lib/permissions"
import { checkRateLimit, RATE_LIMIT_PRESETS } from "@/lib/ratelimit"
import { getClientIp } from "@/lib/security"
import { create{Feature}Schema, {feature}FilterSchema } from "@/schemas"

/**
 * GET /api/org/[orgId]/{features}
 * {Feature} 목록 조회
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orgId: string }> }
) {
  try {
    const { orgId } = await params
    await requirePermission(orgId, "{feature}:read")

    const searchParams = request.nextUrl.searchParams
    const filter = {feature}FilterSchema.parse({
      search: searchParams.get("search"),
      status: searchParams.get("status"),
      page: searchParams.get("page"),
      limit: searchParams.get("limit"),
    })

    const { page = 1, limit = 20, search, ...rest } = filter
    const skip = (page - 1) * limit

    const [items, total] = await Promise.all([
      db.{feature}.findMany({
        where: {
          organizationId: orgId,
          ...(search && {
            OR: [
              { name: { contains: search } },
              { description: { contains: search } },
            ],
          }),
          ...rest,
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      db.{feature}.count({ where: { organizationId: orgId } }),
    ])

    return NextResponse.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  } catch (error) {
    console.error("{Feature} 목록 조회 오류:", error)
    return NextResponse.json({ error: "서버 오류가 발생했습니다." }, { status: 500 })
  }
}

/**
 * POST /api/org/[orgId]/{features}
 * {Feature} 생성
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orgId: string }> }
) {
  try {
    const { orgId } = await params
    const { userId } = await requirePermission(orgId, "{feature}:create")

    const ip = await getClientIp()
    if (ip) {
      const rateLimit = await checkRateLimit("{feature}-create", ip, RATE_LIMIT_PRESETS.API_GENERAL)
      if (!rateLimit.success) {
        return NextResponse.json({ error: "너무 많은 요청입니다." }, { status: 429 })
      }
    }

    const body = await request.json()
    const parseResult = create{Feature}Schema.safeParse(body)
    if (!parseResult.success) {
      return NextResponse.json(
        { error: "입력 데이터가 올바르지 않습니다.", details: parseResult.error.flatten() },
        { status: 400 }
      )
    }

    const item = await db.{feature}.create({
      data: {
        ...parseResult.data,
        organizationId: orgId,
        createdById: userId,
      },
    })

    return NextResponse.json({ success: true, data: item }, { status: 201 })
  } catch (error) {
    console.error("{Feature} 생성 오류:", error)
    return NextResponse.json({ error: "서버 오류가 발생했습니다." }, { status: 500 })
  }
}
```

### 3. 목록 페이지 (app/(dashboard)/org/[orgId]/{features}/page.tsx)

```tsx
import { Suspense } from "react"
import { requirePermission } from "@/lib/permissions"
import { {Feature}List } from "@/components/features/{feature}/{feature}-list"

interface Props {
  params: Promise<{ orgId: string }>
}

export default async function {Feature}sPage({ params }: Props) {
  const { orgId } = await params
  await requirePermission(orgId, "{feature}:read")

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{Feature} 관리</h1>
        <a
          href={`/org/${orgId}/{features}/new`}
          className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90"
        >
          새 {Feature} 만들기
        </a>
      </div>

      <Suspense fallback={<div>로딩 중...</div>}>
        <{Feature}List orgId={orgId} />
      </Suspense>
    </div>
  )
}
```

### 4. 목록 컴포넌트 (components/features/{feature}/{feature}-list.tsx)

```tsx
"use client"

import { useQuery } from "@tanstack/react-query"

interface Props {
  orgId: string
}

export function {Feature}List({ orgId }: Props) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["{features}", orgId],
    queryFn: async () => {
      const res = await fetch(`/api/org/${orgId}/{features}`)
      if (!res.ok) throw new Error("목록을 불러올 수 없습니다.")
      return res.json()
    },
  })

  if (isLoading) return <div>로딩 중...</div>
  if (error) return <div>오류: {error.message}</div>

  return (
    <div className="grid gap-4">
      {data?.items?.map((item: any) => (
        <div key={item.id} className="rounded-lg border p-4">
          <h3 className="font-semibold">{item.name}</h3>
          {item.description && (
            <p className="text-sm text-muted-foreground">{item.description}</p>
          )}
        </div>
      ))}
      {data?.items?.length === 0 && (
        <p className="text-center text-muted-foreground">데이터가 없습니다.</p>
      )}
    </div>
  )
}
```

### 5. 권한 추가 (lib/permissions.ts)

새 기능 추가 시 Permission 타입에 추가:
```typescript
export type Permission =
  // ... 기존 권한
  | "{feature}:read"
  | "{feature}:create"
  | "{feature}:update"
  | "{feature}:delete"
```

`rolePermissions`에도 역할별 권한 추가.

### 6. Prisma 모델 (prisma/schema.prisma)

```prisma
model {Feature} {
  id             String       @id @default(cuid())
  organizationId String

  name           String
  description    String?
  status         String       @default("ACTIVE")

  createdById    String?
  createdBy      User?        @relation(fields: [createdById], references: [id])
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  @@index([organizationId])
  @@map("{features}")
}
```

**주의**: Prisma 스키마 수정 후:
```bash
npm run db:generate   # 클라이언트 재생성
npm run db:push       # 스키마 적용 (개발)
```

## 멀티테넌시 주의사항
- 모든 쿼리에 `organizationId` 조건 필수
- `requirePermission()`으로 권한 체크
- 데이터 생성 시 `organizationId` 포함

## 참조 파일
- schemas/lead.ts - Zod 스키마 패턴
- schemas/campaign.ts - 복잡한 스키마 예시
- app/api/leads/route.ts - API 패턴
- app/(dashboard)/org/[orgId]/leads/page.tsx - 페이지 구조
- lib/permissions.ts - 권한 정의
