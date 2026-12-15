"""Lớp dữ liệu: nói chuyện với Google Apps Script (giữ nguyên giao thức POST/GET cũ).

Cột sheet 'Dữ liệu' (0-8 là cột CŨ, không đổi tên/thứ tự; 9-16 là cột MỚI thêm ở cuối):
 0 timestamp | 1 name | 2 student_id | 3 survey_id | 4 survey_title | 5 year | 6 scores | 7 avg | 8 note
 9 school | 10 faculty | 11 course | 12 lecturer | 13 term | 14 submission_id | 15 survey_version | 16 data_type
Hàng cũ chỉ có 9 cột vẫn đọc được (các trường mới = rỗng).
"""
import json
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

from .config import VN_TZ
from .criteria import ID_TO_TITLE, TITLE_TO_ID, IDS

NEW_FIELDS = ["school", "faculty", "course", "lecturer", "term",
              "submission_id", "survey_version", "data_type"]
MAX_TEXT = 500


def normalize_sid(val):
    s = str(val).strip()
    if s.upper() in IDS:
        return s.upper()
    return TITLE_TO_ID.get(s.lower())


def parse_scores(raw) -> list:
    """'[4, 5, 3]' | '4,5,3' | '4;5;3' | [4,5,3] -> [4,5,3]; sai -> [].
    Lưu ý: điểm là số nguyên, nên dấu phẩy luôn là dấu NGĂN CÁCH (không phải dấu thập phân)."""
    if isinstance(raw, (list, tuple)):
        toks = list(raw)
    else:
        txt = str(raw).strip()
        try:
            j = json.loads(txt)
            toks = j if isinstance(j, list) else [j]
        except ValueError:
            toks = [t for t in re.split(r"[\s,;\[\]]+", txt) if t]
    out = []
    for t in toks:
        try:
            out.append(float(t))
        except (TypeError, ValueError):
            return []
    return [int(x) if float(x).is_integer() else x for x in out]


def _fmt_ts(raw: str) -> str:
    s = str(raw).strip()
    if "T" in s and s.endswith("Z"):
        try:
            dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
            return dt.astimezone(VN_TZ).strftime("%Y-%m-%d %H:%M:%S")
        except ValueError:
            return s
    return s


def parse_row(r):
    """Một hàng thô -> dict hợp lệ, hoặc None nếu hàng lỗi/tiêu đề. Chấp nhận hàng cũ 8-9 cột."""
    if not isinstance(r, (list, tuple)) or len(r) < 8:
        return None
    sid = normalize_sid(r[3]) or normalize_sid(r[4])
    try:
        avg = float(str(r[7]).strip().replace(",", "."))
    except ValueError:
        return None
    if not sid or not (1.0 <= avg <= 5.0):
        return None
    scores = parse_scores(r[6])
    if scores and not all(1 <= x <= 5 for x in scores):
        return None
    get = lambda i: str(r[i]).strip() if len(r) > i and r[i] is not None else ""
    row = {
        "timestamp": _fmt_ts(r[0]),
        "name": get(1) or "Ẩn danh",
        "student_id": get(2),
        "sid": sid,
        "title": ID_TO_TITLE.get(sid, get(4)),
        "year": get(5) or "Khác",
        "scores": scores,
        "avg": round(avg, 2),
        "note": get(8),
    }
    for i, f in enumerate(NEW_FIELDS):
        row[f] = get(9 + i)
    if not row["data_type"]:
        row["data_type"] = "real"          # hàng cũ chưa gắn nhãn: coi là dữ liệu thật
    if not row["survey_version"]:
        row["survey_version"] = "v1"
    return row


def _http(req, timeout=12, retries=2):
    last = None
    for i in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read().decode("utf-8", errors="ignore")
        except Exception as e:          # mạng/timeout/HTTP
            last = e
            time.sleep(0.6 * (i + 1))
    raise last


def fetch_rows(url: str, key: str):
    """-> (rows:list[dict], skipped:int, error:str). Không bao giờ ném lỗi ra ngoài."""
    if not url:
        return [], 0, "Chưa cấu hình SHEET_URL."
    if not key:
        return [], 0, "Chưa cấu hình ADMIN_SHARED_PASSWORD (khóa đọc Apps Script)."
    try:
        raw = _http(urllib.request.Request(f"{url}?key={urllib.parse.quote(key)}", method="GET"))
        res = json.loads(raw)
    except Exception as e:
        return [], 0, f"Lỗi kết nối Google Sheets: {e}"
    if isinstance(res, dict) and res.get("error"):
        return [], 0, f"Apps Script từ chối truy cập ({res.get('error')})."
    raw_rows = res.get("rows", []) if isinstance(res, dict) else (res if isinstance(res, list) else [])
    rows, skipped = [], 0
    for r in raw_rows:
        p = parse_row(r)
        if p:
            rows.append(p)
        else:
            skipped += 1
    return rows, skipped, ""


def validate_payload(p: dict):
    """-> (ok, lỗi). Kiểm tra phía app trước khi gửi."""
    if p.get("survey_id") not in IDS:
        return False, "Mã nhóm tiêu chí không hợp lệ."
    sc = p.get("scores")
    if not isinstance(sc, list) or len(sc) != 3 or not all(isinstance(x, int) and 1 <= x <= 5 for x in sc):
        return False, "Điểm phải gồm 3 giá trị nguyên từ 1 đến 5."
    return True, ""


def build_payload(*, user, survey, scores, note, context, submission_id, data_type, version):
    avg = round(sum(scores) / len(scores), 2)
    return {
        "timestamp": datetime.now(VN_TZ).strftime("%Y-%m-%d %H:%M:%S"),
        "name": user.get("name", "Ẩn danh"),
        "student_id": user.get("student_id", ""),
        "survey_id": survey["id"],
        "survey_title": survey["title"],
        "year": user.get("year", "Khác"),
        "scores": scores,
        "avg": avg,
        "note": (note or "").strip()[:MAX_TEXT],
        "school": context.get("school", ""),
        "faculty": context.get("faculty", ""),
        "course": context.get("course", ""),
        "lecturer": context.get("lecturer", ""),
        "term": context.get("term", ""),
        "submission_id": submission_id,
        "survey_version": version,
        "data_type": data_type,
    }


def post_submission(url: str, payload: dict):
    """-> (ok, thông báo). Giao thức cũ: POST text/plain chứa JSON."""
    if not url:
        return False, "Chưa cấu hình SHEET_URL."
    ok, err = validate_payload(payload)
    if not ok:
        return False, err
    try:
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"),
                                     headers={"Content-Type": "text/plain;charset=utf-8"}, method="POST")
        body = _http(req, retries=1)
        try:
            j = json.loads(body)
            if isinstance(j, dict) and j.get("error"):
                return False, f"Apps Script báo lỗi: {j['error']}"
        except ValueError:
            pass                          # script cũ trả text thường: coi là thành công
        return True, body
    except Exception as e:
        return False, str(e)
