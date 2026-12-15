import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { ReportFilters, SuppressedNotice } from "@/components/report-filters";
import { PagePending, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { accessQuery, hasAny, REPORT_ROLES, requireRoles } from "@/lib/access";
import { UNIVERSITY } from "@/lib/constants";
import { exportCsv, exportPdf, exportXlsx, type Sheet } from "@/lib/export";
import { classify, fmtPercent, fmtScore } from "@/lib/rating";
import { catalogQuery, commentsQuery, describeFilters, parseReportSearch, reportQuery } from "@/lib/reports";
import { settingsQuery } from "@/lib/survey";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Báo cáo chất lượng giảng dạy" }] }),
  validateSearch: parseReportSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await requireRoles(context.queryClient, REPORT_ROLES);
    await Promise.all([
      context.queryClient.ensureQueryData(catalogQuery),
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(reportQuery(deps)),
      context.queryClient.ensureQueryData(commentsQuery(deps)),
    ]);
  },
  pendingComponent: PagePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Reports,
});

function Reports() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: r } = useSuspenseQuery(reportQuery(search));
  const { data: comments } = useSuspenseQuery(commentsQuery(search));
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const { data: access } = useSuspenseQuery(accessQuery);
  const [busy, setBusy] = useState(false);
  const bands = settings.rating_bands;
  const cls = (m: number | null) => classify(m, bands);
  const s = (m: number | null) => fmtScore(m);

  const tabs: { key: string; label: string; sheet: Sheet; note?: string }[] = [
    {
      key: "overview",
      label: "Tổng quan",
      sheet: {
        title: hasAny(access, ["admin", "qa", "board"]) && !search.faculty ? "Báo cáo chất lượng giảng dạy toàn trường" : "Báo cáo chất lượng giảng dạy",
        columns: ["Nhóm", "Nhóm tiêu chí", "Trọng số", "Điểm TB", "Số câu trả lời", "Xếp loại tham khảo"],
        rows: (r.by_criterion ?? []).map((c) => [c.ordinal, c.name, c.weight, s(c.mean), c.n, cls(c.mean)]),
      },
      note: `Điểm trung bình chung (có trọng số): ${s(r.kpis.overall ?? null)} · ${r.kpis.responses} phiếu trả lời · tỷ lệ tham gia ${fmtPercent(r.kpis.participated, r.kpis.eligible)}`,
    },
    {
      key: "faculty",
      label: "Theo khoa",
      sheet: {
        title: "Báo cáo chất lượng giảng dạy theo khoa và bộ môn",
        columns: ["Khoa/viện", "Bộ môn", "Điểm TB", "Số phiếu", "Xếp loại tham khảo"],
        rows: [
          ...(r.by_faculty ?? []).map((f) => [f.name, "(toàn khoa)", s(f.mean), f.n, cls(f.mean)]),
          ...(r.by_department ?? []).map((d) => [d.faculty, d.name, s(d.mean), d.n, cls(d.mean)]),
        ],
      },
    },
    {
      key: "lecturer",
      label: "Theo giảng viên",
      sheet: {
        title: "Báo cáo chất lượng giảng dạy theo giảng viên",
        columns: ["Mã GV", "Giảng viên", "Bộ môn", "Điểm TB", "Số phiếu", "Xếp loại tham khảo"],
        rows: (r.by_lecturer ?? []).map((l) => [l.code, l.name, l.department, s(l.mean), l.n, cls(l.mean)]),
      },
      note: "Kết quả khảo sát là một nguồn tham khảo, không phải căn cứ duy nhất để kết luận về năng lực giảng viên.",
    },
    {
      key: "course",
      label: "Theo học phần",
      sheet: {
        title: "Báo cáo chất lượng giảng dạy theo học phần",
        columns: ["Mã HP", "Học phần", "Điểm TB", "Số phiếu", "Xếp loại tham khảo"],
        rows: (r.by_course ?? []).map((c) => [c.code, c.name, s(c.mean), c.n, cls(c.mean)]),
      },
    },
    {
      key: "criteria",
      label: "Theo tiêu chí",
      sheet: {
        title: "Báo cáo điểm trung bình theo từng tiêu chí",
        columns: ["Nhóm", "Tiêu chí", "Điểm TB", "Số trả lời", "Tỷ lệ đồng ý (4–5)", "Không áp dụng", "Xếp loại tham khảo"],
        rows: (r.by_question ?? []).map((q) => [`${q.criterion_ordinal}.${q.ordinal}`, q.content, s(q.mean), q.n, fmtPercent(q.agree, q.n), q.na, cls(q.mean)]),
      },
    },
    {
      key: "trend",
      label: "So sánh học kỳ",
      sheet: {
        title: "Báo cáo so sánh giữa các học kỳ",
        columns: ["Học kỳ", "Điểm TB", "Số phiếu", "Xếp loại tham khảo", "Thay đổi so với kỳ trước"],
        rows: (r.trend ?? []).map((t, i, all) => {
          const prev = all[i - 1];
          const diff = prev ? t.mean - prev.mean : null;
          return [t.label, s(t.mean), t.n, cls(t.mean), diff == null ? "—" : `${diff >= 0 ? "+" : ""}${diff.toFixed(2).replace(".", ",")}`];
        }),
      },
      note: "So sánh học kỳ không phụ thuộc bộ lọc năm học và học kỳ.",
    },
    {
      key: "participation",
      label: "Tỷ lệ tham gia",
      sheet: {
        title: "Báo cáo tỷ lệ tham gia khảo sát",
        columns: ["Khoa/viện", "Lượt thuộc diện khảo sát", "Lượt đã tham gia", "Tỷ lệ"],
        rows: [
          ...(r.participation ?? []).map((p) => [p.faculty, p.eligible, p.participated, fmtPercent(p.participated, p.eligible)]),
          ["Tổng cộng", r.kpis.eligible, r.kpis.participated, fmtPercent(r.kpis.participated, r.kpis.eligible)],
        ],
      },
    },
    {
      key: "comments",
      label: "Ý kiến sinh viên",
      sheet: {
        title: "Báo cáo ý kiến và đề xuất của sinh viên",
        columns: ["Câu hỏi", "Ý kiến"],
        rows: comments.items.map((c) => [c.question, c.content]),
      },
      note: "Ý kiến được hiển thị ẩn danh, không kèm thời gian và theo thứ tự ngẫu nhiên (tối đa 400 ý kiến).",
    },
  ];

  const tab = tabs.find((t) => t.key === search.tab) ?? tabs[0];
  if (!tab) return null;
  const hidden = tab.key === "participation" ? false : tab.key === "comments" ? comments.suppressed : r.suppressed;
  const subtitle = `Phạm vi: ${describeFilters(search, catalog)} · Lập ngày ${new Date().toLocaleDateString("vi-VN")}`;

  async function run(kind: "csv" | "xlsx" | "pdf") {
    if (!tab) return;
    setBusy(true);
    try {
      if (kind === "csv") exportCsv(tab.sheet);
      else if (kind === "xlsx") await exportXlsx(tab.sheet);
      else await exportPdf(tab.sheet, UNIVERSITY, subtitle);
      toast.success("Đã xuất báo cáo.");
    } catch (e) {
      console.error(e);
      toast.error("Không xuất được báo cáo. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }
  const canExport = !hidden && tab.sheet.rows.length > 0;

  return (
    <AppShell
      title="Báo cáo"
      description="Bảng thống kê chi tiết theo phạm vi dữ liệu được lọc. Chỉ hiển thị số liệu tổng hợp; nhóm quá ít phản hồi được ẩn."
      actions={
        <>
          <Button variant="outline" disabled={!canExport || busy} onClick={() => void run("xlsx")}>
            <FileSpreadsheet className="size-4" /> Excel
          </Button>
          <Button variant="outline" disabled={!canExport || busy} onClick={() => void run("pdf")}>
            <FileText className="size-4" /> PDF
          </Button>
          <Button variant="outline" disabled={!canExport || busy} onClick={() => void run("csv")}>
            <Download className="size-4" /> CSV
          </Button>
          <Button disabled={!canExport} onClick={() => window.print()}>
            <Printer className="size-4" /> In
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <ReportFilters value={search} onChange={(next) => void navigate({ to: ".", search: () => next })} />

        <Tabs value={tab.key} onValueChange={(v) => void navigate({ to: ".", search: (prev) => ({ ...prev, tab: v }) })} className="print:hidden">
          <TabsList className="h-auto flex-wrap justify-start">
            {tabs.map((t) => (
              <TabsTrigger key={t.key} value={t.key}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <section className="rounded-xl border bg-card p-4 shadow-soft sm:p-6">
          <p className="hidden text-xs font-semibold uppercase tracking-wider print:block">{UNIVERSITY}</p>
          <h2 className="text-lg font-semibold">{tab.sheet.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
          {tab.note ? <p className="mt-2 text-sm text-muted-foreground">{tab.note}</p> : null}

          <div className="mt-4">
            {hidden ? (
              <SuppressedNotice min={r.min_group} />
            ) : tab.sheet.rows.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Không có dữ liệu trong phạm vi đã chọn.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {tab.sheet.columns.map((c) => (
                        <TableHead key={c}>{c}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tab.sheet.rows.map((row, i) => (
                      <TableRow key={i} className="print-avoid-break">
                        {row.map((cell, j) => (
                          <TableCell key={j} className={typeof cell === "number" ? "tabular-nums" : "min-w-24"}>
                            {cell}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
