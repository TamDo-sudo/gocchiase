"""Bộ tiêu chí khảo sát. GIỮ NGUYÊN mã A/B/C/D và lời câu hỏi của bản v1
để dữ liệu cũ trên Google Sheets vẫn thống kê được.
Mọi thay đổi lời câu hỏi phải tăng SURVEY_VERSION, không sửa đè."""

SURVEY_VERSION = "v1"

LIKERT = {
    1: "Hoàn toàn không đồng ý",
    2: "Không đồng ý",
    3: "Bình thường",
    4: "Đồng ý",
    5: "Hoàn toàn đồng ý",
}

# Ngưỡng xếp loại là NGƯỠNG THAM KHẢO của nhóm, chưa có căn cứ chuẩn hóa chính thức.
LEVEL_GOOD = 4.0
LEVEL_OK = 3.0

# Số phản hồi tối thiểu để hiển thị kết quả theo giảng viên/học phần
# (tránh nhận diện người trả lời). Có thể đổi bằng secrets MIN_N.
DEFAULT_MIN_N = 5

SURVEYS = [
    {"id": "A", "icon": "📚", "title": "Nội dung & Phương pháp",
     "desc": "Bài giảng, truyền đạt, ví dụ thực tế",
     "qs": ["Nội dung bài giảng được trình bày rõ ràng, logic và dễ theo dõi.",
            "Giảng viên kết hợp linh hoạt phương pháp giảng dạy và ví dụ minh họa sinh động.",
            "Tài liệu, giáo trình và slide học tập hỗ trợ hiệu quả cho việc tự học."],
     "tips": ["Đọc trước đề cương và slide bài giảng 15 phút trước giờ lên lớp.",
              "Ghi chú theo sơ đồ ý chính (Cornell hoặc Mindmap) cho các chương trọng tâm.",
              "Trao đổi nhóm 3 – 4 bạn sau buổi học để hệ thống hóa các khái niệm khó."]},
    {"id": "B", "icon": "⏰", "title": "Tổ chức & Thời lượng",
     "desc": "Tiến độ, phân bổ giờ học, đúng giờ",
     "qs": ["Thời lượng giảng dạy được phân bổ hợp lý giữa lý thuyết và thực hành/thảo luận.",
            "Lịch trình học tập và kế hoạch kiểm tra được thông báo rõ ràng từ đầu học phần.",
            "Giảng viên đảm bảo tiến độ môn học và duy trì nề nếp lớp học nghiêm túc."],
     "tips": ["Lập lịch ôn tập theo mốc từng tuần dựa trên đề cương chi tiết môn học.",
              "Chia nhỏ bài tập lớn thành từng mốc hoàn thành trước hạn ít nhất 2 ngày.",
              "Tận dụng giờ thảo luận trên lớp để giải quyết ngay phần kiến thức chưa rõ."]},
    {"id": "C", "icon": "💬", "title": "Tương tác & Hỗ trợ",
     "desc": "Giải đáp, phản hồi, khuyến khích",
     "qs": ["Giảng viên cởi mở, lắng nghe và giải đáp thấu đáo thắc mắc của sinh viên.",
            "Sinh viên được khuyến khích đặt câu hỏi, phản biện và tham gia xây dựng bài.",
            "Giảng viên phản hồi kịp thời kết quả bài tập, kiểm tra để sinh viên cải thiện."],
     "tips": ["Chuẩn bị sẵn 1 – 2 câu hỏi cụ thể trước mỗi buổi học hoặc giờ tư vấn.",
              "Chủ động gửi email hoặc trao đổi trực tiếp với giảng viên khi gặp vướng mắc.",
              "Ghi lại nhận xét từ bài kiểm tra giữa kỳ để điều chỉnh cách làm bài cuối kỳ."]},
    {"id": "D", "icon": "🏫", "title": "Kiểm tra & Môi trường",
     "desc": "Đánh giá công bằng, học liệu, không gian",
     "qs": ["Hình thức kiểm tra, đánh giá phản ánh đúng mục tiêu và chuẩn đầu ra môn học.",
            "Tiêu chí chấm điểm công khai, minh bạch và công bằng với sinh viên.",
            "Điều kiện phòng học, thiết bị và nền tảng học tập trực tuyến đáp ứng tốt nhu cầu học."],
     "tips": ["Đối chiếu bài ôn tập với chuẩn đầu ra của từng chương trước kỳ thi.",
              "Khai thác thư viện số và học liệu mở của trường để mở rộng bài tập luyện tập.",
              "Góp ý xây dựng về cơ sở vật chất hoặc học liệu ngay trong phần phản hồi cuối kỳ."]},
]

IDS = [s["id"] for s in SURVEYS]
ID_TO_TITLE = {s["id"]: s["title"] for s in SURVEYS}
TITLE_TO_ID = {s["title"].lower(): s["id"] for s in SURVEYS}


def level(v: float):
    """(nhãn, màu). Ngưỡng tham khảo, xem LEVEL_GOOD / LEVEL_OK."""
    if v >= LEVEL_GOOD:
        return "Tốt", "#2E8B57"
    if v >= LEVEL_OK:
        return "Khá / Cần lưu ý", "#D99A1E"
    return "Cần cải thiện", "#C8443A"
