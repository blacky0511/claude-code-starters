Trigger.dev 백그라운드 작업을 생성해주세요.

## 입력 정보
- 작업명: $ARGUMENTS (예: "invoice-reminder", "weekly-report")

다음 정보를 사용자에게 물어보세요:
1. 트리거 타입: event (이벤트 기반) 또는 cron (정기 실행)
2. cron인 경우: 실행 주기 (예: "매일 오전 10시", "매주 월요일 9시")
3. 알림 방식: Discord, 이메일, 둘 다, 없음

## 생성 규칙

### 1. 파일 위치
`trigger/jobs/{작업명}.ts` 에 생성

### 2. 이벤트 기반 작업 템플릿

```typescript
/**
 * Trigger.dev 작업: {작업 설명}
 */

import { db } from "@/lib/db"
import { sendLeadNotification } from "@/lib/discord"

// Payload 타입 정의
interface {JobName}Payload {
  organizationId: string
  // 필요한 필드 추가
}

// 결과 타입 정의
interface {JobName}Result {
  success: boolean
  error?: string
}

/**
 * {작업명} 핸들러
 */
export async function handle{JobName}(
  payload: {JobName}Payload
): Promise<{JobName}Result> {
  try {
    // 1. 입력 검증
    if (!payload.organizationId) {
      return { success: false, error: "organizationId가 필요합니다." }
    }

    // 2. 비즈니스 로직
    // TODO: 구현

    // 3. 작업 기록
    await db.jobRun.create({
      data: {
        jobName: "{작업명}",
        status: "COMPLETED",
        input: payload as object,
        output: { /* 결과 */ },
        startedAt: new Date(),
        completedAt: new Date(),
      },
    })

    return { success: true }
  } catch (error) {
    console.error("[{작업명}] 작업 실패:", error)

    await db.jobRun.create({
      data: {
        jobName: "{작업명}",
        status: "FAILED",
        input: payload as object,
        error: error instanceof Error ? error.message : String(error),
      },
    }).catch(() => {})

    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

/**
 * Trigger.dev v4 작업 정의 예시
 *
 * @example
 * import { task } from "@trigger.dev/sdk/v3"
 *
 * export const {jobName}Task = task({
 *   id: "{작업명}",
 *   run: async (payload: {JobName}Payload) => {
 *     return handle{JobName}(payload)
 *   },
 * })
 */
```

### 3. 크론 기반 작업 템플릿

```typescript
/**
 * Trigger.dev 작업: {작업 설명}
 *
 * 스케줄: {cron 설명}
 */

import { db } from "@/lib/db"
import { sendDailySummary } from "@/lib/discord"
import { sendDailyReportEmail } from "@/lib/email"

interface {JobName}Payload {
  organizationId?: string  // 특정 조직만 실행할 때
  date?: string           // YYYY-MM-DD
}

interface {JobName}Result {
  success: boolean
  processed: number
  results: Array<{
    orgId: string
    success: boolean
    error?: string
  }>
}

/**
 * {작업명} 핸들러
 */
export async function handle{JobName}(
  payload?: {JobName}Payload
): Promise<{JobName}Result> {
  const startTime = new Date()
  const results: {JobName}Result["results"] = []

  try {
    // 1. 대상 조직 조회
    const organizations = payload?.organizationId
      ? [await db.organization.findUnique({ where: { id: payload.organizationId } })]
      : await db.organization.findMany({ select: { id: true, name: true, settings: true } })

    // 2. 각 조직별 처리
    for (const org of organizations) {
      if (!org) continue

      try {
        // TODO: 조직별 비즈니스 로직
        results.push({ orgId: org.id, success: true })
      } catch (orgError) {
        console.error(`[{작업명}] 조직 ${org.id} 처리 실패:`, orgError)
        results.push({
          orgId: org.id,
          success: false,
          error: String(orgError),
        })
      }
    }

    // 3. 작업 기록
    await db.jobRun.create({
      data: {
        jobName: "{작업명}",
        status: "COMPLETED",
        input: payload as object || {},
        output: { processed: results.length, results },
        startedAt: startTime,
        completedAt: new Date(),
      },
    })

    return { success: true, processed: results.length, results }
  } catch (error) {
    console.error("[{작업명}] 작업 실패:", error)

    await db.jobRun.create({
      data: {
        jobName: "{작업명}",
        status: "FAILED",
        error: error instanceof Error ? error.message : String(error),
        startedAt: startTime,
      },
    }).catch(() => {})

    return { success: false, processed: 0, results }
  }
}

/**
 * Trigger.dev v4 스케줄 작업 예시
 *
 * @example
 * import { schedules } from "@trigger.dev/sdk/v3"
 *
 * export const {jobName}Schedule = schedules.task({
 *   id: "{작업명}",
 *   cron: "{cron 표현식}", // UTC 기준
 *   run: async () => {
 *     return handle{JobName}()
 *   },
 * })
 */
```

### 4. 자주 사용하는 cron 표현식 (UTC 기준)
- `0 1 * * *` - 매일 오전 10시 KST (UTC 1시)
- `0 0 * * 1` - 매주 월요일 오전 9시 KST
- `0 */6 * * *` - 6시간마다
- `*/30 * * * *` - 30분마다

### 5. JobRun 상태
- PENDING: 대기 중
- RUNNING: 실행 중
- COMPLETED: 완료
- FAILED: 실패

## 참조 파일
- trigger/jobs/daily-summary.ts - 크론 작업 예시
- trigger/jobs/lead-discord.ts - 이벤트 작업 예시
- trigger/jobs/lead-auto-reply.ts - 이메일 발송 예시
- lib/discord.ts - Discord 알림 함수
- lib/email.ts - 이메일 발송 함수
