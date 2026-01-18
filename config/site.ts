/**
 * 사이트 기본 설정
 * 전역에서 사용되는 사이트 정보
 */

export const siteConfig = {
  // 기본 정보
  name: "Agency Starter Kit",
  description: "마케팅 대행사를 위한 풀스택 스타터 키트",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",

  // SEO
  ogImage: "/og-image.png",
  locale: "ko_KR",
  language: "ko",

  // 소셜 링크
  links: {
    github: "https://github.com",
    twitter: "https://twitter.com",
  },

  // 연락처
  contact: {
    email: "support@example.com",
    phone: "02-0000-0000",
  },

  // 회사 정보 (footer 등에 표시)
  company: {
    name: "Agency Inc.",
    address: "서울특별시 강남구",
    registration: "000-00-00000",
  },

  // 네비게이션
  navigation: {
    main: [
      { title: "홈", href: "/" },
      { title: "서비스", href: "/services" },
      { title: "사례", href: "/cases" },
      { title: "문의", href: "/contact" },
    ],
    dashboard: [
      { title: "대시보드", href: "/dashboard" },
      { title: "캠페인", href: "/dashboard/campaigns" },
      { title: "리드", href: "/dashboard/leads" },
      { title: "리포트", href: "/dashboard/reports" },
      { title: "설정", href: "/dashboard/settings" },
    ],
  },
}

export type SiteConfig = typeof siteConfig
