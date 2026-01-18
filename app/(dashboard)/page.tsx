import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getUserOrganizations } from "@/lib/permissions"

/**
 * 대시보드 메인 페이지
 * 사용자의 조직 목록과 주요 지표를 표시합니다.
 */
export default async function DashboardPage() {
  const session = await auth()

  if (!session?.user?.id) {
    return null
  }

  // 사용자의 조직 목록 조회
  const memberships = await getUserOrganizations(session.user.id)

  // 조직이 없으면 조직 생성 안내
  if (memberships.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h1 className="text-2xl font-bold mb-4">환영합니다!</h1>
        <p className="text-muted-foreground mb-6">
          아직 소속된 조직이 없습니다. 조직을 생성하거나 초대를 받아주세요.
        </p>
        <a
          href="/dashboard/org/new"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          새 조직 만들기
        </a>
      </div>
    )
  }

  // 첫 번째 조직의 통계 (간단한 예시)
  const primaryOrg = memberships[0].organization

  const stats = await db.$transaction([
    db.campaign.count({ where: { organizationId: primaryOrg.id, status: "ACTIVE" } }),
    db.lead.count({ where: { organizationId: primaryOrg.id } }),
    db.lead.count({
      where: {
        organizationId: primaryOrg.id,
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    }),
    db.lead.count({
      where: { organizationId: primaryOrg.id, status: "NEW" },
    }),
  ])

  const [activeCampaigns, totalLeads, todayLeads, newLeads] = stats

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{primaryOrg.name}</h1>
          <p className="text-muted-foreground">대시보드 개요</p>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">활성 캠페인</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeCampaigns}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">전체 리드</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalLeads}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">오늘 리드</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayLeads}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">미처리 리드</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{newLeads}</div>
          </CardContent>
        </Card>
      </div>

      {/* 조직 목록 (여러 조직에 속한 경우) */}
      {memberships.length > 1 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">내 조직</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {memberships.map((membership) => (
              <Card key={membership.id}>
                <CardHeader>
                  <CardTitle className="text-base">
                    {membership.organization.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    역할: {membership.role}
                  </p>
                  <a
                    href={`/dashboard/org/${membership.organizationId}`}
                    className="mt-2 inline-block text-sm text-primary hover:underline"
                  >
                    바로가기 →
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
