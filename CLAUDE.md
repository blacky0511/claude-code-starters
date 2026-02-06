# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 언어 규칙

- 모든 대화, 코드 주석, 커밋 메시지, 문서는 한국어로 작성
- 변수/함수명은 영어 (camelCase 사용)
- 사용자는 개발 입문자임 - 전문 용어 사용 시 쉽게 풀어서 설명

## 주요 명령어

```bash
npm run dev          # 개발 서버 실행 (Turbopack)
npm run build        # Prisma generate + Next.js 빌드
npm run typecheck    # TypeScript 타입 체크
npm run lint         # ESLint 실행
npm run format       # Prettier 포맷팅

# 데이터베이스
npm run db:generate  # Prisma 클라이언트 생성
npm run db:push      # 스키마를 DB에 적용 (개발용)
npm run db:migrate   # 마이그레이션 생성 및 적용
npm run db:studio    # Prisma Studio 실행 (DB GUI)
```

## 아키텍처

### 멀티테넌시 구조
Organization을 중심으로 모든 데이터가 격리됨. User는 여러 Organization에 속할 수 있으며 각각 다른 Role을 가짐.

```
User ──┬── Membership ──── Organization
       │        │
       │        └── Role (ADMIN | MANAGER | VIEWER)
       │
       └── 여러 조직에 속할 수 있음
```

### App Router 구조
```
app/
├── (auth)/        # 로그인/회원가입 (미인증 사용자)
├── (dashboard)/   # 대시보드 (인증 필요)
├── (public)/l/[slug]/  # 캠페인 랜딩 페이지 (공개)
└── api/           # API 라우트
```

### 핵심 라이브러리 (lib/)
- `auth.ts` - NextAuth v5 설정 (Google, GitHub, Credentials)
- `permissions.ts` - RBAC 권한 체크 (hasPermission, requirePermission)
- `db.ts` - Prisma 클라이언트 싱글톤
- `redis.ts` - Upstash Redis 클라이언트 + 캐싱 헬퍼
- `ratelimit.ts` - Rate Limiting (FORM_SUBMIT, API_GENERAL 프리셋)
- `tracking.ts` - UTM/Click ID 파싱
- `security.ts` - HMAC 검증, 허니팟 체크, Origin 검증

### Zod 스키마 (schemas/)
모든 폼 검증과 API 입력 검증은 `schemas/` 디렉토리의 Zod 스키마 사용.
- `common.ts` - 공통 (phone, email, slug, cuid)
- `lead.ts` - 리드 폼 제출, 상태 변경
- `campaign.ts` - 캠페인/랜딩 설정
- `organization.ts` - 조직/멤버 관리

### 권한 체크 패턴
```typescript
import { requirePermission } from "@/lib/permissions"

// 서버 액션/API에서 사용
const { userId, role } = await requirePermission(organizationId, "lead:update")
```

### 랜딩 페이지 흐름
1. `/l/[slug]` - 캠페인 랜딩 페이지
2. `POST /api/leads` - 리드 제출 (스팸 체크, Rate Limit)
3. Trigger.dev 백그라운드 작업 - Discord 알림, 자동 응답 이메일

## 기술 스택

- Next.js 16 (App Router) + React 19
- Tailwind CSS 4 + shadcn/ui
- Prisma 7 + MariaDB
- NextAuth v5 (JWT 세션)
- Zod v4
- Upstash Redis (Rate Limiting)
- Trigger.dev v4 (백그라운드 작업)
- Resend (이메일)

## 커스텀 커맨드

`.claude/commands/` 폴더에 정의된 커맨드:

| 커맨드 | 설명 |
|--------|------|
| `/api-route` | 권한 체크, Rate Limiting 포함된 API 라우트 생성 |
| `/trigger-job` | Trigger.dev 백그라운드 작업 생성 (이벤트/크론) |
| `/new-feature` | 풀스택 기능 스캐폴딩 (스키마, API, 페이지, 컴포넌트) |
| `/commit` | 현재 변경사항 분석 및 커밋 생성 |
| `/test-generate` | API, 컴포넌트, 유틸 함수에 대한 테스트 코드 생성 (Vitest) |
| `/security-audit` | 권한 체크, Rate Limit, 인젝션 등 보안 검사 리포트 |
| `/landing-analyze` | SEO, 성능, 접근성 등 랜딩 페이지 분석 리포트 |

## 환경 변수

필수 환경 변수 (`.env.local`):
```
DATABASE_URL          # MariaDB 연결 문자열
NEXTAUTH_SECRET       # 인증 시크릿 (openssl rand -base64 32)
NEXTAUTH_URL          # 앱 URL
UPSTASH_REDIS_REST_*  # Rate Limiting용 Redis
```
