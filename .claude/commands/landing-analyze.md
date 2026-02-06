랜딩 페이지를 분석하고 개선점을 제안해주세요.

## 입력 정보
- 분석 대상: $ARGUMENTS (예: "app/(public)/l/[slug]/page.tsx", "전체 랜딩 페이지", "components/marketing/")

기본값: 인자가 없으면 `app/(public)/l/[slug]/` 전체를 분석합니다.

다음 정보를 사용자에게 물어보세요:
1. 분석 초점 (SEO, 성능, UX, 접근성, 전체)
2. 타겟 사용자 또는 비즈니스 목표가 있는지

## 분석 항목

### 1. SEO 메타데이터 검사 🔍

**검사 대상**: `page.tsx`의 `generateMetadata`, `layout.tsx`
**필수 항목**:

```typescript
// ✅ 필수 메타데이터
export async function generateMetadata({ params }): Promise<Metadata> {
  return {
    title: "페이지 제목 | 브랜드명",      // 60자 이내
    description: "페이지 설명...",         // 160자 이내
    keywords: ["키워드1", "키워드2"],

    // Open Graph (소셜 공유)
    openGraph: {
      title: "소셜 공유 제목",
      description: "소셜 공유 설명",
      images: ["/og-image.png"],           // 1200x630 권장
      type: "website",
    },

    // Twitter Card
    twitter: {
      card: "summary_large_image",
      title: "Twitter 제목",
      description: "Twitter 설명",
      images: ["/twitter-image.png"],
    },

    // 추가 권장
    robots: {
      index: true,
      follow: true,
    },
    alternates: {
      canonical: "https://example.com/page",
    },
  }
}
```

**검사 항목**:
- [ ] title 존재 및 길이 (60자 이내)
- [ ] description 존재 및 길이 (160자 이내)
- [ ] og:image 존재 및 크기
- [ ] twitter:card 설정
- [ ] canonical URL 설정
- [ ] 동적 메타데이터 (캠페인별 커스텀)

### 2. Core Web Vitals 예측 ⚡

**LCP (Largest Contentful Paint)**
```
검사 항목:
- [ ] Hero 이미지에 priority 속성 사용
- [ ] next/image 사용 여부
- [ ] 폰트 최적화 (next/font)
- [ ] 서버 컴포넌트 활용
```

```typescript
// ✅ LCP 최적화
import Image from "next/image"

<Image
  src="/hero.jpg"
  alt="Hero"
  width={1200}
  height={600}
  priority           // LCP 요소에 필수
  placeholder="blur" // 로딩 UX
/>
```

**FID (First Input Delay) / INP**
```
검사 항목:
- [ ] 무거운 JS 번들 없음
- [ ] "use client" 최소화
- [ ] 인터랙티브 요소 응답성
```

**CLS (Cumulative Layout Shift)**
```
검사 항목:
- [ ] 이미지에 width/height 지정
- [ ] 폰트 로딩 시 레이아웃 시프트 방지
- [ ] 동적 콘텐츠 공간 예약
```

### 3. 폼 UX 분석 📝

**검사 대상**: 리드 폼 컴포넌트

```
필드 수 권장:
- 🟢 3-5개: 최적 (이름, 이메일, 전화번호)
- 🟡 6-8개: 주의 (전환율 감소 가능)
- 🔴 9개 이상: 위험 (높은 이탈률)
```

**검사 항목**:
- [ ] 필드 레이블 명확성
- [ ] 플레이스홀더 적절성
- [ ] 에러 메시지 친절함
- [ ] 실시간 유효성 검사
- [ ] 제출 버튼 CTA 명확성
- [ ] 로딩 상태 표시
- [ ] 성공 메시지/페이지

```typescript
// ✅ 좋은 폼 UX
<form>
  <label htmlFor="name">이름 *</label>
  <input
    id="name"
    placeholder="홍길동"
    aria-describedby="name-error"
    aria-invalid={errors.name ? "true" : "false"}
  />
  {errors.name && (
    <span id="name-error" role="alert" className="text-red-500">
      {errors.name.message}
    </span>
  )}
</form>
```

### 4. 모바일 최적화 검사 📱

**검사 항목**:
- [ ] viewport 메타 태그
- [ ] 반응형 레이아웃 (Tailwind breakpoints)
- [ ] 터치 타겟 크기 (최소 44x44px)
- [ ] 모바일 폰트 크기 (최소 16px)
- [ ] 가로 스크롤 없음

```typescript
// ✅ 터치 타겟 크기
<button className="min-h-[44px] min-w-[44px] px-4 py-2">
  제출하기
</button>

// ✅ 반응형 레이아웃
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  ...
</div>
```

### 5. 접근성 검사 (a11y) ♿

**WCAG 2.1 기준**:

```
레벨 A (필수):
- [ ] 모든 이미지에 alt 텍스트
- [ ] 폼 요소에 label 연결
- [ ] 키보드 내비게이션 가능
- [ ] 색상만으로 정보 전달하지 않음

레벨 AA (권장):
- [ ] 색상 대비 4.5:1 이상
- [ ] 포커스 표시 visible
- [ ] 건너뛰기 링크
- [ ] 제목 계층 구조 (h1 > h2 > h3)
```

```typescript
// ✅ 접근성 좋은 코드
<main>
  <a href="#main-content" className="sr-only focus:not-sr-only">
    본문으로 건너뛰기
  </a>

  <h1>캠페인 제목</h1>

  <section aria-labelledby="form-title">
    <h2 id="form-title">문의하기</h2>
    <form aria-describedby="form-description">
      <p id="form-description">* 필수 입력 항목입니다</p>
      ...
    </form>
  </section>
</main>

// ✅ 버튼 접근성
<button
  aria-label="메뉴 열기"
  aria-expanded={isOpen}
  aria-controls="mobile-menu"
>
  <MenuIcon aria-hidden="true" />
</button>
```

### 6. 콘텐츠 전략 분석 📊

**검사 항목**:
- [ ] 명확한 가치 제안 (Hero 섹션)
- [ ] 신뢰 지표 (로고, 후기, 통계)
- [ ] CTA 명확성과 위치
- [ ] 긴급성/희소성 요소
- [ ] FAQ 또는 반론 처리

## 출력 형식

```markdown
# 📊 랜딩 페이지 분석 리포트

**분석 대상**: {파일/경로}
**분석 일시**: YYYY-MM-DD HH:mm

## 📈 종합 점수

| 카테고리 | 점수 | 등급 |
|----------|------|------|
| SEO | 85/100 | 🟢 Good |
| 성능 (예측) | 70/100 | 🟡 Needs Work |
| 폼 UX | 90/100 | 🟢 Good |
| 모바일 | 80/100 | 🟢 Good |
| 접근성 | 60/100 | 🟠 Poor |

**종합**: 77/100 🟡

---

## 🔍 SEO 분석

### ✅ 통과

| 항목 | 상태 | 값 |
|------|------|-----|
| title | ✅ | "캠페인 제목 | 브랜드" (45자) |
| description | ✅ | "설명..." (120자) |
| og:image | ✅ | /images/og.png |

### ❌ 개선 필요

| 항목 | 문제 | 해결 방법 |
|------|------|----------|
| canonical | ❌ 없음 | `alternates.canonical` 추가 |
| twitter:card | ❌ 없음 | `twitter` 메타데이터 추가 |

---

## ⚡ 성능 분석 (Core Web Vitals 예측)

### LCP 요소 식별
- **예상 LCP**: Hero 이미지 (`/images/hero.jpg`)
- **현재 상태**: ⚠️ `priority` 속성 없음

### 권장 변경:
\`\`\`typescript
// 현재
<Image src="/hero.jpg" ... />

// 권장
<Image src="/hero.jpg" priority placeholder="blur" ... />
\`\`\`

---

## 📝 폼 UX 분석

**필드 수**: 4개 🟢

| 필드 | 레이블 | 에러 메시지 | 상태 |
|------|--------|------------|------|
| 이름 | ✅ | ✅ "이름을 입력해주세요" | 🟢 |
| 이메일 | ✅ | ❌ 기본 메시지 | 🟡 |
| 전화번호 | ✅ | ✅ | 🟢 |

---

## 📱 모바일 최적화

- [x] viewport 메타 태그 ✅
- [x] 반응형 그리드 ✅
- [ ] 터치 타겟 크기 ⚠️ 버튼 높이 36px (권장 44px)
- [x] 가로 스크롤 없음 ✅

---

## ♿ 접근성 분석

### 심각한 문제 🔴
1. **대비 부족**: `.text-gray-400` 배경 `white`에서 대비 2.5:1
   - 해결: `text-gray-600` 이상 사용

### 경고 🟡
1. **alt 텍스트 부족**: `hero-image.jpg`
2. **포커스 표시 없음**: `.btn-primary`

---

## 📋 개선 우선순위

### 즉시 수정 (Critical)
1. 접근성: 색상 대비 개선
2. 성능: Hero 이미지 priority 추가

### 권장 (High)
1. SEO: canonical URL 추가
2. 폼: 에러 메시지 개선

### 개선 (Medium)
1. 모바일: 터치 타겟 크기 증가
2. 접근성: 건너뛰기 링크 추가

---

## 📚 참고 자료

- [Next.js Metadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
- [Core Web Vitals](https://web.dev/vitals/)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
```

## 참조 파일
- app/(public)/l/[slug]/page.tsx - 랜딩 페이지
- components/marketing/* - 마케팅 컴포넌트
- components/forms/lead-form.tsx - 리드 폼
- lib/tracking.ts - UTM 트래킹
