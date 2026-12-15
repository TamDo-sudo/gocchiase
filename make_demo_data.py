"""Sinh dữ liệu DEMO giả lập (seed cố định) -> sample_data/demo_responses.csv.
Mọi hàng có data_type='demo'. KHÔNG phải kết quả khảo sát thực tế."""
import csv
import json
import os
import random

random.seed(2040)
HEAD = ["timestamp", "name", "student_id", "survey_id", "survey_title", "year", "scores", "avg", "note",
        "school", "faculty", "course", "lecturer", "term", "submission_id", "survey_version", "data_type"]
TITLES = {"A": "Nội dung & Phương pháp", "B": "Tổ chức & Thời lượng", "C": "Tương tác & Hỗ trợ", "D": "Kiểm tra & Môi trường"}
# (khoa, học phần, giảng viên, học kỳ, số lượt, điểm nền) - GV Demo 4 cố ý chỉ 3 lượt để minh họa việc ẩn mẫu nhỏ
PLAN = [("DEMO-KHOA-A", "Học phần Demo 1", "GV Demo 1", "2025-2026 HK2", 24, 4.3),
        ("DEMO-KHOA-A", "Học phần Demo 1", "GV Demo 1", "2026-2027 HK1", 22, 4.5),
        ("DEMO-KHOA-A", "Học phần Demo 2", "GV Demo 2", "2026-2027 HK1", 18, 3.4),
        ("DEMO-KHOA-B", "Học phần Demo 3", "GV Demo 3", "2026-2027 HK1", 15, 3.9),
        ("DEMO-KHOA-B", "Học phần Demo 4", "GV Demo 4", "2026-2027 HK1", 3, 2.8)]
D_BIAS = {"A": 0.1, "B": 0.0, "C": 0.15, "D": -0.35}
rows, n = [], 0
for fac, course, gv, term, k, base in PLAN:
    for _ in range(k):
        n += 1
        sub = f"demo-{n:04d}"
        year = random.choice(["Năm 1", "Năm 2", "Năm 3", "Năm 4"])
        for sid in "ABCD":
            sc = [min(5, max(1, round(random.gauss(base + D_BIAS[sid], 0.8)))) for _ in range(3)]
            rows.append([f"2026-11-{random.randint(1, 28):02d} 09:{random.randint(0, 59):02d}:00", "Ẩn danh", "", sid, TITLES[sid], year,
                         json.dumps(sc), round(sum(sc) / 3, 2), "", "DEMO", fac, course, gv, term, sub, "v1", "demo"])
os.makedirs("sample_data", exist_ok=True)
with open("sample_data/demo_responses.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(HEAD)
    w.writerows(rows)
print(len(rows), "hàng,", n, "lượt khảo sát demo")
