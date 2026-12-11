import { useQuery } from '@tanstack/react-query';

import { normalizeRole } from '@/constants/backendRoles';
import { queryKeys } from '@/services/api/queryKeys';
import { httpClient } from '@/services/http/httpClient';
import type { UserRole } from '@/types/roles';

import type { DashboardStat } from '../types';

import { toDashboardStats } from './dashboardStats';

/** Role dashboard endpoints (Swagger). Response shapes undocumented → lenient stat mapping. */
export const DASHBOARD_PATHS = {
  teacher: 'Teacher/dashboard',
  specialist: 'specialist/dashboard',
  admin: 'Admin/dashboard',
  superAdmin: 'SuperAdmin/dashboard',
} as const;

export type DashboardKind = keyof typeof DASHBOARD_PATHS;

async function fetchDashboard(kind: DashboardKind): Promise<unknown> {
  const { data } = await httpClient.get<unknown>(DASHBOARD_PATHS[kind]);
  return data;
}

export async function fetchDashboardStats(kind: DashboardKind): Promise<DashboardStat[]> {
  return toDashboardStats(await fetchDashboard(kind));
}

export function useDashboardStats(kind: DashboardKind) {
  return useQuery({
    queryKey: queryKeys.dashboards[kind](),
    queryFn: () => fetchDashboard(kind),
    select: toDashboardStats,
  });
}

export interface RoleCount {
  role: UserRole;
  count: number;
}

/**
 * `usersByRole` from `GET SuperAdmin/dashboard` — VERIFIED LIVE 2026-10-15:
 * `[{ role: "أخصائي/ة" | "ولي أمر" | "معلم/ة" | "Admin" | "SuperAdmin", count }]`.
 * Entries with an unknown role are left out (never guessed); null when the field is missing.
 */
export function toUsersByRole(data: unknown): RoleCount[] | null {
  if (typeof data !== 'object' || data === null) return null;
  const list = (data as { usersByRole?: unknown }).usersByRole;
  if (!Array.isArray(list)) return null;
  const counts: RoleCount[] = [];
  for (const item of list as unknown[]) {
    if (typeof item !== 'object' || item === null) continue;
    const { role, count } = item as { role?: unknown; count?: unknown };
    const normalized = normalizeRole(role);
    if (normalized && typeof count === 'number' && Number.isFinite(count)) {
      counts.push({ role: normalized, count });
    }
  }
  return counts;
}

/** Super Admin per-role counts, from the same cached dashboard response as the stat cards. */
export function useUsersByRole() {
  return useQuery({
    queryKey: queryKeys.dashboards.superAdmin(),
    queryFn: () => fetchDashboard('superAdmin'),
    select: toUsersByRole,
  });
}

/**
 * Admin per-role counts: the totals `GET Admin/users` sends (`totalParents`, `totalSpecialists`,
 * `totalTeachers`; verified live 2026-10-06). The Admin dashboard response has no per-role counts.
 * A missing total is left out (never counted from the list); null when no total was sent.
 */
export function toAdminRoleCounts(data: unknown): RoleCount[] | null {
  if (typeof data !== 'object' || data === null) return null;
  const totals = data as Record<string, unknown>;
  const fields: readonly (readonly [UserRole, string])[] = [
    ['Parent', 'totalParents'],
    ['Teacher', 'totalTeachers'],
    ['Specialist', 'totalSpecialists'],
  ];
  const counts: RoleCount[] = [];
  for (const [role, field] of fields) {
    const count = totals[field];
    if (typeof count === 'number' && Number.isFinite(count)) counts.push({ role, count });
  }
  return counts.length > 0 ? counts : null;
}

async function fetchAdminUsersRaw(): Promise<unknown> {
  const { data } = await httpClient.get<unknown>('Admin/users');
  return data;
}

/** Admin role counts (parents, teachers, specialists) from the unfiltered `GET Admin/users`. */
export function useAdminRoleCounts() {
  return useQuery({
    queryKey: queryKeys.dashboards.adminUserTotals(),
    queryFn: fetchAdminUsersRaw,
    select: toAdminRoleCounts,
  });
}

export interface RecentUser {
  id: string;
  name: string;
  email: string | null;
  role: UserRole | null;
  /** Role exactly as the backend sent it (shown when it is not a known role). */
  roleValue: string;
  createdAt: string;
}

export const RECENT_USERS_LIMIT = 5;

/**
 * The newest accounts from `GET Admin/users` by `createdAt` (added to the backend 2026-12-10).
 * Null while the server sends no `createdAt` (backend not yet published): no order is guessed.
 */
export function toRecentUsers(data: unknown): RecentUser[] | null {
  if (typeof data !== 'object' || data === null) return null;
  const list = (data as { users?: unknown }).users;
  if (!Array.isArray(list)) return null;
  const users: RecentUser[] = [];
  for (const item of list as unknown[]) {
    if (typeof item !== 'object' || item === null) continue;
    const { id, fullName, email, role, createdAt } = item as Record<string, unknown>;
    if (typeof id !== 'string' || typeof createdAt !== 'string') continue;
    if (Number.isNaN(Date.parse(createdAt))) continue;
    users.push({
      id,
      name: typeof fullName === 'string' ? fullName : '',
      email: typeof email === 'string' && email ? email : null,
      role: normalizeRole(role),
      roleValue: typeof role === 'string' ? role : '',
      createdAt,
    });
  }
  if (users.length === 0 && list.length > 0) return null;
  return users
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, RECENT_USERS_LIMIT);
}

/** The latest registered accounts (same cached `Admin/users` response as the role counts). */
export function useRecentUsers() {
  return useQuery({
    queryKey: queryKeys.dashboards.adminUserTotals(),
    queryFn: fetchAdminUsersRaw,
    select: toRecentUsers,
  });
}
