import { useSuspenseQuery } from "@tanstack/react-query";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { accessQuery, hasAny } from "@/lib/access";
import { catalogQuery, type ReportSearch } from "@/lib/reports";

const ALL = "__all";

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | undefined;
  options: { value: string; label: string }[];
  onChange: (v: string | undefined) => void;
}) {
  const id = `filter-${label}`;
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Select value={value ?? ALL} onValueChange={(v) => onChange(v === ALL ? undefined : v)}>
        <SelectTrigger id={id} className="w-full bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Tất cả</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function ReportFilters({
  value,
  onChange,
}: {
  value: ReportSearch;
  onChange: (next: ReportSearch) => void;
}) {
  const { data: c } = useSuspenseQuery(catalogQuery);
  const { data: access } = useSuspenseQuery(accessQuery);
  const wide = hasAny(access, ["admin", "qa", "board"]);
  const staff = wide || hasAny(access, ["faculty_manager"]);

  const set = (key: keyof ReportSearch, v: string | undefined, clear: (keyof ReportSearch)[] = []) => {
    const next: ReportSearch = { ...value };
    for (const k of [key, ...clear]) delete next[k];
    if (v) next[key] = v;
    onChange(next);
  };

  const facultyId = value.faculty ?? (wide ? undefined : (access?.facultyId ?? undefined));
  const deptIds = new Set(c.departments.filter((d) => !facultyId || d.faculty_id === facultyId).map((d) => d.id));
  const active = Object.keys(value).some((k) => k !== "tab");

  return (
    <section aria-label="Bộ lọc dữ liệu" className="rounded-xl border bg-card p-4 shadow-soft print:hidden">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FilterSelect label="Năm học" value={value.year} options={c.years.map((y) => ({ value: y.id, label: y.name }))} onChange={(v) => set("year", v, ["semester"])} />
        <FilterSelect
          label="Học kỳ"
          value={value.semester}
          options={c.semesters
            .filter((s) => !value.year || s.academic_year_id === value.year)
            .map((s) => ({ value: s.id, label: `${s.name} · ${c.years.find((y) => y.id === s.academic_year_id)?.name ?? ""}` }))}
          onChange={(v) => set("semester", v)}
        />
        {wide && (
          <FilterSelect label="Khoa/viện" value={value.faculty} options={c.faculties.map((f) => ({ value: f.id, label: f.name }))} onChange={(v) => set("faculty", v, ["major", "lecturer", "course"])} />
        )}
        <FilterSelect
          label="Ngành đào tạo"
          value={value.major}
          options={c.majors.filter((m) => !facultyId || m.faculty_id === facultyId).map((m) => ({ value: m.id, label: m.name }))}
          onChange={(v) => set("major", v)}
        />
        {staff && (
          <FilterSelect
            label="Giảng viên"
            value={value.lecturer}
            options={c.lecturers.filter((l) => deptIds.has(l.department_id)).map((l) => ({ value: l.id, label: l.full_name }))}
            onChange={(v) => set("lecturer", v)}
          />
        )}
        <FilterSelect
          label="Học phần"
          value={value.course}
          options={c.courses.filter((x) => deptIds.has(x.department_id)).map((x) => ({ value: x.id, label: `${x.code} – ${x.name}` }))}
          onChange={(v) => set("course", v)}
        />
        <FilterSelect
          label="Nhóm tiêu chí"
          value={value.criterion}
          options={c.criteria.map((x) => ({ value: x.id, label: `Nhóm ${x.ordinal}. ${x.name}` }))}
          onChange={(v) => set("criterion", v)}
        />
        <div className="flex items-end">
          <Button variant="outline" disabled={!active} onClick={() => onChange(value.tab ? { tab: value.tab } : {})} className="w-full">
            <X className="size-4" /> Xóa bộ lọc
          </Button>
        </div>
      </div>
    </section>
  );
}

export function SuppressedNotice({ min }: { min: number }) {
  return (
    <div role="status" className="rounded-xl border border-warning/50 bg-warning/10 p-5 text-sm leading-relaxed">
      <p className="font-semibold">Chưa đủ dữ liệu để hiển thị</p>
      <p className="mt-1 text-muted-foreground">
        Nhóm được chọn có dưới {min} phản hồi. Để bảo vệ danh tính người trả lời, hệ thống không hiển
        thị kết quả của nhóm quá nhỏ. Hãy mở rộng bộ lọc.
      </p>
    </div>
  );
}
