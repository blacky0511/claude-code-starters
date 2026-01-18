import { db } from "./db"

/**
 * 감사 로그 유틸리티
 * 중요한 데이터 변경 사항을 기록합니다.
 */

export type AuditAction = "CREATE" | "UPDATE" | "DELETE"

export type AuditLogParams = {
  organizationId: string
  actorId?: string | null
  action: AuditAction
  entity: string
  entityId: string
  before?: Record<string, unknown> | null
  after?: Record<string, unknown> | null
  metadata?: Record<string, unknown>
}

/**
 * 감사 로그 기록
 */
export async function createAuditLog(params: AuditLogParams): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        organizationId: params.organizationId,
        actorId: params.actorId,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        before: (params.before || undefined) as object | undefined,
        after: (params.after || undefined) as object | undefined,
        metadata: (params.metadata || {}) as object,
      },
    })
  } catch (error) {
    // 감사 로그 실패가 메인 로직을 방해하지 않도록
    console.error("감사 로그 기록 실패:", error)
  }
}

/**
 * 리드 상태 변경 감사 로그
 */
export async function logLeadStatusChange(params: {
  organizationId: string
  actorId: string | null
  leadId: string
  previousStatus: string
  newStatus: string
}): Promise<void> {
  await createAuditLog({
    organizationId: params.organizationId,
    actorId: params.actorId,
    action: "UPDATE",
    entity: "Lead",
    entityId: params.leadId,
    before: { status: params.previousStatus },
    after: { status: params.newStatus },
    metadata: { type: "status_change" },
  })
}

/**
 * 리드 담당자 변경 감사 로그
 */
export async function logLeadAssigneeChange(params: {
  organizationId: string
  actorId: string | null
  leadId: string
  previousAssigneeId: string | null
  newAssigneeId: string | null
}): Promise<void> {
  await createAuditLog({
    organizationId: params.organizationId,
    actorId: params.actorId,
    action: "UPDATE",
    entity: "Lead",
    entityId: params.leadId,
    before: { assigneeId: params.previousAssigneeId },
    after: { assigneeId: params.newAssigneeId },
    metadata: { type: "assignee_change" },
  })
}

/**
 * 캠페인 변경 감사 로그
 */
export async function logCampaignChange(params: {
  organizationId: string
  actorId: string | null
  campaignId: string
  action: AuditAction
  before?: Record<string, unknown> | null
  after?: Record<string, unknown> | null
}): Promise<void> {
  await createAuditLog({
    organizationId: params.organizationId,
    actorId: params.actorId,
    action: params.action,
    entity: "Campaign",
    entityId: params.campaignId,
    before: params.before,
    after: params.after,
  })
}

/**
 * 멤버 변경 감사 로그
 */
export async function logMembershipChange(params: {
  organizationId: string
  actorId: string | null
  membershipId: string
  action: AuditAction
  targetUserId: string
  role?: string
}): Promise<void> {
  await createAuditLog({
    organizationId: params.organizationId,
    actorId: params.actorId,
    action: params.action,
    entity: "Membership",
    entityId: params.membershipId,
    metadata: {
      targetUserId: params.targetUserId,
      role: params.role,
    },
  })
}

/**
 * 감사 로그 조회 (최근 N개)
 */
export async function getRecentAuditLogs(
  organizationId: string,
  options?: {
    limit?: number
    entity?: string
    entityId?: string
    actorId?: string
  }
) {
  return db.auditLog.findMany({
    where: {
      organizationId,
      ...(options?.entity && { entity: options.entity }),
      ...(options?.entityId && { entityId: options.entityId }),
      ...(options?.actorId && { actorId: options.actorId }),
    },
    orderBy: { createdAt: "desc" },
    take: options?.limit || 50,
    include: {
      actor: {
        select: { id: true, name: true, email: true, image: true },
      },
    },
  })
}
