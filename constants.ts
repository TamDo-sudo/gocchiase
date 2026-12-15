export const UNIVERSITY = "Đại học Bách khoa Hà Nội";
export const SYSTEM_NAME = "Hệ thống Khảo sát Chất lượng Giảng dạy Đại học";
export const SYSTEM_NAME_EN = "University Teaching Quality Assessment System";
export const SLOGAN =
  "Lắng nghe người học – Nâng cao chất lượng giảng dạy – Phát triển giáo dục bền vững";

export type Role = "admin" | "qa" | "board" | "faculty_manager" | "lecturer" | "student";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Quản trị viên",
  qa: "Phòng KT&ĐBCL",
  board: "Ban giám hiệu",
  faculty_manager: "Cán bộ quản lý khoa",
  lecturer: "Giảng viên",
  student: "Sinh viên",
};
export const ROLES = Object.keys(ROLE_LABELS) as Role[];

export const MODE_LABELS: Record<string, string> = {
  truc_tiep: "Trực tiếp",
  truc_tuyen: "Trực tuyến",
  ket_hop: "Kết hợp",
};
export const SURVEY_STATUS_LABELS: Record<string, string> = {
  draft: "Bản nháp",
  open: "Đang mở",
  closed: "Đã đóng",
};
export const PHASE_LABELS: Record<string, string> = {
  plan: "PLAN – Lập kế hoạch",
  do: "DO – Triển khai",
  check: "CHECK – Kiểm tra",
  act: "ACT – Điều chỉnh",
};
export const PLAN_STATUS_LABELS: Record<string, string> = {
  chua_thuc_hien: "Chưa thực hiện",
  dang_thuc_hien: "Đang thực hiện",
  hoan_thanh: "Hoàn thành",
  can_danh_gia_lai: "Cần đánh giá lại",
};

export const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
