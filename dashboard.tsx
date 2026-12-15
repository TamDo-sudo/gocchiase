import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AppShell } from "@/components/app-shell";
import { ReportFilters, SuppressedNotice } from "@/components/report-filters";
import { PagePending, RouteError, RouteNotFound } from "@/components/route-states";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { REPORT_ROLES, requireRoles } from "@/lib/access";
import { bandIndex, classify, fmtPercent, fmtScore } from "@/lib/rating";
import { catalogQuery, parseReportSearch, reportQuery } from "@/lib/reports";
import { settingsQuery } from "@/lib/survey";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard chất lượng giảng dạy" }] }),
  validateSearch: parseReportSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await requireRoles(context.queryClient, REPORT_ROLES);
    await Promise.all([
      context.queryClient.ensureQueryData(catalogQuery),
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(reportQuery(deps)),
    ]);
  },
  pendingComponent: PagePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Dashboard,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const BAND_CLASSES = [
  "bg-destructive text-destructive-foreground",
  "bg-warning text-foreground",
  "bg-muted text-foreground",
  "bg-chart-2 text-primary-foreground",
  "bg-success text-primary-foreground",
];
const tooltipStyle = { borderRadius: 8, border: "1px solid var(--border)", fontSize: 12 };

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-soft">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

function ChartCard({ title, note, children, wide }: { title: string; note?: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={`print-avoid-break rounded-xl border bg-card p-4 shadow-soft ${wide ? "lg:col-span-2" : ""}`}>
      <h2 className="font-sans text-sm font-semibold">{title}</h2>
      {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
      <div className="mt-4 h-72">{children}</div>
    </section>
  );
}

function Dashboard() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: r } = useSuspenseQuery(reportQuery(search));
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const bands = settings.rating_bands;
  const k = r.kpis;

  const criteria = (r.by_criterion ?? []).map((c) => ({ ...c, label: `N${c.ordinal}` }));
  const likertTotal = (r.likert ?? []).reduce((s, x) => s + x.count, 0);
  const likert = [1, 2, 3, 4, 5].map((score) => {
    const count = r.likert?.find((x) => x.score === score)?.count ?? 0;
    return { label: `${score} – ${settings.scale_labels[score - 1] ?? ""}`, short: String(score), percent: likertTotal ? +((count / likertTotal) * 100).toFixed(1) : 0, count };
  });
  const sat = r.satisfaction;
  const satData = sat
    ? [
        { name: "Hài lòng (4–5)", value: sat.satisfied },
        { name: "Trung lập (3)", value: sat.neutral },
        { name: "Chưa hài lòng (1–2)", value: sat.dissatisfied },
      ]
    : [];
  const satTotal = satData.reduce((s, x) => s + x.value, 0);
  const faculties = [...new Set((r.by_faculty_criterion ?? []).map((x) => x.faculty))].sort();
  const grouped = criteria.map((c) => {
    const row: Record<string, string | number> = { label: c.label };
    for (const x of r.by_faculty_criterion ?? []) if (x.ordinal === c.ordinal) row[x.faculty] = x.mean;
    return row;
  });

  return (
    <AppShell
      title="Dashboard chất lượng giảng dạy"
      description="Số liệu tổng hợp từ phản hồi ẩn danh của sinh viên. Kết quả khảo sát là một nguồn tham khảo, không phải căn cứ duy nhất để kết luận về năng lực giảng viên."
    >
      <div className="space-y-6">
        <ReportFilters value={search} onChange={(next) => void navigate({ to: ".", search: () => next })} />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Sinh viên thuộc diện khảo sát" value={k.eligible.toLocaleString("vi-VN")} hint="Tính theo lượt sinh viên – lớp học phần" />
          <Kpi label="Lượt đã tham gia" value={k.participated.toLocaleString("vi-VN")} />
          <Kpi label="Tỷ lệ hoàn thành" value={fmtPercent(k.participated, k.eligible)} />
          <Kpi label="Đợt khảo sát đang diễn ra" value={String(k.active_surveys)} />
          {!r.suppressed && (
            <>
              <Kpi label="Giảng viên được đánh giá" value={String(k.lecturers ?? 0)} />
              <Kpi label="Học phần được đánh giá" value={String(k.courses ?? 0)} />
              <Kpi label="Điểm trung bình" value={fmtScore(k.overall)} hint={`Xếp loại tham khảo: ${classify(k.overall, bands)}`} />
              <div className="rounded-xl border bg-card p-4 shadow-soft">
                <p className="text-xs text-muted-foreground">Điểm trung bình theo khoa</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {(r.by_faculty ?? []).map((f) => (
                    <li key={f.id} className="flex justify-between gap-2">
                      <span className="truncate" title={f.name}>{f.code}</span>
                      <span className="font-semibold tabular-nums">{fmtScore(f.mean)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        {r.suppressed ? (
          <SuppressedNotice min={r.min_group} />
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Điểm đánh giá theo nhóm tiêu chí" note="N2–N12 là số thứ tự nhóm tiêu chí; thang điểm 1–5">
                <ResponsiveContainer>
                  <BarChart data={criteria}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="label" fontSize={12} />
                    <YAxis domain={[1, 5]} fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => fmtScore(v)} labelFormatter={(_, p) => p[0]?.payload.name ?? ""} />
                    <Bar dataKey="mean" name="Điểm TB" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="So sánh các nhóm tiêu chí chất lượng giảng dạy" note="Biểu đồ radar theo điểm trung bình từng nhóm">
                <ResponsiveContainer>
                  <RadarChart data={criteria} outerRadius="75%">
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis dataKey="label" fontSize={12} />
                    <PolarRadiusAxis domain={[1, 5]} tickCount={5} fontSize={10} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => fmtScore(v)} labelFormatter={(_, p) => p[0]?.payload.name ?? ""} />
                    <Radar dataKey="mean" name="Điểm TB" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.3} />
                  </RadarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Xu hướng chất lượng giảng dạy qua các học kỳ" note="Không phụ thuộc bộ lọc năm học, học kỳ">
                <ResponsiveContainer>
                  <LineChart data={r.trend ?? []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="label" fontSize={11} />
                    <YAxis domain={[1, 5]} fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => fmtScore(v)} />
                    <Line type="monotone" dataKey="mean" name="Điểm TB" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Mức độ hài lòng của sinh viên" note="Theo các câu hỏi nhóm Đánh giá tổng thể">
                {satTotal > 0 ? (
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={satData} dataKey="value" nameKey="name" innerRadius="45%" outerRadius="75%" paddingAngle={2}>
                        {["var(--success)", "var(--chart-4)", "var(--destructive)"].map((c) => (
                          <Cell key={c} fill={c} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => fmtPercent(v, satTotal)} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="pt-24 text-center text-sm text-muted-foreground">Bộ lọc hiện tại không gồm nhóm Đánh giá tổng thể.</p>
                )}
              </ChartCard>

              <ChartCard title="So sánh kết quả giữa các khoa" note="Điểm trung bình từng nhóm tiêu chí theo khoa/viện" wide>
                <ResponsiveContainer>
                  <BarChart data={grouped}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="label" fontSize={12} />
                    <YAxis domain={[1, 5]} fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => fmtScore(v)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {faculties.map((f, i) => (
                      <Bar key={f} dataKey={f} fill={COLORS[i % COLORS.length] ?? "var(--chart-1)"} radius={[3, 3, 0, 0]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Phân bố lựa chọn theo mức Likert" note="Tỷ lệ % trên tổng số câu trả lời có điểm">
                <ResponsiveContainer>
                  <BarChart data={likert} layout="vertical" margin={{ left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                    <XAxis type="number" unit="%" fontSize={12} />
                    <YAxis type="category" dataKey="short" width={24} fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${String(v).replace(".", ",")}%`} labelFormatter={(_, p) => p[0]?.payload.label ?? ""} />
                    <Bar dataKey="percent" name="Tỷ lệ" fill="var(--chart-2)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <section className="print-avoid-break rounded-xl border bg-card p-4 shadow-soft">
                <h2 className="font-sans text-sm font-semibold">Xếp loại mức độ đạt được của các tiêu chí</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Quy ước phân loại tham khảo do nhà trường cấu hình, không phải chuẩn kiểm định chính thức.
                </p>
                <div className="mt-3 overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nhóm tiêu chí</TableHead>
                        <TableHead className="text-right">Điểm TB</TableHead>
                        <TableHead>Xếp loại</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {criteria.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="text-sm">
                            {c.ordinal}. {c.name}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">{fmtScore(c.mean)}</TableCell>
                          <TableCell>
                            <Badge className={BAND_CLASSES[Math.max(0, bandIndex(c.mean, bands))] ?? ""}>{classify(c.mean, bands)}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
