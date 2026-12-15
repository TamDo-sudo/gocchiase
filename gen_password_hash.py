"""Chạy trên máy bạn:  python tools/gen_password_hash.py
In ra password_hash để dán vào Streamlit Secrets. Không lưu gì ra file."""
import getpass
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from src.auth import make_hash   # noqa: E402

pw = getpass.getpass("Nhập mật khẩu (>= 10 ký tự): ")
if len(pw) < 10:
    raise SystemExit("Mật khẩu quá ngắn.")
print('password_hash = "%s"' % make_hash(pw))
