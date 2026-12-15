"""Phân hệ sinh viên: chọn ngữ cảnh -> đánh giá 4 nhóm (Likert 5, bắt buộc đủ) -> kết quả & gợi ý."""
import json
import os
import uuid
import streamlit as st

from . import config, sheets
from .criteria import SURVEYS, LIKERT, SURVEY_VERSION
from .ui import radar_svg, render_qr

CATALOG_PATH = os.path.join(os.path.dirname(__file__), "..", "catalog.json")


@st.cache_data
def load_catalog():
    try:
        with open(CATALOG_PATH, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"schools": [], "terms": []}


def build_report(done: dict) -> str:
    lines = ["# BÁO CÁO & GỢI Ý CẢI THIỆN HỌC TẬP", ""]
    lines += [f"- **{s['title']}**: {done[s['id']]}/5" for s in SURVEYS if s["id"] in done]
    for sid in sorted(done, key=lambda k: done[k])[:2]:
        s = next(x for x in SURVEYS if x["id"] == sid)
        lines += ["", f"## Trọng tâm gợi ý: {s['title']}"]
        lines += [f"- Bước {i}: {t}" for i, t in enumerate(s["tips"], 1)]
    return "\n".join(lines) + "\n"


def _start_form():
    cat = load_catalog()
    schools = cat.get("schools", [])
    with st.container(border=True):
        st.markdown("### 👋 Bắt đầu khảo sát")
        st.caption("Khảo sát ẩn danh. Chọn đúng học phần để kết quả được tổng hợp chính xác.")
        with st.form("ctx_form"):
            c1, c2 = st.columns(2)
            school_opts = [s["name"] for s in schools] + ["Khác"]
            school_name = c1.selectbox("Trường", school_opts)
            sch = next((s for s in schools if s["name"] == school_name), None)
            fac_opts = ([f["name"] for f in sch["faculties"]] if sch else []) + ["Khác"]
            fac_name = c2.selectbox("Khoa / Viện", fac_opts)
            c3, c4 = st.columns(2)
            course = c3.text_input("Học phần (không bắt buộc)", placeholder="VD: Lý luận dạy học")
            lecturer = c4.text_input("Giảng viên được đánh giá (không bắt buộc)")
            c5, c6, c7 = st.columns(3)
            term = c5.selectbox("Học kỳ", cat.get("terms", []) + ["Khác"])
            year = c6.selectbox("Khóa / Năm học", ["Năm 1", "Năm 2", "Năm 3", "Năm 4", "Năm 5+", "Khác"])
            nick = c7.text_input("Biệt danh (không bắt buộc)")
            if st.form_submit_button("Vào làm khảo sát", use_container_width=True):
                fac = next((f for f in (sch["faculties"] if sch else []) if f["name"] == fac_name), None)
                st.session_state.ctx = {
                    "school": sch["code"] if sch else "", "faculty": fac["code"] if fac else "",
                    "course": course.strip()[:100], "lecturer": lecturer.strip()[:100], "term": "" if term == "Khác" else term}
                st.session_state.user = {"name": nick.strip() or "Ẩn danh", "student_id": "", "year": year}
                st.session_state.sub_id = uuid.uuid4().hex[:16]
                st.rerun()
    render_qr(config.app_url(), "home")


def _group_form(s):
    st.markdown(f"### {s['icon']} Nhóm {s['id']}: {s['title']}")
    st.caption("  ·  ".join(f"{k} = {v}" for k, v in LIKERT.items()))
    with st.form(f"f_{s['id']}"):
        prev = st.session_state.ans.get(s["id"])
        picks = []
        for i, q in enumerate(s["qs"]):
            picks.append(st.radio(f"Câu {i+1}: {q}", list(LIKERT), index=(prev[i] - 1) if prev else None,
                                  horizontal=True, format_func=lambda k: f"{k}", key=f"q_{s['id']}_{i}"))
        note = st.text_input("Góp ý thêm (không bắt buộc, đừng ghi thông tin nhận diện cá nhân):", key=f"n_{s['id']}", max_chars=300)
        ok = st.form_submit_button("✅ Lưu kết quả nhóm này")
    if ok:
        if any(p is None for p in picks):
            st.error("Vui lòng chọn điểm cho cả 3 câu trước khi lưu.")
            return
        payload = sheets.build_payload(user=st.session_state.user, survey=s, scores=[int(p) for p in picks],
                                       note=note, context=st.session_state.ctx, submission_id=st.session_state.sub_id,
                                       data_type=config.data_type(), version=SURVEY_VERSION)
        sent, msg = sheets.post_submission(config.sheet_url(), payload)
        st.session_state.ans[s["id"]] = payload["scores"]
        st.session_state.done[s["id"]] = payload["avg"]
        if sent:
            st.session_state.flash = f"Đã gửi nhóm {s['id']} ({payload['avg']}/5). Cảm ơn bạn!"
        else:
            st.session_state.flash = f"⚠️ Chưa gửi được nhóm {s['id']} lên hệ thống ({msg}). Kết quả vẫn xem được trên màn hình; hãy bấm lưu lại sau."
        st.session_state.cur = None
        st.rerun()
    if st.button("⬅️ Quay lại danh sách"):
        st.session_state.cur = None
        st.rerun()


def render():
    done = st.session_state.done
    n_done, total = len(done), len(SURVEYS)
    st.markdown(f"""
    <div class="hero"><div style="flex:1;min-width:250px">
      <h1>Khảo sát chất lượng<br>giảng dạy</h1>
      <p>Đánh giá theo 4 nhóm tiêu chí và nhận gợi ý cải thiện học tập phù hợp.</p>
      <span class="badge">⏱ 2 – 3 phút</span><span class="badge">⭐ Thang Likert 1 – 5</span><span class="badge">🔒 Ẩn danh</span>
    </div><div class="pill"><span class="muted">TIẾN ĐỘ</span><b>{n_done}/{total} nhóm</b></div></div>
    """, unsafe_allow_html=True)
    if config.data_type() == "test":
        st.markdown('<div class="banner-demo">Chế độ THỬ NGHIỆM: dữ liệu gửi đi được gắn nhãn "test".</div>', unsafe_allow_html=True)

    if st.session_state.user is None:
        _start_form()
        return

    if st.session_state.get("flash"):
        (st.warning if st.session_state.flash.startswith("⚠️") else st.success)(st.session_state.pop("flash"))
    pct = int(n_done / total * 100)
    st.markdown(f'<div class="prog"><div style="width:{pct}%"></div></div><div class="muted">Hoàn thành {n_done}/{total} nhóm ({pct}%)</div>', unsafe_allow_html=True)

    if st.session_state.cur:
        with st.container(border=True):
            _group_form(next(x for x in SURVEYS if x["id"] == st.session_state.cur))
        return

    cols = st.columns(2)
    for i, s in enumerate(SURVEYS):
        with cols[i % 2]:
            sc = f" · Đã chấm: <b>{done[s['id']]}/5</b>" if s["id"] in done else ""
            st.markdown(f'<div class="card"><div style="font-size:1.4rem">{s["icon"]}</div><h3>{s["title"]}</h3>'
                        f'<div class="muted">{s["desc"]}{sc}</div></div>', unsafe_allow_html=True)
            if st.button("✅ Xem / Sửa lại" if s["id"] in done else "Bắt đầu", key=f"s_{s['id']}"):
                st.session_state.cur = s["id"]
                st.rerun()

    if done:
        with st.container(border=True):
            st.markdown("### 📈 Kết quả & gợi ý học tập của bạn")
            c1, c2 = st.columns([1, 1.3])
            c1.markdown(radar_svg(done), unsafe_allow_html=True)
            low = min(done, key=done.get)
            ls = next(x for x in SURVEYS if x["id"] == low)
            tips = "".join(f"<li>{t}</li>" for t in ls["tips"])
            c2.markdown(f'<div class="tips"><b>💡 Gợi ý ưu tiên: "{ls["title"]}" ({done[low]}/5)</b><ul>{tips}</ul></div>', unsafe_allow_html=True)
            c2.download_button("📄 Tải báo cáo gợi ý (.md)", build_report(done), "bao_cao_goi_y_hoc_tap.md", "text/markdown")
    else:
        st.info("Hoàn thành ít nhất 1 nhóm để xem biểu đồ và gợi ý.")
    render_qr(config.app_url(), "list")
