import type { Metadata } from "next"

/**
 * SEO 유틸리티
 * 메타태그 생성, Open Graph 설정 등
 */

type SeoConfig = {
  title: string
  description: string
  keywords?: string[]
  image?: string
  url?: string
  type?: "website" | "article"
  noIndex?: boolean
}

/**
 * 기본 사이트 메타데이터 설정값
 * config/site.ts에서 가져와야 하지만, 순환 참조 방지를 위해 여기서 정의
 */
const defaultSeo = {
  siteName: "Agency Starter Kit",
  siteUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  defaultImage: "/og-image.png",
  twitterHandle: "@agency",
  locale: "ko_KR",
}

/**
 * 페이지별 메타데이터 생성
 */
export function generateMetadata(config: SeoConfig): Metadata {
  const { title, description, keywords, image, url, type = "website", noIndex } = config

  const fullTitle = title.includes(defaultSeo.siteName)
    ? title
    : `${title} | ${defaultSeo.siteName}`

  const imageUrl = image || defaultSeo.defaultImage
  const canonicalUrl = url || defaultSeo.siteUrl

  return {
    title: fullTitle,
    description,
    keywords: keywords?.join(", "),
    authors: [{ name: defaultSeo.siteName }],
    creator: defaultSeo.siteName,
    publisher: defaultSeo.siteName,
    metadataBase: new URL(defaultSeo.siteUrl),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: defaultSeo.siteName,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      locale: defaultSeo.locale,
      type,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [imageUrl],
      creator: defaultSeo.twitterHandle,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
  }
}

/**
 * 캠페인 랜딩 페이지용 메타데이터 생성
 */
export function generateCampaignMetadata(campaign: {
  name: string
  description?: string | null
  landingConfig?: {
    seo?: {
      title?: string
      description?: string
      keywords?: string[]
      ogImage?: string
    }
  }
  slug: string
}): Metadata {
  const seo = campaign.landingConfig?.seo || {}

  return generateMetadata({
    title: seo.title || campaign.name,
    description: seo.description || campaign.description || `${campaign.name} 상담 문의`,
    keywords: seo.keywords || [campaign.name, "상담", "문의"],
    image: seo.ogImage,
    url: `${defaultSeo.siteUrl}/l/${campaign.slug}`,
  })
}

/**
 * JSON-LD 구조화 데이터 생성 (Organization)
 */
export function generateOrganizationJsonLd(org: {
  name: string
  url: string
  logo?: string
  description?: string
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: org.name,
    url: org.url,
    logo: org.logo,
    description: org.description,
  }
}

/**
 * JSON-LD 구조화 데이터 생성 (WebPage)
 */
export function generateWebPageJsonLd(page: {
  name: string
  description: string
  url: string
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: page.name,
    description: page.description,
    url: page.url,
    inLanguage: "ko-KR",
  }
}

/**
 * JSON-LD 스크립트 컴포넌트용 문자열 생성
 */
export function jsonLdScript(data: object): string {
  return JSON.stringify(data)
}
