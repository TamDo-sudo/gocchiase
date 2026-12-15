"""Thành phần giao diện dùng chung: CSS, thẻ KPI, thanh điểm, radar, QR."""
import html
import io
import math
import streamlit as st

from .criteria import SURVEYS, level

NAVY, SKY, INK = "#0B2A5B", "#E8F0FA", "#12263F"

CSS = f"""
<style>
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600;800&display=swap');
html, body, [class*="css"], .stApp {{ font-family:'Be Vietnam Pro',system-ui,sans-serif !important; color:{INK}; }}
.block-container {{ max-width:1100px !important; padding-top:1.4rem !important; padding-bottom:3rem !important; }}
section[data-testid="stSidebar"] {{ background:{NAVY} !important; }}
section[data-testid="stSidebar"] * {{ color:#fff !important; }}
section[data-testid="stSidebar"] .stButton > button {{ background:rgba(255,255,255,.10) !important; border:1px solid rgba(255,255,255,.25) !important; color:#fff !important; border-radius:10px !important; }}
.hero {{ display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:16px; padding:24px 28px; border-radius:16px; background:linear-gradient(120deg,{NAVY},#1d4a8f); color:#fff; margin-bottom:16px; }}
.hero h1 {{ margin:0 0 8px; font-size:1.7rem; font-weight:800; color:#fff; line-height:1.25; }}
.hero p {{ margin:0 0 10px; color:#dbe7f7; line-height:1.5; }}
.badge {{ display:inline-block; margin:0 8px 6px 0; padding:5px 12px; border-radius:999px; background:rgba(255,255,255,.16); font-size:.82rem; font-weight:600; color:#fff; }}
.pill {{ background:#fff; color:{NAVY}; border-radius:14px; padding:12px 18px; text-align:center; min-width:140px; }}
.pill b {{ font-size:1.5rem; display:block; }}
.card {{ background:#fff; border:1px solid #d7e2f1; border-radius:14px; padding:16px 18px; margin-bottom:12px; box-shadow:0 1px 6px rgba(11,42,91,.06); }}
.card h3 {{ margin:2px 0 4px; font-size:1.05rem; font-weight:800; color:{NAVY}; }}
.muted {{ color:#5b6b82; font-size:.86rem; }}
.kpi {{ background:#fff; border:1px solid #d7e2f1; border-left:5px solid {NAVY}; border-radius:12px; padding:12px 16px; }}
.kpi .v {{ font-size:1.6rem; font-weight:800; color:{NAVY}; line-height:1.2; }}
.kpi .l {{ font-size:.8rem; color:#5b6b82; font-weight:600; text-transform:uppercase; letter-spacing:.03em; }}
.bar-row {{ display:grid; grid-template-columns:minmax(170px,240px) 1fr minmax(150px,190px); gap:12px; align-items:center; margin:10px 0; }}
@media (max-width:640px) {{ .bar-row {{ grid-template-columns:1fr; gap:4px; }} .hero h1 {{ font-size:1.35rem; }} }}
.bar-track {{ height:12px; background:{SKY}; border-radius:9px; overflow:hidden; }}
.bar-fill {{ height:100%; border-radius:9px; }}
.prog {{ height:8px; border-radius:9px; background:{SKY}; overflow:hidden; margin:10px 0 4px; }}
.prog > div {{ height:100%; background:{NAVY}; border-radius:9px; }}
.tips {{ background:{SKY}; border-left:4px solid {NAVY}; border-radius:10px; padding:10px 16px; margin-top:10px; }}
.banner-demo {{ background:#FFF4D6; border:1px solid #E5C25A; border-radius:10px; padding:8px 14px; font-weight:600; margin-bottom:10px; }}
div.stButton > button, div.stDownloadButton > button, div.stFormSubmitButton > button {{ border-radius:10px !important; background:{NAVY} !important; color:#fff !important; border:none !important; font-weight:600 !important; }}
div.stButton > button:hover, div.stFormSubmitButton > button:hover {{ opacity:.9; }}
</style>
"""


def inject_css():
    st.markdown(CSS, unsafe_allow_html=True)


def kpi(label: str, value: str) -> str:
    return f'<div class="kpi"><div class="l">{html.escape(label)}</div><div class="v">{html.escape(value)}</div></div>'


def score_bars(gm: dict):
    """gm = {sid: (mean|None, n)}"""
    out = []
    for s in SURVEYS:
        m, n = gm.get(s["id"], (None, 0))
        lbl, col = level(m) if m is not None else ("Chưa có dữ liệu", "#94a3b8")
        out.append(
            f'<div class="bar-row"><span><b>Nhóm {s["id"]}: {s["title"]}</b> ({n})</span>'
            f'<div class="bar-track"><div class="bar-fill" style="width:{(m or 0)*20:.1f}%;background:{col};"></div></div>'
            f'<b>{(m or 0):.2f}/5 · {lbl}</b></div>')
    st.markdown("".join(out), unsafe_allow_html=True)


def radar_svg(done: dict) -> str:
    n, r, c = len(SURVEYS), 85, 110
    pt = lambda i, v: (c + r * v / 5 * math.sin(2 * math.pi * i / n), c - r * v / 5 * math.cos(2 * math.pi * i / n))
    rings = "".join('<polygon points="%s" fill="none" stroke="#c9d7ec"/>' %
                    " ".join("%.1f,%.1f" % pt(i, k) for i in range(n)) for k in range(1, 6))
    poly = " ".join("%.1f,%.1f" % pt(i, done.get(s["id"], 0)) for i, s in enumerate(SURVEYS))
    labels = "".join('<text x="%.1f" y="%.1f" font-size="9" text-anchor="middle" fill="%s">%s</text>' %
                     (*pt(i, 5.95), INK, html.escape(s["title"])) for i, s in enumerate(SURVEYS))
    return (f'<svg viewBox="-35 0 290 225" width="100%">{rings}'
            f'<polygon points="{poly}" fill="rgba(11,42,91,.25)" stroke="{NAVY}" stroke-width="2"/>{labels}</svg>')


def qr_png(url: str):
    """PNG bytes tạo cục bộ (không gọi dịch vụ ngoài); None nếu thiếu thư viện qrcode."""
    try:
        import qrcode
        img = qrcode.make(url)
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return buf.getvalue()
    except Exception:
        return None


def render_qr(url: str, key: str):
    with st.container(border=True):
        st.markdown("#### 📱 Mã QR truy cập khảo sát")
        png = qr_png(url)
        c1, c2 = st.columns([1, 2])
        if png:
            c1.image(png, width=170)
            c2.code(url, language=None)
            c2.download_button("⬇️ Tải mã QR (.png)", png, "qr_khao_sat.png", "image/png", key=f"qr_{key}")
        else:
            c2.code(url, language=None)
            c2.caption("Chưa cài thư viện qrcode nên không tạo được ảnh QR.")
