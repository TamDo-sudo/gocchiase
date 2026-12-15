import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BarChart3, ClipboardCheck, EyeOff, Lock, LogIn, RefreshCcw, ShieldCheck, Users } from "lucide-react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { SLOGAN, SYSTEM_NAME, SYSTEM_NAME_EN, UNIVERSITY } from "@/lib/constants";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `Khảo sát chất lượng giảng dạy – ${UNIVERSITY}` },
      { name: "description", content: `${SYSTEM_NAME} của ${UNIVERSITY}. ${SLOGAN}.` },
      { property: "og:title", content: `Khảo sát chất lượng giảng dạy – ${UNIVERSITY}` },
      { property: "og:description", content: `${SLOGAN}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const GROUPS = [
  "Thông tin chung về khóa học",
  "Chuẩn bị và tổ chức giảng dạy",
  "Nội dung và chất lượng kiến thức",
  "Phương pháp và kỹ năng sư phạm",
  "Năng lực chuyên môn và truyền đạt",
  "Tương tác và hỗ trợ người học",
  "Kiểm tra, đánh giá và phản hồi",
  "Ứng dụng công nghệ và học liệu số",
  "Môi trường và điều kiện học tập",
  "Kết quả và hiệu quả học tập",
  "Đạo đức nghề nghiệp và văn hóa giáo dục",
  "Đánh giá tổng thể và mức độ hài lòng",
];

const PURPOSES = [
  { icon: Users, title: "Lắng nghe người học", text: "Ghi nhận mức độ hài lòng và ý kiến của sinh viên về từng học phần đã học." },
  { icon: BarChart3, title: "Phân tích có hệ thống", text: "Tổng hợp theo giảng viên, học phần, khoa và học kỳ để nhận diện điểm mạnh, hạn chế." },
  { icon: RefreshCcw, title: "Cải tiến liên tục", text: "Kết quả là đầu vào cho chu trình PDCA cải tiến chương trình và phương pháp giảng dạy." },
];

const STEPS = [
  "Đăng nhập bằng tài khoản nhà trường cấp.",
  "Chọn học phần cần đánh giá trong danh sách khảo sát của bạn.",
  "Trả lời lần lượt các nhóm tiêu chí theo thang 5 mức; có thể lưu tạm và quay lại sửa.",
  "Kiểm tra lại và gửi. Mỗi học phần chỉ gửi một lần.",
];

const COMMITMENTS = [
  { icon: EyeOff, title: "Câu trả lời ẩn danh", text: "Hệ thống chỉ ghi nhận bạn đã hoàn thành khảo sát, không lưu ai đã trả lời gì." },
  { icon: Lock, title: "Giảng viên không thấy danh tính", text: "Giảng viên chỉ xem số liệu tổng hợp; nhóm quá ít phản hồi sẽ không được hiển thị." },
  { icon: ShieldCheck, title: "Sử dụng đúng mục đích", text: "Dữ liệu chỉ phục vụ cải tiến chất lượng, không là căn cứ duy nhất để kết luận về năng lực giảng viên." },
];

function Index() {
  const { data: email } = useQuery({
    queryKey: ["session-email"],
    queryFn: async () => (await supabase.auth.getSession()).data.session?.user.email ?? null,
  });
  const signedIn = !!email;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Brand className="text-foreground" />
          <Button asChild variant={signedIn ? "default" : "outline"} className="shrink-0">
            {signedIn ? (
              <Link to="/welcome">Vào hệ thống</Link>
            ) : (
              <Link to="/auth">
                <LogIn className="size-4" /> Đăng nhập
              </Link>
            )}
          </Button>
        </div>
      </header>

      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-navy-muted">
              {SYSTEM_NAME_EN}
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
              Khảo sát chất lượng giảng dạy
            </h1>
            <p className="mt-5 max-w-xl text-lg text-navy-muted">{SLOGAN}.</p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-navy-muted">
              Ý kiến của bạn giúp giảng viên điều chỉnh cách dạy và giúp nhà trường cải tiến chương
              trình, điều kiện học tập qua từng học kỳ.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to={signedIn ? "/welcome" : "/auth"}>
                  <ClipboardCheck className="size-4" /> Bắt đầu khảo sát
                </Link>
              </Button>
              {!signedIn && (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-navy-muted bg-transparent text-navy-foreground hover:bg-sidebar-accent hover:text-navy-foreground"
                >
                  <Link to="/auth">Đăng nhập</Link>
                </Button>
              )}
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-sidebar-border pt-6">
              {[
                ["12", "nhóm nội dung"],
                ["106", "tiêu chí đánh giá"],
                ["5", "mức thang Likert"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="font-display text-3xl font-bold">{n}</dt>
                  <dd className="text-xs text-navy-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-5">
            <p className="text-sm font-semibold">Bộ tiêu chí khảo sát</p>
            <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {GROUPS.map((g, i) => (
                <li key={g} className="flex items-start gap-3 text-sm text-navy-muted">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <span className="min-w-0">{g}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-semibold">Mục đích khảo sát</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PURPOSES.map((p) => (
            <article key={p.title} className="rounded-xl border bg-card p-6 shadow-soft">
              <p.icon className="size-6 text-primary" />
              <h3 className="mt-4 font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y bg-secondary/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold">Hướng dẫn tham gia</h2>
            <ol className="mt-6 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s} className="flex gap-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-navy-foreground">
                    {i + 1}
                  </span>
                  <p className="min-w-0 pt-1 text-sm leading-relaxed">{s}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-sm text-muted-foreground">
              Thang đo: 1 – Hoàn toàn không đồng ý · 2 – Không đồng ý · 3 – Bình thường · 4 – Đồng ý
              · 5 – Hoàn toàn đồng ý. Có thể chọn “Không áp dụng” khi chưa đủ thông tin để đánh giá.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold">Cam kết bảo mật và sử dụng dữ liệu</h2>
            <ul className="mt-6 space-y-5">
              {COMMITMENTS.map((c) => (
                <li key={c.title} className="flex gap-4">
                  <c.icon className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="font-medium">{c.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground sm:px-6">
        <p>
          {UNIVERSITY} · Phòng Khảo thí và Đảm bảo chất lượng · {SYSTEM_NAME}
        </p>
      </footer>
    </div>
  );
}
