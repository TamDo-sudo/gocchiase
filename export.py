import io
import pandas as pd

EXPORT_COLS = {"timestamp": "Thời gian", "school": "Trường", "faculty": "Khoa/Viện", "course": "Học phần",
               "lecturer": "Giảng viên", "term": "Học kỳ", "year": "Khóa", "sid": "Mã nhóm", "title": "Tiêu chí",
               "avg": "Điểm TB", "note": "Góp ý", "survey_version": "Phiên bản phiếu", "data_type": "Loại dữ liệu"}


def _safe(v):
    """Chống CSV/Excel formula injection."""
    s = str(v)
    return "'" + s if s[:1] in ("=", "+", "-", "@") else v


def prepare(df: pd.DataFrame, include_notes: bool, include_identity: bool = False) -> pd.DataFrame:
    cols = dict(EXPORT_COLS)
    if not include_notes:
        cols.pop("note")
    out = df[list(cols)].rename(columns=cols).copy()
    if include_identity:
        out.insert(1, "Người gửi", df["name"].values)
    for c in out.columns:
        if pd.api.types.is_object_dtype(out[c]) or pd.api.types.is_string_dtype(out[c]):
            out[c] = out[c].map(_safe)
    return out


def to_csv(df) -> bytes:
    return df.to_csv(index=False).encode("utf-8-sig")        # utf-8-sig để Excel đọc đúng tiếng Việt


def to_xlsx(sheets: dict) -> bytes:
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as w:
        for name, d in sheets.items():
            d.to_excel(w, sheet_name=name[:31], index=False)
    return buf.getvalue()
