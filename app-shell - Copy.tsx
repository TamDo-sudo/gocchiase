import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  ClipboardList,
  Database,
  FileText,
  LogOut,
  Menu,
  RefreshCcw,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Brand } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { accessQuery, hasAny, REPORT_ROLES } from "@/lib/access";
import { ROLE_LABELS, type Role } from "@/lib/constants";

const NAV: { to: string; label: string; icon: typeof BarChart3; roles: Role[] }[] = [
  { to: "/surveys", label: "Khảo sát của tôi", icon: ClipboardList, roles: ["student"] },
  { to: "/dashboard", label: "Dashboard", icon: BarChart3, roles: REPORT_ROLES },
  { to: "/reports", label: "Báo cáo", icon: FileText, roles: REPORT_ROLES },
  { to: "/manage", label: "Quản lý khảo sát", icon: SlidersHorizontal, roles: ["admin", "qa"] },
  { to: "/improvements", label: "Cải tiến chất lượng", icon: RefreshCcw, roles: REPORT_ROLES },
  { to: "/catalog", label: "Danh mục", icon: Database, roles: ["admin", "qa", "faculty_manager"] },
  { to: "/admin", label: "Quản trị hệ thống", icon: Settings, roles: ["admin", "qa"] },
];

export function AppShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { data: access } = useSuspenseQuery(accessQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => hasAny(access, n.roles));

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Điều hướng chính">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          onClick={() => setOpen(false)}
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-navy-muted transition-colors hover:bg-sidebar-accent hover:text-navy-foreground"
          activeProps={{ className: "bg-sidebar-accent text-navy-foreground" }}
        >
          <item.icon className="size-4 shrink-0" />
          {item.label}
        </Link>
      ))}
    </nav>
  );

  const account = (
    <div className="border-t border-sidebar-border pt-4">
      <p className="truncate text-sm font-medium text-navy-foreground">{access?.fullName}</p>
      <p className="truncate text-xs text-navy-muted">{access?.email}</p>
      <div className="mt-2 flex flex-wrap gap-1">
        {access?.roles.map((r) => (
          <Badge key={r} variant="secondary" className="text-[10px]">
            {ROLE_LABELS[r]}
          </Badge>
        ))}
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={signOut}
        className="mt-3 w-full justify-start gap-2 text-navy-muted hover:bg-sidebar-accent hover:text-navy-foreground"
      >
        <LogOut className="size-4" /> Đăng xuất
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 bg-navy p-4 text-navy-foreground lg:flex print:hidden">
        <Link to="/">
          <Brand compact />
        </Link>
        {nav}
        {account}
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b bg-navy px-4 py-3 text-navy-foreground lg:hidden print:hidden">
        <Brand compact />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Mở menu"
              className="shrink-0 text-navy-foreground hover:bg-sidebar-accent hover:text-navy-foreground"
            >
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-72 flex-col gap-6 border-0 bg-navy p-4 pt-10 text-navy-foreground">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            {nav}
            {account}
          </SheetContent>
        </Sheet>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
            {description ? (
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2 print:hidden">{actions}</div> : null}
        </div>
        {children}
      </main>
    </div>
  );
}
