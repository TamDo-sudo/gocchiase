import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import type { Role } from "@/lib/constants";
import { sb, unwrap } from "@/lib/db";

export type Access = {
  userId: string;
  email: string;
  fullName: string;
  facultyId: string | null;
  roles: Role[];
  lecturerId: string | null;
  studentId: string | null;
};

export const accessQuery = queryOptions({
  queryKey: ["access"],
  staleTime: 60_000,
  queryFn: async (): Promise<Access | null> => {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return null;
    const [roles, profile, lecturer, student] = await Promise.all([
      sb.from("user_roles").select("role").eq("user_id", user.id),
      sb.from("profiles").select("full_name, faculty_id").eq("id", user.id).maybeSingle(),
      sb.from("lecturers").select("id").eq("user_id", user.id).maybeSingle(),
      sb.from("students").select("id").eq("user_id", user.id).maybeSingle(),
    ]);
    const p = unwrap<{ full_name: string; faculty_id: string | null } | null>(profile);
    return {
      userId: user.id,
      email: user.email ?? "",
      fullName: p?.full_name || user.email || "",
      facultyId: p?.faculty_id ?? null,
      roles: unwrap<{ role: Role }[]>(roles).map((r) => r.role),
      lecturerId: unwrap<{ id: string } | null>(lecturer)?.id ?? null,
      studentId: unwrap<{ id: string } | null>(student)?.id ?? null,
    };
  },
});

export const hasAny = (access: Access | null | undefined, roles: Role[]) =>
  !!access && roles.some((r) => access.roles.includes(r));

/** Page guard for loaders under the signed-in area. The database enforces the same roles. */
export async function requireRoles(queryClient: QueryClient, roles: Role[]): Promise<Access> {
  const access = await queryClient.ensureQueryData(accessQuery);
  if (!access || !hasAny(access, roles)) throw redirect({ to: "/welcome" });
  return access;
}

export const REPORT_ROLES: Role[] = ["admin", "qa", "board", "faculty_manager", "lecturer"];
