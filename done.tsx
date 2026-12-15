import { Link, createFileRoute } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/done")({
  head: () => ({ meta: [{ title: "Hoàn thành khảo sát – Khảo sát chất lượng giảng dạy" }] }),
  component: Done,
});

function Done() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary/50 px-4">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-8 text-center shadow-soft sm:p-10">
        <CheckCircle2 className="mx-auto size-14 text-success" />
        <h1 className="mt-5 text-2xl font-semibold">Gửi khảo sát thành công</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Cảm ơn bạn đã dành thời gian đóng góp ý kiến. Phản hồi của bạn được lưu ẩn danh và sẽ giúp
          nhà trường, giảng viên nâng cao chất lượng giảng dạy.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link to="/surveys">Đánh giá học phần khác</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Quay về trang chủ</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
