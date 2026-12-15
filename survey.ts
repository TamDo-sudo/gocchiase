import { queryOptions } from "@tanstack/react-query";

import { sb, unwrap } from "@/lib/db";
import { DEFAULT_BANDS, type Band } from "@/lib/rating";

export type Task = {
  survey_id: string;
  survey_title: string;
  opens_at: string;
  closes_at: string;
  is_open: boolean;
  class_id: string;
  class_code: string;
  course_code: string;
  course_name: string;
  credits: number;
  lecturer_name: string;
  mode: string;
  semester_name: string;
  year_name: string;
  faculty_id: string;
  faculty_name: string;
  major_name: string | null;
  program: string | null;
  completed: boolean;
};

export const tasksQuery = queryOptions({
  queryKey: ["tasks"],
  queryFn: async () => unwrap<Task[]>(await sb.rpc("my_survey_tasks")),
});

export type Question = {
  id: string;
  ordinal: number;
  content: string;
  type: "likert" | "open";
  allow_na: boolean;
  is_required: boolean;
  faculty_id: string | null;
  criterion: { id: string; ordinal: number; name: string; description: string };
};

export const questionsQuery = queryOptions({
  queryKey: ["active-questions"],
  queryFn: async () => {
    const rows = unwrap<Question[]>(
      await sb
        .from("survey_questions")
        .select(
          "id, ordinal, content, type, allow_na, is_required, faculty_id, criterion:survey_criteria!inner(id, ordinal, name, description, is_active)",
        )
        .eq("is_active", true)
        .eq("criterion.is_active", true),
    );
    return rows.sort(
      (a, b) => a.criterion.ordinal - b.criterion.ordinal || a.ordinal - b.ordinal,
    );
  },
});

export type Settings = {
  min_group_size: number;
  rating_bands: Band[];
  scale_labels: string[];
  contact_email: string;
};

export const DEFAULT_SCALE = [
  "Hoàn toàn không đồng ý",
  "Không đồng ý",
  "Bình thường",
  "Đồng ý",
  "Hoàn toàn đồng ý",
];

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async (): Promise<Settings> => {
    const row = unwrap<Settings | null>(await sb.from("app_settings").select("*").maybeSingle());
    return {
      min_group_size: row?.min_group_size ?? 5,
      rating_bands: row?.rating_bands?.length ? row.rating_bands : DEFAULT_BANDS,
      scale_labels: row?.scale_labels?.length === 5 ? row.scale_labels : DEFAULT_SCALE,
      contact_email: row?.contact_email ?? "",
    };
  },
});

export type AnswerValue = number | "na";
export type Draft = { answers: Record<string, AnswerValue>; comments: Record<string, string> };

export const draftQuery = (surveyId: string, classId: string) =>
  queryOptions({
    queryKey: ["draft", surveyId, classId],
    staleTime: 0,
    queryFn: async () =>
      unwrap<Draft | null>(
        await sb
          .from("survey_drafts")
          .select("answers, comments")
          .eq("survey_id", surveyId)
          .eq("class_id", classId)
          .maybeSingle(),
      ),
  });

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
