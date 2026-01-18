import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { Toaster } from "@/components/ui/sonner"

/**
 * 대시보드 레이아웃
 * 인증이 필요한 페이지들의 공통 레이아웃
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  // 로그인하지 않은 경우 로그인 페이지로 리다이렉트
  if (!session?.user) {
    redirect("/login")
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 상단 네비게이션 바 */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center">
          <div className="mr-4 flex">
            <a href="/dashboard" className="mr-6 flex items-center space-x-2">
              <span className="font-bold">Agency Kit</span>
            </a>
          </div>

          <nav className="flex items-center space-x-6 text-sm font-medium">
            <a
              href="/dashboard"
              className="transition-colors hover:text-foreground/80 text-foreground/60"
            >
              대시보드
            </a>
            <a
              href="/dashboard/campaigns"
              className="transition-colors hover:text-foreground/80 text-foreground/60"
            >
              캠페인
            </a>
            <a
              href="/dashboard/leads"
              className="transition-colors hover:text-foreground/80 text-foreground/60"
            >
              리드
            </a>
            <a
              href="/dashboard/reports"
              className="transition-colors hover:text-foreground/80 text-foreground/60"
            >
              리포트
            </a>
          </nav>

          <div className="ml-auto flex items-center space-x-4">
            <span className="text-sm text-muted-foreground">
              {session.user.name || session.user.email}
            </span>
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="container py-6">{children}</main>

      {/* Toast 알림 */}
      <Toaster />
    </div>
  )
}
