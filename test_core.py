import json
import os
import sys

import pandas as pd
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from src import analytics as an, auth, export, sheets            # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), "..")
LEGACY = json.load(open(os.path.join(ROOT, "sample_data", "legacy_rows_sample.json"), encoding="utf-8"))["rows"]


# ---------- Tương thích dữ liệu cũ ----------
def test_legacy_9_column_row_parses_with_defaults():
    r = sheets.parse_row(LEGACY[1])
    assert r["sid"] == "A" and r["avg"] == 4.33 and r["scores"] == [4, 5, 4]
    assert r["data_type"] == "real" and r["survey_version"] == "v1" and r["school"] == ""


def test_legacy_title_instead_of_id_and_decimal_comma_and_utc_timestamp():
    r = sheets.parse_row(LEGACY[2])
    assert r["sid"] == "B" and r["avg"] == 3.33
    assert r["timestamp"] == "2026-10-01 08:00:00"          # 01:00Z -> UTC+7


@pytest.mark.parametrize("idx", [0, 4, 5, 6, 7])             # tiêu đề, avg=6, mã sai, avg chữ, hàng ngắn
def test_bad_rows_are_skipped(idx):
    assert sheets.parse_row(LEGACY[idx]) is None


def test_fetch_rows_counts_valid_and_skipped(monkeypatch):
    monkeypatch.setattr(sheets, "_http", lambda *a, **k: json.dumps({"rows": LEGACY}))
    rows, skipped, err = sheets.fetch_rows("https://x/exec", "k")
    assert (len(rows), skipped, err) == (3, 5, "")


def test_fetch_rows_unauthorized_and_network_error(monkeypatch):
    monkeypatch.setattr(sheets, "_http", lambda *a, **k: json.dumps({"error": "unauthorized"}))
    assert "từ chối" in sheets.fetch_rows("https://x/exec", "k")[2]
    def boom(*a, **k): raise OSError("timeout")
    monkeypatch.setattr(sheets, "_http", boom)
    assert "Lỗi kết nối" in sheets.fetch_rows("https://x/exec", "k")[2]


def test_fetch_rows_missing_config():
    assert "SHEET_URL" in sheets.fetch_rows("", "k")[2]
    assert "ADMIN_SHARED_PASSWORD" in sheets.fetch_rows("https://x/exec", "")[2]


# ---------- Gửi dữ liệu ----------
def _payload(**kw):
    s = {"id": "A", "title": "Nội dung & Phương pháp"}
    return sheets.build_payload(user={"name": "Ẩn danh", "year": "Năm 1"}, survey=s, scores=kw.get("scores", [4, 5, 3]),
                                note=kw.get("note", ""), context={"school": "HUST"}, submission_id="s1",
                                data_type="real", version="v1")


def test_payload_keeps_legacy_fields_and_adds_new():
    p = _payload()
    for f in ["timestamp", "name", "student_id", "survey_id", "survey_title", "year", "scores", "avg", "note"]:
        assert f in p
    assert p["avg"] == 4.0 and p["school"] == "HUST" and p["data_type"] == "real"


@pytest.mark.parametrize("scores", [[4, 5], [0, 3, 3], [3, 3, 6], [3.5, 3, 3]])
def test_invalid_scores_rejected(scores):
    p = _payload(); p["scores"] = scores
    assert sheets.validate_payload(p)[0] is False


def test_post_success_and_failure(monkeypatch):
    monkeypatch.setattr(sheets, "_http", lambda *a, **k: json.dumps({"ok": True}))
    assert sheets.post_submission("https://x/exec", _payload())[0] is True
    monkeypatch.setattr(sheets, "_http", lambda *a, **k: json.dumps({"error": "bad_scores"}))
    assert sheets.post_submission("https://x/exec", _payload())[0] is False
    def boom(*a, **k): raise OSError("down")
    monkeypatch.setattr(sheets, "_http", boom)
    assert sheets.post_submission("https://x/exec", _payload())[0] is False


def test_note_truncated():
    assert len(_payload(note="x" * 2000)["note"]) == sheets.MAX_TEXT


# ---------- Thống kê, phân quyền, riêng tư ----------
def _df():
    d = pd.read_csv(os.path.join(ROOT, "sample_data", "demo_responses.csv"), header=None, skiprows=1, dtype=str, keep_default_na=False)
    return an.to_df([sheets.parse_row(list(r)) for r in d.values.tolist()])


def test_demo_csv_fully_parses():
    assert len(_df()) == 328 and an.n_submissions(_df()) == 82


def test_dedupe_keeps_last_per_submission_and_group():
    a = sheets.parse_row(["t", "n", "", "A", "", "Năm 1", "[3,3,3]", "3", "", "", "", "", "", "", "S1"])
    b = sheets.parse_row(["t", "n", "", "A", "", "Năm 1", "[5,5,5]", "5", "", "", "", "", "", "", "S1"])
    legacy = [sheets.parse_row(LEGACY[1])] * 2                 # hàng cũ không có id: giữ nguyên
    out = an.dedupe(an.to_df([a, b] + legacy))
    assert len(out) == 3 and 5.0 in out["avg"].values and 3.0 not in out["avg"].values


def test_scope_enforced_per_role():
    d = _df()
    assert len(an.apply_scope(d, {"role": "admin"})) == len(d)
    fac = an.apply_scope(d, {"role": "faculty", "scope_faculty": "demo-khoa-b"})
    assert set(fac["faculty"]) == {"DEMO-KHOA-B"}
    gv = an.apply_scope(d, {"role": "lecturer", "scope_lecturer": "gv demo 2"})
    assert set(gv["lecturer"]) == {"GV Demo 2"}
    sch = an.apply_scope(d, {"role": "school", "scope_school": "DEMO"})
    assert len(sch) == len(d)


def test_scope_without_value_or_unknown_role_sees_nothing():
    d = _df()
    assert an.apply_scope(d, {"role": "lecturer"}).empty
    assert an.apply_scope(d, {"role": "faculty", "scope_faculty": ""}).empty
    assert an.apply_scope(d, {"role": "hacker", "scope_faculty": "DEMO-KHOA-A"}).empty
    assert an.apply_scope(d, None).empty


def test_scope_matches_ignoring_accents_case():
    d = _df(); d.loc[d["lecturer"] == "GV Demo 1", "lecturer"] = "Nguyễn Văn A"
    assert not an.apply_scope(d, {"role": "lecturer", "scope_lecturer": "nguyen van a"}).empty


def test_small_samples_are_suppressed():
    t = an.by_dimension(_df(), "lecturer", min_n=5)
    small = t[t["Giảng viên"] == "GV Demo 4"].iloc[0]
    assert small["Số lượt"] == 3 and pd.isna(small["Nhóm A"])
    big = t[t["Giảng viên"] == "GV Demo 1"].iloc[0]
    assert big["Số lượt"] == 46 and not pd.isna(big["Nhóm A"])


def test_filters_and_data_types():
    d = _df()
    assert an.filter_df(d, data_types=("real",)).empty                 # demo không lẫn vào "real"
    assert len(an.filter_df(d, data_types=("demo",), lecturer="GV Demo 3")) == 15 * 4
    assert an.filter_df(d, data_types=("demo",), term="Tất cả").shape[0] == len(d)


def test_group_means_and_legacy_empty_labels():
    rows = [sheets.parse_row(r) for r in LEGACY if sheets.parse_row(r)]
    d = an.to_df(rows)
    gm = an.group_means(d)
    assert gm["A"] == (4.33, 1) and gm["D"] == (None, 0)
    assert an.by_dimension(d, "faculty", 1)["Khoa/Viện"].tolist() == [an.EMPTY_LABEL]


def test_item_means_and_trend_run():
    d = _df()
    assert len(an.item_means(d)) == 12
    assert len(an.trend(d)) == 2                                       # 2 học kỳ


# ---------- Đăng nhập ----------
ACC = {"khoa_b": {"role": "faculty", "scope_faculty": "DEMO-KHOA-B", "password_hash": auth.make_hash("mat-khau-dai-123")},
       "evil": {"role": "admin", "password_hash": auth.make_hash("mat-khau-dai-123")}}


def test_login_flows():
    g = auth.LoginGuard()
    acc, _ = auth.authenticate("khoa_b", "mat-khau-dai-123", ACC, "ADMINKEY", g)
    assert acc["role"] == "faculty" and "password_hash" not in acc
    assert auth.authenticate("admin", "ADMINKEY", ACC, "ADMINKEY", g)[0]["role"] == "admin"
    assert auth.authenticate("khoa_b", "sai", ACC, "ADMINKEY", g)[0] is None
    assert auth.authenticate("admin", "sai", ACC, "ADMINKEY", g)[0] is None
    assert auth.authenticate("admin", "x", ACC, "", g)[0] is None      # chưa cấu hình khóa -> không ai vào được


def test_account_cannot_declare_itself_admin():
    assert auth.authenticate("evil", "mat-khau-dai-123", ACC, "K", auth.LoginGuard())[0] is None


def test_lockout_after_five_failures_then_expires():
    now = [1000.0]
    g = auth.LoginGuard(clock=lambda: now[0])
    for _ in range(5):
        auth.authenticate("khoa_b", "sai", ACC, "K", g)
    acc, msg = auth.authenticate("khoa_b", "mat-khau-dai-123", ACC, "K", g)   # đúng mật khẩu vẫn bị khóa
    assert acc is None and "Thử lại sau" in msg
    now[0] += auth.LOCK_SECONDS + 1
    assert auth.authenticate("khoa_b", "mat-khau-dai-123", ACC, "K", g)[0] is not None


# ---------- Xuất báo cáo ----------
def test_export_blocks_formula_injection_and_hides_identity_and_notes():
    d = _df().copy()
    d.loc[d.index[0], "note"] = "=HYPERLINK(\"http://evil\")"
    out = export.prepare(d, include_notes=True)
    assert out["Góp ý"].iloc[0].startswith("'=")
    assert "Người gửi" not in out.columns and "Góp ý" not in export.prepare(d, include_notes=False).columns
    assert export.to_csv(out).startswith(b"\xef\xbb\xbf")
    assert len(export.to_xlsx({"a": out})) > 1000
