"""Thống kê thuần (không phụ thuộc Streamlit) để dễ kiểm thử."""
import re
import unicodedata
import pandas as pd

from .criteria import IDS, SURVEYS, ID_TO_TITLE

DIMS = {"school": "Trường", "faculty": "Khoa/Viện", "course": "Học phần",
        "lecturer": "Giảng viên", "term": "Học kỳ", "year": "Khóa / Năm học"}
EMPTY_LABEL = "Chưa phân loại"


def norm(s) -> str:
    """Chuẩn hóa để so khớp phạm vi: bỏ dấu, chữ thường, gọn khoảng trắng."""
    s = unicodedata.normalize("NFD", str(s or ""))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("đ", "d").replace("Đ", "D")
    return re.sub(r"\s+", " ", s).strip().lower()


def to_df(rows: list) -> pd.DataFrame:
    cols = ["timestamp", "name", "student_id", "sid", "title", "year", "scores", "avg", "note",
            "school", "faculty", "course", "lecturer", "term", "submission_id", "survey_version", "data_type"]
    df = pd.DataFrame(rows, columns=cols)
    for c in ["school", "faculty", "course", "lecturer", "term"]:
        df[c] = df[c].fillna("").astype(str).str.strip()
    return df


def dedupe(df: pd.DataFrame) -> pd.DataFrame:
    """Cùng submission_id + cùng nhóm: giữ lần gửi cuối (sinh viên sửa lại). Hàng cũ (không có id) giữ nguyên."""
    if df.empty:
        return df
    has = df["submission_id"] != ""
    kept = df[has].drop_duplicates(subset=["submission_id", "sid"], keep="last")
    return pd.concat([df[~has], kept]).sort_index()


def apply_scope(df: pd.DataFrame, account: dict) -> pd.DataFrame:
    """RBAC: cắt dữ liệu theo phạm vi tài khoản. admin = tất cả; sai/thiếu phạm vi = rỗng."""
    account = account or {}
    role = account.get("role")
    if role == "admin":
        return df
    field = {"school": "school", "faculty": "faculty", "lecturer": "lecturer"}.get(role)
    scope = norm(account.get({"school": "scope_school", "faculty": "scope_faculty",
                              "lecturer": "scope_lecturer"}.get(role, ""), ""))
    if not field or not scope:
        return df.iloc[0:0]
    return df[df[field].map(norm) == scope]


def filter_df(df, *, data_types=("real",), **eq) -> pd.DataFrame:
    out = df[df["data_type"].isin(data_types)] if data_types else df
    for col, val in eq.items():
        if val and val != "Tất cả":
            shown = out[col].replace("", EMPTY_LABEL)
            out = out[shown == val]
    return out


def group_means(df) -> dict:
    """{sid: (mean, n)}"""
    res = {}
    for sid in IDS:
        s = df[df["sid"] == sid]["avg"]
        res[sid] = (round(float(s.mean()), 2), int(s.size)) if len(s) else (None, 0)
    return res


def overall_mean(df):
    gm = [m for m, n in group_means(df).values() if m is not None]
    return round(sum(gm) / len(gm), 2) if gm else None


def n_submissions(df) -> int:
    """Số lượt khảo sát: mỗi submission_id là 1 lượt; hàng cũ (không id) mỗi hàng là 1 lượt nhóm."""
    has = df["submission_id"] != ""
    return int(df[has]["submission_id"].nunique()) + int((~has).sum())


def by_dimension(df, dim: str, min_n: int) -> pd.DataFrame:
    """Điểm TB từng nhóm A-D theo 1 chiều. Ô có n < min_n bị ẩn (None) để tránh nhận diện."""
    if df.empty:
        return pd.DataFrame()
    d = df.copy()
    d[dim] = d[dim].replace("", EMPTY_LABEL)
    out = []
    for key, g in d.groupby(dim):
        n = n_submissions(g)
        row = {DIMS[dim]: key, "Số lượt": n, "Đủ mẫu": n >= min_n}
        for sid in IDS:
            s = g[g["sid"] == sid]["avg"]
            row[f"Nhóm {sid}"] = round(float(s.mean()), 2) if (len(s) and n >= min_n) else None
        out.append(row)
    return pd.DataFrame(out).sort_values("Số lượt", ascending=False).reset_index(drop=True)


def trend(df, by: str = "term") -> pd.DataFrame:
    """Điểm TB theo học kỳ (nếu có) hoặc theo tuần."""
    if df.empty:
        return pd.DataFrame()
    d = df.copy()
    if by == "term" and (d["term"] != "").any():
        d["k"] = d["term"].replace("", EMPTY_LABEL)
    else:
        d["k"] = pd.to_datetime(d["timestamp"], errors="coerce").dt.strftime("%Y-%m-%d").fillna("?")
        d["k"] = pd.to_datetime(d["k"], errors="coerce").dt.to_period("W").astype(str)
    return d.pivot_table(index="k", columns="sid", values="avg", aggfunc="mean").round(2).sort_index()


def item_means(df) -> pd.DataFrame:
    """Điểm TB từng câu (Q1..Q3 mỗi nhóm), chỉ từ hàng có đủ 3 điểm."""
    rows = []
    for s in SURVEYS:
        sc = [x for x in df[df["sid"] == s["id"]]["scores"] if isinstance(x, list) and len(x) == 3]
        for i, q in enumerate(s["qs"]):
            rows.append({"Nhóm": s["id"], "Câu": f"{s['id']}{i+1}", "Nội dung": q,
                         "Điểm TB": round(sum(x[i] for x in sc) / len(sc), 2) if sc else None, "n": len(sc)})
    return pd.DataFrame(rows)


def strengths_weaknesses(gm: dict):
    ok = {k: v[0] for k, v in gm.items() if v[0] is not None}
    if not ok:
        return None, None
    return max(ok, key=ok.get), min(ok, key=ok.get)
