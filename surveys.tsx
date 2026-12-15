import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarClock, CheckCircle2, CircleDashed } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { requireRoles } from "@/lib/access";
import { MODE_LABELS } from "@/lib/constants";
import { completionPercent } from "@/lib/rating";
import { fmtDateTime, tasksQuery, type Task } from "@/lib/survey";

export const Route = createFileRoute("/_authenticated/surveys")({
  head: () => ({ meta: [{ title: "Khảo sát của tôi – Khảo sát chất lượng giảng dạy" }] }),
  loader: async ({ context }) => {
    await requireRoles(context.queryClient, ["student"]);
    await context.queryClient.ensureQueryData(tasksQuery);
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Surveys,
});

function TaskCard({ task }: { task: Task }) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-soft">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            {task.course_code} · {task.credits} tín chỉ · {MODE_LABELS[task.mode] ?? task.mode}
          </p>
          <h3 className="mt-1 font-semibold">{task.course_name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            GV: {task.lecturer_name} · Lớp {task.class_code}
          </p>
        </div>
        {task.completed ? (
          <Badge className="shrink-0 gap-1 bg-success text-primary-foreground hover:bg-success">
            <CheckCircle2 className="size-3" /> Đã hoàn thành
          </Badge>
        ) : (
          <Badge variant="secondary" className="shrink-0 gap-1">
            <CircleDashed className="size-3" /> Chưa thực hiện
          </Badge>
        )}
      </div>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarClock className="size-4 shrink-0" />
        {task.is_open ? `Hạn: ${fmtDateTime(task.closes_at)}` : `Đã đóng ngày ${fmtDateTime(task.closes_at)}`}
      </p>
      {!task.completed && task.is_open && (
        <Button asChild className="self-start">
          <Link to="/take/$surveyId/$classId" params={{ surveyId: task.survey_id, classId: task.class_id }}>
            Bắt đầu khảo sát
          </Link>
        </Button>
      )}
    </article>
  );
}

function Surveys() {
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const open = tasks.filter((t) => t.is_open);
  const past = tasks.filter((t) => !t.is_open);
  const done = open.filter((t) => t.completed).length;

  return (
    <AppShell title="Khảo sát của tôi" description="Các học phần bạn cần đánh giá trong đợt khảo sát đang mở. Câu trả lời của bạn được lưu ẩn danh.">
      {tasks.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Hiện chưa có học phần nào cần khảo sát.
        </div>
      ) : (
        <div className="space-y-8">
          {open.length > 0 && (
            <section>
              <div className="mb-4 rounded-xl border bg-card p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Trạng thái hoàn thành</span>
                  <span className="text-muted-foreground">
                    {done}/{open.length} học phần
                  </span>
                </div>
                <Progress value={completionPercent(done, open.length)} className="mt-2" />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {open.map((t) => (
                  <TaskCard key={t.survey_id + t.class_id} task={t} />
                ))}
              </div>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="mb-4 text-lg font-semibold">Các đợt đã đóng</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {past.map((t) => (
                  <TaskCard key={t.survey_id + t.class_id} task={t} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </AppShell>
  );
}
