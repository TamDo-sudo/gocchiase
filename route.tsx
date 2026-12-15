import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { PagePending } from "@/components/route-states";
import { supabase } from "@/integrations/supabase/client";

// The session lives in the browser, so this subtree is client-rendered and gated here.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  pendingComponent: PagePending,
  component: () => <Outlet />,
});
