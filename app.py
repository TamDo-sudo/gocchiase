"""Điểm vào của ứng dụng. Chạy: streamlit run app.py"""
import streamlit as st

from src import config
from src.ui import inject_css
from src import views_student, views_manage

st.set_page_config(page_title="Khảo sát chất lượng giảng dạy", page_icon="🎓", layout="wide")
inject_css()

for k, v in {"user": None, "ctx": {}, "ans": {}, "done": {}, "cur": None, "view": "survey",
             "account": None, "sub_id": ""}.items():
    st.session_state.setdefault(k, v)

with st.sidebar:
    st.markdown("## 🎓 Khảo sát chất lượng giảng dạy")
    st.caption(f"👤 {st.session_state.user['name']} · {st.session_state.user['year']}" if st.session_state.user else "Chưa bắt đầu")
    if st.button("📝 Làm khảo sát", use_container_width=True):
        st.session_state.view = "survey"
        st.rerun()
    if st.button("🔐 Khu vực quản lý", use_container_width=True):
        st.session_state.view = "manage"
        st.rerun()
    if st.session_state.user and st.button("🔄 Làm lại từ đầu", use_container_width=True):
        for k in ("user", "cur"):
            st.session_state[k] = None
        st.session_state.update(ans={}, done={}, ctx={}, sub_id="", view="survey")
        st.rerun()
    st.caption("Phiên bản v3 · tương thích dữ liệu v1")

(views_manage if st.session_state.view == "manage" else views_student).render()
