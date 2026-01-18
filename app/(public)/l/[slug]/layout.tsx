import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

/**
 * 캠페인 랜딩 페이지 레이아웃
 * 마케팅 페이지용 간소한 레이아웃
 */
export default function LandingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      {children}
      <Analytics />
      <SpeedInsights />
    </>
  )
}
