import { MetadataRoute } from "next"
import { db } from "@/lib/db"
import { siteConfig } from "@/config/site"

/**
 * 동적 사이트맵 생성
 * 활성화된 캠페인 랜딩 페이지를 포함합니다.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url

  // 정적 페이지
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ]

  // 활성화된 캠페인 랜딩 페이지
  let campaignPages: MetadataRoute.Sitemap = []

  try {
    const campaigns = await db.campaign.findMany({
      where: { status: "ACTIVE" },
      select: { slug: true, updatedAt: true },
    })

    campaignPages = campaigns.map((campaign) => ({
      url: `${baseUrl}/l/${campaign.slug}`,
      lastModified: campaign.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }))
  } catch (error) {
    // DB 연결 실패 시 캠페인 페이지 없이 진행
    console.error("사이트맵 생성 중 캠페인 조회 실패:", error)
  }

  return [...staticPages, ...campaignPages]
}
