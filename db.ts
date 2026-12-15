import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

// Untyped view of the same browser client, for tables and functions addressed by name.
export const sb = supabase as unknown as SupabaseClient;

type DbError = { message: string; code?: string };

export function friendlyError(error: unknown): string {
  const e = error as DbError | null;
  if (!e) return "Đã có lỗi xảy ra.";
  if (e.code === "23503") return "Không thể thực hiện vì dữ liệu này đang được sử dụng ở nơi khác.";
  if (e.code === "23505") return "Giá trị đã tồn tại, vui lòng dùng mã khác.";
  if (e.code === "42501") return "Bạn không có quyền thực hiện thao tác này.";
  return e.message || "Đã có lỗi xảy ra.";
}

export function unwrap<T>(res: { data: unknown; error: DbError | null }): T {
  if (res.error) throw new Error(friendlyError(res.error));
  return res.data as T;
}
