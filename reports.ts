import { queryOptions } from "@tanstack/react-query";

import { sb, unwrap } from "@/lib/db";

export type ReportSearch = {
  year?: string;
  semester?: string;
  faculty?: string;
  major?: string;
  lecturer?: string;
  course?: string;
  criterion?: string;
  tab?: string;
};
const KEYS = ["year", "semester", "faculty", "major", "lecturer", "course", "criterion", "tab"] as const;

export function parseReportSearch(s: Record<string, unknown>): ReportSearch {
  const out: ReportSearch = {};
  for (const k of KEYS) {
    const v = s[k];
    if (typeof v === "string" && v) out[k] = v;
  }
  return out;
}

function rpcArgs(f: ReportSearch, withCriterion: boolean) {
  const a: Record<string, string> = {};
  if (f.year) a["_year"] = f.year;
  if (f.semester) a["_semester"] = f.semester;
  if (f.faculty) a["_faculty"] = f.faculty;
  if (f.major) a["_major"] = f.major;
  if (f.lecturer) a["_lecturer"] = f.lecturer;
  if (f.course) a["_course"] = f.course;
  if (withCriterion && f.criterion) a["_criterion"] = f.criterion;
  return a;
}

type Scored = { mean: number | null; n: number };
export type Report = {
  suppressed: boolean;
  min_group: number;
  kpis: {
    eligible: number;
    participated: number;
    responses: number;
    active_surveys: number;
    lecturers?: number;
    courses?: number;
    overall?: number | null;
  };
  by_criterion?: (Scored & { id: string; ordinal: number; name: string; weight: number })[];
  by_question?: (Scored & {
    id: string;
    criterion_ordinal: number;
    criterion_name: string;
    ordinal: number;
    content: string;
    na: number;
    agree: number;
  })[];
  likert?: { score: number; count: number }[];
  satisfaction?: { satisfied: number; neutral: number; dissatisfied: number };
  by_faculty?: (Scored & { id: string; code: string; name: string })[];
  by_faculty_criterion?: { faculty: string; ordinal: number; name: string; mean: number }[];
  by_department?: (Scored & { id: string; name: string; faculty: string })[];
  by_lecturer?: (Scored & { id: string; code: string; name: string; department: string })[];
  by_course?: (Scored & { id: string; code: string; name: string })[];
  participation?: { faculty: string; code: string; eligible: number; participated: number }[];
  trend?: { label: string; mean: number; n: number }[];
};

export const reportQuery = (f: ReportSearch) => {
  const args = rpcArgs(f, true);
  return queryOptions({
    queryKey: ["report", args],
    queryFn: async () => unwrap<Report>(await sb.rpc("report_summary", args)),
  });
};

export type Comments = {
  suppressed: boolean;
  min_group: number;
  items: { ordinal: number; question: string; content: string }[];
};
export const commentsQuery = (f: ReportSearch) => {
  const args = rpcArgs(f, false);
  return queryOptions({
    queryKey: ["report-comments", args],
    queryFn: async () => unwrap<Comments>(await sb.rpc("report_comments", args)),
  });
};

type Named = { id: string; name: string };
export type Catalog = {
  years: Named[];
  semesters: (Named & { academic_year_id: string; ordinal: number })[];
  faculties: (Named & { code: string })[];
  departments: (Named & { faculty_id: string })[];
  majors: (Named & { faculty_id: string; code: string })[];
  lecturers: { id: string; full_name: string; code: string; department_id: string }[];
  courses: (Named & { code: string; department_id: string })[];
  criteria: (Named & { ordinal: number })[];
};

export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  staleTime: 60_000,
  queryFn: async (): Promise<Catalog> => {
    const [years, semesters, faculties, departments, majors, lecturers, courses, criteria] = await Promise.all([
      sb.from("academic_years").select("id, name").order("name"),
      sb.from("semesters").select("id, name, academic_year_id, ordinal").order("ordinal"),
      sb.from("faculties").select("id, code, name").order("name"),
      sb.from("departments").select("id, name, faculty_id").order("name"),
      sb.from("majors").select("id, code, name, faculty_id").order("name"),
      sb.from("lecturers").select("id, full_name, code, department_id").order("full_name"),
      sb.from("courses").select("id, code, name, department_id").order("name"),
      sb.from("survey_criteria").select("id, ordinal, name").order("ordinal"),
    ]);
    return {
      years: unwrap(years),
      semesters: unwrap(semesters),
      faculties: unwrap(faculties),
      departments: unwrap(departments),
      majors: unwrap(majors),
      lecturers: unwrap(lecturers),
      courses: unwrap(courses),
      criteria: unwrap(criteria),
    };
  },
});

export function semesterLabel(c: Catalog, id: string) {
  const s = c.semesters.find((x) => x.id === id);
  const y = c.years.find((x) => x.id === s?.academic_year_id);
  return s ? `${s.name} · ${y?.name ?? ""}` : "";
}

/** Human-readable summary of the active filters, for report headers. */
export function describeFilters(f: ReportSearch, c: Catalog): string {
  const parts: string[] = [];
  const name = (list: { id: string; name?: string; full_name?: string }[], id?: string) => {
    const x = list.find((i) => i.id === id);
    return x?.name ?? x?.full_name;
  };
  if (f.year) parts.push(`Năm học ${name(c.years, f.year) ?? ""}`);
  if (f.semester) parts.push(semesterLabel(c, f.semester));
  if (f.faculty) parts.push(name(c.faculties, f.faculty) ?? "");
  if (f.major) parts.push(`Ngành ${name(c.majors, f.major) ?? ""}`);
  if (f.lecturer) parts.push(`GV ${name(c.lecturers, f.lecturer) ?? ""}`);
  if (f.course) parts.push(`HP ${name(c.courses, f.course) ?? ""}`);
  return parts.filter(Boolean).join(" · ") || "Toàn trường, tất cả học kỳ";
}
