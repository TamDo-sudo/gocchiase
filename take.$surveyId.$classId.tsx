import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Save, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { accessQuery, requireRoles } from "@/lib/access";
import { MODE_LABELS, UNIVERSITY } from "@/lib/constants";
import { friendlyError, sb } from "@/lib/db";
import { completionPercent } from "@/lib/rating";
import {
  draftQuery,
  fmtDateTime,
  questionsQuery,
  settingsQuery,
  tasksQuery,
  type AnswerValue,
  type Question,
} from "@/lib/survey";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/take/$surveyId/$classId")({
  head: () => ({ meta: [{ title: "Thực hiện khảo sát – Khảo sát chất lượng giảng dạy" }] }),
  loader: async ({ context, params }) => {
    await requireRoles(context.queryClient, ["student"]);
    const [tasks] = await Promise.all([
      context.queryClient.ensureQueryData(tasksQuery),
      context.queryClient.ensureQueryData(questionsQuery),
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.fetchQuery(draftQuery(params.surveyId, params.classId)),
    ]);
    if (!tasks.some((t) => t.survey_id === params.surveyId && t.class_id === params.classId)) {
      throw notFound();
    }
  },
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: TakeSurvey,
});

type Group = { id: string; ordinal: number; name: string; description: string; questions: Question[] };

function LikertRow({
  question,
  index,
  value,
  labels,
  invalid,
  onChange,
}: {
  question: Question;
  index: number;
  value: AnswerValue | undefined;
  labels: string[];
  invalid: boolean;
  onChange: (v: AnswerValue) => void;
}) {
  const options: { v: AnswerValue; short: string; label: string }[] = [
    ...labels.map((label, i) => ({ v: i + 1, short: String(i + 1), label })),
    ...(question.allow_na ? [{ v: "na" as const, short: "K/A", label: "Không đủ thông tin / Không áp dụng" }] : []),
  ];
  return (
    <fieldset
      id={`q-${question.id}`}
      className={cn("rounded-lg border bg-card p-4", invalid && "border-destructive bg-destructive/5")}
    >
      <legend className="float-left mb-3 w-full text-sm font-medium leading-relaxed">
        <span className="mr-2 text-muted-foreground">{index}.</span>
        {question.content}
        {question.is_required && <span className="text-destructive"> *</span>}
      </legend>
      <div className="clear-both flex flex-wrap gap-2">
        {options.map((o) => {
          const checked = value === o.v;
          return (
            <label
              key={String(o.v)}
              title={o.label}
              className={cn(
                "flex min-h-11 min-w-11 flex-1 cursor-pointer flex-col items-center justify-center rounded-md border px-2 py-1.5 text-center transition-colors focus-within:ring-2 focus-within:ring-ring sm:flex-none sm:min-w-24",
                checked
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-accent",
              )}
            >
              <input
                type="radio"
                name={question.id}
                className="sr-only"
                checked={checked}
                onChange={() => onChange(o.v)}
                aria-label={`${o.short} – ${o.label}`}
              />
              <span className="text-sm font-semibold">{o.short}</span>
              <span className="hidden text-[11px] leading-tight opacity-80 sm:block">{o.label}</span>
            </label>
          );
        })}
      </div>
      {invalid && <p className="mt-2 text-xs text-destructive">Vui lòng chọn một phương án cho câu hỏi này.</p>}
    </fieldset>
  );
}

function TakeSurvey() {
  const { surveyId, classId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: access } = useSuspenseQuery(accessQuery);
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: allQuestions } = useSuspenseQuery(questionsQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { data: draft } = useSuspenseQuery(draftQuery(surveyId, classId));
  const task = tasks.find((t) => t.survey_id === surveyId && t.class_id === classId);

  const groups = useMemo(() => {
    const map = new Map<string, Group>();
    for (const q of allQuestions) {
      if (q.faculty_id && q.faculty_id !== task?.faculty_id) continue;
      const g = map.get(q.criterion.id) ?? { ...q.criterion, questions: [] };
      g.questions.push(q);
      map.set(q.criterion.id, g);
    }
    return [...map.values()].sort((a, b) => a.ordinal - b.ordinal);
  }, [allQuestions, task?.faculty_id]);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(() => draft?.answers ?? {});
  const [comments, setComments] = useState<Record<string, string>>(() => draft?.comments ?? {});
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!task) return <RouteNotFound />;

  const required = groups.flatMap((g) => g.questions.filter((q) => q.type === "likert" && q.is_required));
  const answered = required.filter((q) => answers[q.id] !== undefined).length;
  const percent = completionPercent(answered, required.length);
  const missingIn = (g: Group) =>
    g.questions.filter((q) => q.type === "likert" && q.is_required && answers[q.id] === undefined);

  const totalSteps = groups.length + 1;
  const group = step > 0 ? groups[step - 1] : undefined;
  const isLast = step === totalSteps - 1;
  const locked = task.completed || !task.is_open;

  async function saveDraft(silent = false) {
    if (!access || locked) return;
    const { error } = await sb.from("survey_drafts").upsert(
      { user_id: access.userId, survey_id: surveyId, class_id: classId, answers, comments, updated_at: new Date().toISOString() },
      { onConflict: "user_id,survey_id,class_id" },
    );
    if (error) toast.error(friendlyError(error));
    else if (!silent) toast.success("Đã lưu tạm. Bạn có thể quay lại tiếp tục sau.");
  }

  function go(next: number) {
    setShowErrors(false);
    setStep(next);
    window.scrollTo({ top: 0 });
    void saveDraft(true);
  }

  function next() {
    if (group) {
      const missing = missingIn(group);
      if (missing.length > 0) {
        setShowErrors(true);
        toast.error(`Còn ${missing.length} câu hỏi bắt buộc chưa trả lời trong nhóm này.`);
        document.getElementById(`q-${missing[0]?.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
    go(step + 1);
  }

  async function submit() {
    const firstBad = groups.findIndex((g) => missingIn(g).length > 0);
    if (firstBad >= 0) {
      setStep(firstBad + 1);
      setShowErrors(true);
      toast.error(`Nhóm ${groups[firstBad]?.ordinal} còn câu hỏi bắt buộc chưa trả lời.`);
      return;
    }
    setBusy(true);
    const { error } = await sb.rpc("submit_survey", {
      _survey_id: surveyId,
      _class_id: classId,
      _answers: Object.entries(answers).map(([question_id, v]) => ({
        question_id,
        score: v === "na" ? null : v,
        na: v === "na",
      })),
      _comments: Object.entries(comments).map(([question_id, content]) => ({ question_id, content })),
    });
    setBusy(false);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: tasksQuery.queryKey });
    void navigate({ to: "/done" });
  }

  const info: [string, string][] = [
    ["Trường", UNIVERSITY],
    ["Khoa/viện đào tạo", task.faculty_name],
    ["Ngành đào tạo", task.major_name ?? "—"],
    ["Chương trình đào tạo", task.program ?? "—"],
    ["Mã học phần", task.course_code],
    ["Tên học phần", task.course_name],
    ["Học kỳ", task.semester_name],
    ["Năm học", task.year_name],
    ["Giảng viên", task.lecturer_name],
    ["Hình thức giảng dạy", MODE_LABELS[task.mode] ?? task.mode],
    ["Số tín chỉ", String(task.credits)],
    ["Lớp học phần", task.class_code],
  ];

  let counter = 0;

  return (
    <div className="min-h-screen bg-secondary/40">
      <header className="sticky top-0 z-20 border-b bg-card">
        <div className="mx-auto max-w-4xl px-4 py-3">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <Brand compact />
            <Button variant="ghost" size="sm" asChild className="shrink-0">
              <Link to="/surveys">Thoát</Link>
            </Button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Progress value={percent} aria-label="Tiến độ hoàn thành" className="h-2" />
            <span className="shrink-0 text-sm font-semibold tabular-nums">{percent}%</span>
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {task.course_name} · Bước {step + 1}/{totalSteps} · Đã trả lời {answered}/{required.length} câu bắt buộc
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        <nav aria-label="Các nhóm tiêu chí" className="mb-6 flex gap-1.5 overflow-x-auto pb-2">
          {[{ ordinal: 1, done: true }, ...groups.map((g) => ({ ordinal: g.ordinal, done: missingIn(g).length === 0 }))].map((s, i) => (
            <button
              key={s.ordinal}
              type="button"
              onClick={() => go(i)}
              aria-current={i === step ? "step" : undefined}
              aria-label={`Nhóm ${s.ordinal}`}
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-medium transition-colors",
                i === step
                  ? "border-primary bg-primary text-primary-foreground"
                  : s.done && i !== 0
                    ? "border-success/40 bg-success/10 text-success"
                    : "bg-card text-muted-foreground hover:bg-accent",
              )}
            >
              {s.done && i !== step && i !== 0 ? <Check className="size-4" /> : s.ordinal}
            </button>
          ))}
        </nav>

        {locked && (
          <p role="alert" className="mb-6 rounded-lg border border-warning/50 bg-warning/10 p-4 text-sm">
            {task.completed ? "Bạn đã hoàn thành khảo sát cho học phần này." : "Đợt khảo sát này đã đóng."}
          </p>
        )}

        {step === 0 ? (
          <section>
            <p className="text-sm font-semibold text-primary">Nhóm 1</p>
            <h1 className="mt-1 text-2xl font-semibold">Thông tin chung về khóa học</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {task.survey_title}. Hạn trả lời: {fmtDateTime(task.closes_at)}. Đối tượng: sinh viên đang
              hoặc đã học học phần.
            </p>
            <dl className="mt-6 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2">
              {info.map(([k, v]) => (
                <div key={k} className="bg-card p-4">
                  <dt className="text-xs text-muted-foreground">{k}</dt>
                  <dd className="mt-1 text-sm font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 rounded-lg border bg-card p-4 text-sm leading-relaxed text-muted-foreground">
              Phần trả lời không yêu cầu bất kỳ thông tin định danh nào. Hệ thống chỉ ghi nhận bạn đã
              hoàn thành khảo sát; nội dung trả lời được lưu tách rời và không thể truy ngược về bạn.
              Vui lòng không ghi tên hay mã số sinh viên trong các câu hỏi mở.
            </p>
          </section>
        ) : group ? (
          <section>
            <p className="text-sm font-semibold text-primary">Nhóm {group.ordinal}</p>
            <h1 className="mt-1 text-2xl font-semibold">{group.name}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{group.description}</p>

            {group.questions.some((q) => q.type === "likert") && (
              <div className="mt-5 flex flex-wrap items-center gap-2 rounded-lg border bg-card p-3">
                <span className="text-sm text-muted-foreground">Chọn nhanh cho cả nhóm:</span>
                {settings.scale_labels.map((label, i) => (
                  <Button
                    key={label}
                    type="button"
                    variant="outline"
                    size="sm"
                    title={label}
                    disabled={locked}
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        ...Object.fromEntries(group.questions.filter((q) => q.type === "likert").map((q) => [q.id, i + 1])),
                      }))
                    }
                  >
                    Tất cả {i + 1}
                  </Button>
                ))}
              </div>
            )}

            <div className="mt-5 space-y-3">
              {group.questions.map((q) => {
                counter += 1;
                return q.type === "likert" ? (
                  <LikertRow
                    key={q.id}
                    question={q}
                    index={counter}
                    value={answers[q.id]}
                    labels={settings.scale_labels}
                    invalid={showErrors && q.is_required && answers[q.id] === undefined}
                    onChange={(v) => !locked && setAnswers((prev) => ({ ...prev, [q.id]: v }))}
                  />
                ) : (
                  <div key={q.id} className="rounded-lg border bg-card p-4">
                    <label htmlFor={`c-${q.id}`} className="text-sm font-medium leading-relaxed">
                      <span className="mr-2 text-muted-foreground">{counter}.</span>
                      {q.content} <span className="font-normal text-muted-foreground">(không bắt buộc)</span>
                    </label>
                    <Textarea
                      id={`c-${q.id}`}
                      className="mt-3"
                      rows={3}
                      maxLength={2000}
                      disabled={locked}
                      value={comments[q.id] ?? ""}
                      onChange={(e) => setComments((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" onClick={() => go(step - 1)} disabled={step === 0}>
            <ArrowLeft className="size-4" /> Quay lại
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => void saveDraft()} disabled={locked}>
              <Save className="size-4" /> Lưu tạm
            </Button>
            {isLast ? (
              <Button onClick={submit} disabled={busy || locked}>
                <Send className="size-4" /> {busy ? "Đang gửi…" : "Gửi khảo sát"}
              </Button>
            ) : (
              <Button onClick={next}>
                Tiếp tục <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
