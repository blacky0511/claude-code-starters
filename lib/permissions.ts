import { Role } from "@prisma/client"
import { db } from "./db"
import { auth } from "./auth"

/**
 * RBAC (Role-Based Access Control) 유틸리티
 * 조직별 역할 기반 권한 관리
 */

// 권한 정의
export type Permission =
  // 조직 관련
  | "org:read"
  | "org:update"
  | "org:delete"
  | "org:invite"
  | "org:manage_members"
  // 캠페인 관련
  | "campaign:read"
  | "campaign:create"
  | "campaign:update"
  | "campaign:delete"
  // 리드 관련
  | "lead:read"
  | "lead:update"
  | "lead:delete"
  | "lead:assign"
  | "lead:export"
  // 리포트 관련
  | "report:read"
  // 설정 관련
  | "settings:read"
  | "settings:update"

// 역할별 권한 매핑
const rolePermissions: Record<Role, Permission[]> = {
  ADMIN: [
    // 조직 전체 권한
    "org:read",
    "org:update",
    "org:delete",
    "org:invite",
    "org:manage_members",
    // 캠페인 전체 권한
    "campaign:read",
    "campaign:create",
    "campaign:update",
    "campaign:delete",
    // 리드 전체 권한
    "lead:read",
    "lead:update",
    "lead:delete",
    "lead:assign",
    "lead:export",
    // 리포트
    "report:read",
    // 설정
    "settings:read",
    "settings:update",
  ],
  MANAGER: [
    // 조직 읽기만
    "org:read",
    // 캠페인 관리
    "campaign:read",
    "campaign:create",
    "campaign:update",
    // 리드 관리 (삭제 제외)
    "lead:read",
    "lead:update",
    "lead:assign",
    "lead:export",
    // 리포트
    "report:read",
    // 설정 읽기만
    "settings:read",
  ],
  VIEWER: [
    // 읽기만
    "org:read",
    "campaign:read",
    "lead:read",
    "report:read",
  ],
}

/**
 * 역할에 특정 권한이 있는지 확인
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role]?.includes(permission) ?? false
}

/**
 * 역할에 권한 목록 중 하나라도 있는지 확인
 */
export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p))
}

/**
 * 역할에 권한 목록 모두 있는지 확인
 */
export function hasAllPermissions(role: Role, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(role, p))
}

/**
 * 사용자의 조직 멤버십 및 역할 조회
 */
export async function getUserMembership(userId: string, organizationId: string) {
  return db.membership.findUnique({
    where: {
      userId_organizationId: {
        userId,
        organizationId,
      },
    },
    include: {
      organization: true,
    },
  })
}

/**
 * 사용자가 속한 모든 조직 조회
 */
export async function getUserOrganizations(userId: string) {
  return db.membership.findMany({
    where: { userId },
    include: {
      organization: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  })
}

/**
 * 현재 세션 사용자의 조직 권한 확인
 */
export async function checkPermission(
  organizationId: string,
  permission: Permission
): Promise<{ allowed: boolean; role?: Role; error?: string }> {
  const session = await auth()

  if (!session?.user?.id) {
    return { allowed: false, error: "로그인이 필요합니다." }
  }

  const membership = await getUserMembership(session.user.id, organizationId)

  if (!membership) {
    return { allowed: false, error: "해당 조직에 접근 권한이 없습니다." }
  }

  if (!hasPermission(membership.role, permission)) {
    return {
      allowed: false,
      role: membership.role,
      error: "해당 작업에 대한 권한이 없습니다.",
    }
  }

  return { allowed: true, role: membership.role }
}

/**
 * 권한 체크 후 에러 throw (서버 액션/API에서 사용)
 */
export async function requirePermission(
  organizationId: string,
  permission: Permission
): Promise<{ userId: string; role: Role }> {
  const session = await auth()

  if (!session?.user?.id) {
    throw new Error("로그인이 필요합니다.")
  }

  const membership = await getUserMembership(session.user.id, organizationId)

  if (!membership) {
    throw new Error("해당 조직에 접근 권한이 없습니다.")
  }

  if (!hasPermission(membership.role, permission)) {
    throw new Error("해당 작업에 대한 권한이 없습니다.")
  }

  return { userId: session.user.id, role: membership.role }
}

/**
 * 역할 이름 한글 변환
 */
export function getRoleName(role: Role): string {
  const names: Record<Role, string> = {
    ADMIN: "관리자",
    MANAGER: "매니저",
    VIEWER: "뷰어",
  }
  return names[role]
}

/**
 * 역할 순서 (높은 권한 → 낮은 권한)
 */
export function getRoleLevel(role: Role): number {
  const levels: Record<Role, number> = {
    ADMIN: 3,
    MANAGER: 2,
    VIEWER: 1,
  }
  return levels[role]
}

/**
 * 역할 변경 가능 여부 (자신보다 낮은 역할만 변경 가능)
 */
export function canChangeRole(actorRole: Role, targetRole: Role): boolean {
  return getRoleLevel(actorRole) > getRoleLevel(targetRole)
}
