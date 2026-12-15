"""Đăng nhập theo vai trò. Tài khoản khai báo trong Streamlit Secrets, mật khẩu dạng băm PBKDF2.
Vai trò: admin (toàn hệ thống) | school (cấp trường) | faculty (khoa/bộ môn) | lecturer (giảng viên)."""
import hashlib
import hmac
import time

MAX_FAILS = 5
LOCK_SECONDS = 300
ROLE_LABELS = {"admin": "Quản trị hệ thống", "school": "Quản lý cấp trường",
               "faculty": "Quản lý khoa/bộ môn", "lecturer": "Giảng viên"}


def make_hash(password: str, iters: int = 200_000, salt: bytes | None = None) -> str:
    import os
    salt = salt or os.urandom(16)
    h = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iters).hex()
    return f"pbkdf2_sha256${iters}${salt.hex()}${h}"


def verify_hash(password: str, stored: str) -> bool:
    try:
        algo, iters, salt, h = stored.split("$")
        if algo != "pbkdf2_sha256":
            return False
        calc = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(iters)).hex()
        return hmac.compare_digest(calc, h)
    except Exception:
        return False


class LoginGuard:
    """Khóa tạm sau MAX_FAILS lần sai. Trạng thái giữ trong bộ nhớ tiến trình (dùng chung các phiên)."""

    def __init__(self, clock=time.time):
        self.fails: dict = {}
        self.clock = clock

    def locked_for(self, user: str) -> int:
        n, until = self.fails.get(user, (0, 0))
        return max(0, int(until - self.clock())) if until else 0

    def record(self, user: str, ok: bool):
        if ok:
            self.fails.pop(user, None)
            return
        n, _ = self.fails.get(user, (0, 0))
        n += 1
        self.fails[user] = (n, self.clock() + LOCK_SECONDS if n >= MAX_FAILS else 0)
        if n >= MAX_FAILS:
            self.fails[user] = (0, self.clock() + LOCK_SECONDS)


def authenticate(username: str, password: str, accounts: dict, admin_key: str, guard: LoginGuard):
    """-> (account|None, thông báo lỗi). account = {'username','role','scope_*'}."""
    u = (username or "").strip().lower()
    if not u or not password:
        return None, "Nhập tên đăng nhập và mật khẩu."
    wait = guard.locked_for(u)
    if wait:
        return None, f"Đăng nhập sai quá nhiều lần. Thử lại sau {wait} giây."
    acc = None
    if u == "admin":
        if admin_key and hmac.compare_digest(password.encode(), admin_key.encode()):
            acc = {"username": "admin", "role": "admin"}
    else:
        cfg = accounts.get(u) or accounts.get(username)
        if cfg and cfg.get("role") in ROLE_LABELS and cfg.get("role") != "admin" \
                and verify_hash(password, str(cfg.get("password_hash", ""))):
            acc = {"username": u, **{k: v for k, v in cfg.items() if k != "password_hash"}}
    guard.record(u, acc is not None)
    return (acc, "") if acc else (None, "Tên đăng nhập hoặc mật khẩu chưa đúng.")
