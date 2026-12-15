"""Khu vực quản lý: đăng nhập theo vai trò -> dashboard có phân quyền, bộ lọc, xuất báo cáo."""
import os
import pandas as pd
import streamlit as st

from . import analytics as an, auth, config, export, sheets
from .criteria import SURVEYS, ID_TO_TITLE, level, SURVEY_VERSION
from .ui import kpi, score_bars

DEMO_CSV = os.path.join(os.path.dirname(__file__), "..", "sample_data", "demo_responses.csv")


@st.cache_resource
def _guard():
    return auth.LoginGuard()


@st.cache_data(ttl=60, show_spinner="Đang tải dữ liệu…")
def _load_live(url, key):
    return sheets.fetch_rows(url, key)


@st.cache_data
def _load_demo():
    df = pd.read_csv(DEMO_CSV, header=None, skiprows=1, dtype=str, keep_default_na=False)
    rows = [sheets.parse_row(list(r)) for r in df.values.tolist()]
    return [r for r in rows if r], 0, ""


def _login():
    st.markdown('<div class="card"><h3>🔐 Khu vực quản lý</h3><div class="muted">Đăng nhập bằng tài khoản được cấp theo vai trò.</div></div>', unsafe_allow_html=True)
    with st.form("login"):
        u = st.text_input("Tên đăng nhập")
        p = st.text_input("Mật khẩu", type="password")
        if st.form_submit_button("Đăng nhập"):
            acc, err = auth.authenticate(u, p, config.accounts(), config.admin_key(), _guard())
            if acc:
                st.session_state.account = acc
                st.rerun()
            st.error(err)


def render():
    acc = st.session_state.get("account")
    if not acc:
        _login()
        return
    role = acc["role"]
    top1, top2, top3 = st.columns([3, 1, 1])
    top1.markdown(f"### 📊 Dashboard · {auth.ROLE_LABELS[role]}")
    top1.caption(f"Tài khoản: {acc['username']}")
    if top2.button("🔄 Làm mới", use_container_width=True):
        _load_live.clear()
        st.rerun()
    if top3.button("Đăng xuất", use_container_width=True):
        st.session_state.account = None
        st.rerun()

    source = "live"
    if role == "admin":
        source = "live" if st.radio("Nguồn dữ liệu", ["Google Sheets (thật)", "Dữ liệu DEMO (file CSV)"], horizontal=True).startswith("Google") else "demo"
    if source == "demo":
        st.markdown('<div class="banner-demo">⚠️ DỮ LIỆU DEMO – số liệu giả lập để trình diễn, KHÔNG phải kết quả khảo sát thực tế.</div>', unsafe_allow_html=True)
        rows, skipped, err = _load_demo()
    else:
        rows, skipped, err = _load_live(config.sheet_url(), config.admin_key())
    if err:
        st.error(err)
        return
    if skipped:
        st.caption(f"Đã bỏ qua {skipped} hàng không hợp lệ (tiêu đề, thiếu điểm hoặc điểm ngoài 1–5).")

    base = an.apply_scope(an.dedupe(an.to_df(rows)), acc)
    if base.empty:
        st.info("Chưa có phản hồi hợp lệ trong phạm vi của bạn.")
        return

    # ---- Bộ lọc
    types = sorted(base["data_type"].unique())
    with st.expander("🔎 Bộ lọc", expanded=True):
        f = st.columns(4)
        sel_types = f[0].multiselect("Loại dữ liệu", types, default=[t for t in types if t == "real"] or types)
        opts = lambda col: ["Tất cả"] + sorted(base[col].replace("", an.EMPTY_LABEL).unique())
        eq = {}
        for i, col in enumerate(["school", "faculty", "course", "lecturer", "term", "year"]):
            eq[col] = f[(i + 1) % 4].selectbox(an.DIMS[col], opts(col), key=f"flt_{col}")
    df = an.filter_df(base, data_types=sel_types, **eq)
    if df.empty:
        st.info("Không có dữ liệu khớp bộ lọc.")
        return

    mn = config.min_n()
    n_sub = an.n_submissions(df)
    if role in ("faculty", "lecturer") and n_sub < mn:
        st.warning(f"Mới có {n_sub} lượt đánh giá trong phạm vi này (cần ≥ {mn}). Kết quả được ẩn để bảo vệ danh tính người trả lời.")
        return

    gm = an.group_means(df)
    ov = an.overall_mean(df)
    best, worst = an.strengths_weaknesses(gm)
    k = st.columns(4)
    k[0].markdown(kpi("Lượt khảo sát", str(n_sub)), unsafe_allow_html=True)
    k[1].markdown(kpi("Điểm TB chung", f"{ov:.2f}/5" if ov else "—"), unsafe_allow_html=True)
    k[2].markdown(kpi("Mạnh nhất", f"Nhóm {best}" if best else "—"), unsafe_allow_html=True)
    k[3].markdown(kpi("Cần cải thiện", f"Nhóm {worst}" if worst else "—"), unsafe_allow_html=True)

    t1, t2, t3, t4 = st.tabs(["Tổng quan", "So sánh", "Xu hướng", "Chi tiết & Xuất"])
    with t1:
        score_bars(gm)
        st.markdown("##### Điểm trung bình từng câu")
        st.dataframe(an.item_means(df), hide_index=True, use_container_width=True)
    with t2:
        for dim in ["faculty", "course", "lecturer", "year"]:
            tab = an.by_dimension(df, dim, mn)
            if len(tab) > 0:
                st.markdown(f"##### Theo {an.DIMS[dim].lower()}")
                st.dataframe(tab.drop(columns="Đủ mẫu").fillna("— (ẩn, n < %d)" % mn), hide_index=True, use_container_width=True)
        st.caption(f"Ô bị ẩn khi số lượt < {mn}. Không xếp hạng cá nhân.")
    with t3:
        tr = an.trend(df)
        if len(tr) >= 2:
            st.line_chart(tr)
        else:
            st.info("Cần dữ liệu từ ít nhất 2 học kỳ/tuần để vẽ xu hướng.")
    with t4:
        show_notes = n_sub >= mn
        detail = export.prepare(df, include_notes=show_notes, include_identity=(role == "admin"))
        st.dataframe(detail.iloc[::-1], hide_index=True, use_container_width=True)
        summary = pd.DataFrame([{"Nhóm": s["id"], "Tiêu chí": s["title"], "Điểm TB": gm[s["id"]][0], "Số lượt": gm[s["id"]][1]} for s in SURVEYS])
        c1, c2 = st.columns(2)
        c1.download_button("⬇️ Tải CSV", export.to_csv(detail), "khao_sat_chi_tiet.csv", "text/csv")
        c2.download_button("⬇️ Tải Excel", export.to_xlsx({"Tổng hợp": summary, "Chi tiết": detail}), "khao_sat_bao_cao.xlsx",
                           "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")

    st.caption("Lưu ý diễn giải: điểm hài lòng của sinh viên là một nguồn bằng chứng, không phải phép đo trực tiếp, đầy đủ về chất lượng giảng dạy. "
               "Ngưỡng Tốt ≥ 4.0 / Khá ≥ 3.0 là ngưỡng tham khảo của nhóm. Chưa tính tỷ lệ tham gia vì hệ thống chưa có danh sách lớp. "
               f"Phiên bản phiếu hiện hành: {SURVEY_VERSION}.")
