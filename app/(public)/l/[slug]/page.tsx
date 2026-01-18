import { notFound } from "next/navigation"
import { db } from "@/lib/db"
import { generateCampaignMetadata } from "@/lib/seo"
import { Hero } from "@/components/marketing/hero"
import { CtaForm } from "@/components/marketing/cta-form"
import type { Metadata } from "next"
import type { LandingConfig } from "@/schemas"

interface Props {
  params: Promise<{ slug: string }>
}

// 동적 메타데이터 생성
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params

  const campaign = await db.campaign.findFirst({
    where: { slug, status: "ACTIVE" },
    select: {
      name: true,
      description: true,
      slug: true,
      landingConfig: true,
    },
  })

  if (!campaign) {
    return { title: "페이지를 찾을 수 없습니다" }
  }

  return generateCampaignMetadata({
    name: campaign.name,
    description: campaign.description,
    slug: campaign.slug,
    landingConfig: campaign.landingConfig as LandingConfig,
  })
}

export default async function CampaignLandingPage({ params }: Props) {
  const { slug } = await params

  // 활성화된 캠페인만 조회
  const campaign = await db.campaign.findFirst({
    where: {
      slug,
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      slug: true,
      landingConfig: true,
    },
  })

  if (!campaign) {
    notFound()
  }

  const config = (campaign.landingConfig || {}) as LandingConfig
  const heroConfig = config.hero || ({} as NonNullable<LandingConfig["hero"]>)
  const formConfig = config.form || ({} as NonNullable<LandingConfig["form"]>)

  return (
    <main className="min-h-screen">
      {/* Hero 섹션 */}
      <Hero
        title={heroConfig.title || campaign.name}
        subtitle={heroConfig.subtitle}
        ctaText={heroConfig.ctaText || "무료 상담 신청"}
        ctaHref="#contact"
        backgroundImage={heroConfig.backgroundImage}
      />

      {/* 폼 섹션 */}
      <section className="bg-muted/50 py-16 px-4">
        <div className="mx-auto max-w-7xl">
          <CtaForm
            campaignSlug={campaign.slug}
            title={formConfig.title}
            description={formConfig.description}
            submitText={formConfig.submitText}
            successMessage={formConfig.successMessage}
            privacyText={formConfig.privacyText}
          />
        </div>
      </section>
    </main>
  )
}
