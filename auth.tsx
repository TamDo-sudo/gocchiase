import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { GraduationCap, Presentation, UserCog } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { SocialButtons } from "@/components/social-buttons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Đăng nhập – Khảo sát chất lượng giảng dạy" },
      { name: "description", content: "Đăng nhập dành cho sinh viên, giảng viên và cán bộ quản lý." },
      { property: "og:title", content: "Đăng nhập – Khảo sát chất lượng giảng dạy" },
      { property: "og:description", content: "Đăng nhập dành cho sinh viên, giảng viên và cán bộ quản lý." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

const AUDIENCES = [
  { icon: GraduationCap, title: "Sinh viên", text: "Xem học phần cần đánh giá và thực hiện khảo sát." },
  { icon: Presentation, title: "Giảng viên", text: "Xem kết quả tổng hợp các học phần mình giảng dạy." },
  { icon: UserCog, title: "Cán bộ quản lý", text: "Quản lý khảo sát, báo cáo và kế hoạch cải tiến." },
];

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/welcome", replace: true });
    });
  }, [navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(
            error.message.includes("confirmed")
              ? "Email chưa được xác nhận. Vui lòng mở liên kết trong thư xác nhận."
              : "Email hoặc mật khẩu không đúng.",
          );
          return;
        }
        void navigate({ to: "/welcome" });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth`, data: { full_name: fullName } },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        if (data.session) void navigate({ to: "/welcome" });
        else setNotice("Đã gửi thư xác nhận. Vui lòng mở liên kết trong email để kích hoạt tài khoản, sau đó đăng nhập.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        setNotice("Nếu email tồn tại trong hệ thống, bạn sẽ nhận được liên kết đặt lại mật khẩu.");
      }
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Mode, string> = {
    signin: "Đăng nhập",
    signup: "Đăng ký tài khoản",
    forgot: "Quên mật khẩu",
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-navy p-10 text-navy-foreground lg:flex">
        <Link to="/">
          <Brand />
        </Link>
        <div>
          <h2 className="text-3xl font-semibold leading-snug">Một cổng đăng nhập cho mọi vai trò</h2>
          <p className="mt-3 max-w-md text-sm text-navy-muted">
            Sau khi đăng nhập, hệ thống tự đưa bạn đến đúng khu vực theo quyền được nhà trường cấp.
          </p>
          <ul className="mt-8 space-y-5">
            {AUDIENCES.map((a) => (
              <li key={a.title} className="flex gap-4">
                <a.icon className="mt-0.5 size-5 shrink-0 text-navy-muted" />
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-sm text-navy-muted">{a.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-navy-muted">Câu trả lời khảo sát được lưu tách rời khỏi thông tin đăng nhập.</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 block lg:hidden">
            <Brand compact />
          </Link>
          <h1 className="text-2xl font-semibold">{titles[mode]}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Dành cho sinh viên, giảng viên và cán bộ quản lý.
          </p>

          {notice ? (
            <p role="status" className="mt-6 rounded-md border border-primary/30 bg-secondary p-3 text-sm">
              {notice}
            </p>
          ) : null}

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Họ và tên</Label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={100} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            {mode !== "forgot" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Mật khẩu</Label>
                  {mode === "signin" && (
                    <button type="button" onClick={() => { setMode("forgot"); setNotice(null); }} className="text-sm font-medium text-primary hover:underline">
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Đang xử lý…" : mode === "signin" ? "Đăng nhập" : mode === "signup" ? "Đăng ký" : "Gửi liên kết đặt lại"}
            </Button>
          </form>

          {mode !== "forgot" && (
            <>
              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> hoặc <span className="h-px flex-1 bg-border" />
              </div>
              <SocialButtons onSignedIn={() => void navigate({ to: "/welcome" })} />
            </>
          )}

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signin" ? (
              <>
                Chưa có tài khoản?{" "}
                <button type="button" onClick={() => { setMode("signup"); setNotice(null); }} className="font-medium text-primary hover:underline">
                  Đăng ký
                </button>
              </>
            ) : (
              <button type="button" onClick={() => { setMode("signin"); setNotice(null); }} className="font-medium text-primary hover:underline">
                Quay lại đăng nhập
              </button>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
