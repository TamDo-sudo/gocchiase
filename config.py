"""Đọc cấu hình từ Streamlit Secrets / biến môi trường. Không chứa bí mật."""
import os
import streamlit as st
from datetime import timezone, timedelta

APP_NAME = "Hệ thống khảo sát và quản trị chất lượng giảng dạy đại học"
VN_TZ = timezone(timedelta(hours=7))


def secret(name: str, default: str = "") -> str:
    try:
        if name in st.secrets and st.secrets[name] not in (None, ""):
            return str(st.secrets[name]).strip()
    except Exception:
        pass
    return os.environ.get(name, default)


def sheet_url() -> str:
    return secret("SHEET_URL")


def app_url() -> str:
    return secret("APP_URL", "https://khao-sat-chat-luong-giang-day-tamdo.streamlit.app/")


def admin_key() -> str:
    """Khóa gửi tới Apps Script (cũng là mật khẩu superadmin). Phải đặt trong secrets."""
    return secret("ADMIN_SHARED_PASSWORD")


def min_n() -> int:
    try:
        return max(1, int(secret("MIN_N", "5")))
    except ValueError:
        return 5


def data_type() -> str:
    """real | test. Dùng 'test' khi chạy thử để dữ liệu không lẫn vào số liệu thật."""
    v = secret("DATA_TYPE", "real").lower()
    return v if v in {"real", "test"} else "real"


def accounts() -> dict:
    try:
        return {k: dict(v) for k, v in st.secrets.get("accounts", {}).items()}
    except Exception:
        return {}
