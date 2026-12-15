import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { accessQuery, hasAny, REPORT_ROLES } from "@/lib/access";

export const Route = createFileRoute("/_authenticated/welcome")({
  head: () => ({ meta: [{ title: "Tài khoản – Khảo sát chất lượng giảng dạy" }] }),
  loader: async ({ context }) => {
    const access = await context.queryClient.ensureQueryData(accessQuery);
    if (hasAny(access, REPORT_ROLES)) throw redirect({ to: "/dashboard" });
    if (hasAny(access, ["student"])) throw redirect({ to: "/surveys" });
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Welcome,
});

function Welcome() {
  const { data: access } = useSuspenseQuery(accessQuery);
  return (
    <AppShell title="Tài khoản đang chờ phân quyền">
      <div className="max-w-2xl rounded-xl border bg-card p-6 shadow-soft">
        <p className="text-sm leading-relaxed">
          Tài khoản <strong>{access?.email}</strong> đã đăng nhập thành công nhưng chưa được gán vai
          trò trong hệ thống.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Sinh viên, giảng viên: hãy đăng ký bằng đúng email nhà trường đã lưu trong hồ sơ để được liên kết tự động.</li>
          <li>Cán bộ quản lý: liên hệ quản trị viên hệ thống để được cấp quyền.</li>
        </ul>
      </div>
    </AppShell>
  );
}
