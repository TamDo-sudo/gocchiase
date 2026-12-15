export type Cell = string | number | null;
export type Sheet = { title: string; columns: string[]; rows: Cell[][] };

const fileName = (title: string, ext: string) =>
  `${title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()}.${ext}`;

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function sheetToCsv(sheet: Sheet): string {
  const esc = (v: Cell) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [sheet.columns, ...sheet.rows].map((r) => r.map(esc).join(",")).join("\r\n");
}

export function exportCsv(sheet: Sheet) {
  // BOM so Excel reads Vietnamese text as UTF-8.
  downloadBlob(new Blob(["\ufeff", sheetToCsv(sheet)], { type: "text/csv;charset=utf-8" }), fileName(sheet.title, "csv"));
}

export async function exportXlsx(sheet: Sheet) {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const data = [
    sheet.columns.map((value) => ({ value, fontWeight: "bold" as const })),
    ...sheet.rows.map((r) => r.map((value) => ({ value: value ?? "" }))),
  ];
  const blob = await writeExcelFile(data).toBlob();
  downloadBlob(blob, fileName(sheet.title, "xlsx"));
}

async function fontBase64(url: string): Promise<string> {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function exportPdf(sheet: Sheet, header: string, subtitle: string) {
  const [{ jsPDF }, { default: autoTable }, regular, bold] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    import("dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url"),
    import("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url"),
  ]);
  const doc = new jsPDF({ orientation: sheet.columns.length > 5 ? "landscape" : "portrait" });
  // The built-in PDF fonts have no Vietnamese glyphs, so embed one that does.
  doc.addFileToVFS("DejaVuSans.ttf", await fontBase64(regular.default));
  doc.addFont("DejaVuSans.ttf", "DejaVu", "normal");
  doc.addFileToVFS("DejaVuSans-Bold.ttf", await fontBase64(bold.default));
  doc.addFont("DejaVuSans-Bold.ttf", "DejaVu", "bold");
  doc.setFont("DejaVu", "bold");
  doc.setFontSize(10);
  doc.text(header, 14, 14);
  doc.setFontSize(14);
  doc.text(sheet.title, 14, 23);
  doc.setFont("DejaVu", "normal");
  doc.setFontSize(9);
  doc.text(doc.splitTextToSize(subtitle, doc.internal.pageSize.getWidth() - 28) as string[], 14, 30);
  autoTable(doc, {
    startY: 40,
    head: [sheet.columns],
    body: sheet.rows.map((r) => r.map((c) => (c == null ? "" : String(c)))),
    styles: { font: "DejaVu", fontSize: 8, cellPadding: 2 },
    headStyles: { font: "DejaVu", fontStyle: "bold", fillColor: [30, 58, 138] },
  });
  downloadBlob(doc.output("blob"), fileName(sheet.title, "pdf"));
}
