"""Kiểm thử giao diện bằng streamlit.testing (không cần trình duyệt, không gọi mạng thật)."""
import json
import os
import sys

import pytest
from streamlit.testing.v1 import AppTest

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, ROOT)
from src import sheets   # noqa: E402

APP = os.path.join(ROOT, "app.py")


@pytest.fixture
def sent(monkeypatch):
    box = []
    def fake(req, timeout=12, retries=2):
        if req.get_method() == "POST":
            box.append(json.loads(req.data.decode("utf-8")))
            return json.dumps({"ok": True})
        return json.dumps({"rows": []})
    monkeypatch.setattr(sheets, "_http", fake)
    return box


def _app():
    at = AppTest.from_file(APP, default_timeout=30)
    at.secrets["SHEET_URL"] = "https://script.example/exec"
    at.secrets["ADMIN_SHARED_PASSWORD"] = "khoa-test-rat-dai"
    return at


def _click(at, label):
    b = next(b for b in at.button if label in b.label)
    b.click()
    return at.run()


def test_student_flow_requires_all_answers_then_submits(sent):
    at = _app().run()
    assert not at.exception
    at = _click(at, "Vào làm khảo sát")
    at = _click(at, "Bắt đầu")                       # mở nhóm A
    at = _click(at, "Lưu kết quả")                   # chưa chọn gì
    assert any("cả 3 câu" in e.value for e in at.error) and sent == []
    for i in range(3):
        at.radio(key=f"q_A_{i}").set_value(4 if i else 5)
    at = _click(at, "Lưu kết quả")
    assert not at.exception and len(sent) == 1
    p = sent[0]
    assert p["survey_id"] == "A" and p["scores"] == [5, 4, 4] and p["avg"] == 4.33
    assert p["data_type"] == "real" and p["submission_id"] and p["survey_version"] == "v1"
    assert at.session_state.done == {"A": 4.33}


def test_send_failure_keeps_result_and_warns(monkeypatch):
    def boom(*a, **k): raise OSError("mất mạng")
    monkeypatch.setattr(sheets, "_http", boom)
    at = _app().run()
    at = _click(at, "Vào làm khảo sát")
    at = _click(at, "Bắt đầu")
    for i in range(3):
        at.radio(key=f"q_A_{i}").set_value(3)
    at = _click(at, "Lưu kết quả")
    assert not at.exception
    assert at.session_state.done == {"A": 3.0}
    assert any("Chưa gửi được" in w.value for w in at.warning)


def test_manage_requires_login_and_rejects_bad_password(sent):
    at = _app().run()
    at = _click(at, "Khu vực quản lý")
    assert at.text_input[0].label == "Tên đăng nhập"
    at.text_input[0].set_value("admin"); at.text_input[1].set_value("sai")
    at = _click(at, "Đăng nhập")
    assert at.session_state.account is None and any("chưa đúng" in e.value for e in at.error)


def test_admin_sees_demo_dashboard_with_label(sent):
    at = _app().run()
    at = _click(at, "Khu vực quản lý")
    at.text_input[0].set_value("admin"); at.text_input[1].set_value("khoa-test-rat-dai")
    at = _click(at, "Đăng nhập")
    assert at.session_state.account["role"] == "admin" and not at.exception
    at.radio[0].set_value("Dữ liệu DEMO (file CSV)")
    at = at.run()
    assert not at.exception
    assert any("DEMO" in m.value for m in at.markdown)
    vals = " ".join(m.value for m in at.markdown)
    assert "Lượt khảo sát" in vals and "82" in vals
    assert len(at.tabs) == 4


def _live_rows():
    import csv
    with open(os.path.join(ROOT, "sample_data", "demo_responses.csv"), encoding="utf-8") as f:
        rows = list(csv.reader(f))[1:]
    for r in rows:
        r[16] = "real"                      # mô phỏng dữ liệu thật trên Sheet để thử phân quyền
    return rows


def _login_as(monkeypatch, user, pw, scope_key, scope_val):
    from src import auth, views_manage
    views_manage._load_live.clear()                 # tránh dùng lại dữ liệu cache của test khác
    monkeypatch.setattr(sheets, "_http", lambda *a, **k: json.dumps({"rows": _live_rows()}))
    at = _app()
    at.secrets["accounts"] = {user: {"role": scope_key[0], scope_key[1]: scope_val, "password_hash": auth.make_hash(pw)}}
    at = at.run()
    at = _click(at, "Khu vực quản lý")
    at.text_input[0].set_value(user); at.text_input[1].set_value(pw)
    return _click(at, "Đăng nhập")


def test_faculty_account_only_sees_own_faculty(monkeypatch):
    at = _login_as(monkeypatch, "khoa_b", "mat-khau-khoa-123", ("faculty", "scope_faculty"), "DEMO-KHOA-B")
    assert not at.exception and at.session_state.account["role"] == "faculty"
    txt = " ".join(m.value for m in at.markdown)
    assert ">18<" in txt.replace(" ", "")              # 15 + 3 lượt của khoa B
    opts = " ".join(str(o) for s in at.selectbox for o in s.options)
    assert "DEMO-KHOA-A" not in opts and "GV Demo 1" not in opts


def test_lecturer_with_too_few_responses_is_blocked(monkeypatch):
    at = _login_as(monkeypatch, "gv4", "mat-khau-gv4-123", ("lecturer", "scope_lecturer"), "GV Demo 4")
    assert not at.exception
    assert any("Kết quả được ẩn" in w.value for w in at.warning)
    assert not any("Lượt khảo sát" in m.value for m in at.markdown)
