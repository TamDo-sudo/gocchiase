/**
 * Mã.gs – PHIÊN BẢN 3 (tương thích ngược với bản v1)
 *
 * ⚠ CHƯA ĐƯỢC CHẠY THỬ TRÊN GOOGLE: tôi không có quyền truy cập tài khoản Google của bạn.
 *   Hãy làm theo README mục "Nâng cấp Apps Script" và kiểm thử bằng bản sao của Sheet trước.
 *
 * Giữ nguyên:  URL /exec, tên sheet 'Dữ liệu', 9 cột đầu (A–I), giao thức POST (JSON, text/plain)
 *              và GET ?key=... trả về {"rows": [[...], ...]}.
 * Thêm mới:    8 cột J–Q (school, faculty, course, lecturer, term, submission_id, survey_version, data_type),
 *              kiểm tra dữ liệu gửi lên, khóa ghi đồng thời, khóa đọc lấy từ Script Properties.
 *
 * THIẾT LẬP KHÓA: Project Settings (⚙) → Script properties → thêm  SECRET_KEY = <mật khẩu mới, dài>
 *   Giá trị này phải TRÙNG với ADMIN_SHARED_PASSWORD trong Streamlit Secrets.
 */
const SHEET_NAME = 'Dữ liệu';
const MAX_TEXT = 500;
const NEW_HEADERS = ['school', 'faculty', 'course', 'lecturer', 'term',
                     'submission_id', 'survey_version', 'data_type'];

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function safeEq_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Chống công thức độc hại khi mở bằng Sheets/Excel
function cell_(v) {
  let s = String(v === undefined || v === null ? '' : v).slice(0, MAX_TEXT);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function doGet(e) {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET_KEY');
  const key = e && e.parameter ? e.parameter.key : '';
  if (!secret || !safeEq_(key, secret)) return json_({ error: 'unauthorized' });   // thiếu khóa = từ chối
  const values = getSheet_().getDataRange().getValues();
  return json_({ rows: values });           // gồm cả hàng tiêu đề (nếu có); app tự bỏ qua hàng không hợp lệ
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: 'bad_json' }); }

  const sid = String(d.survey_id || '');
  const sc = d.scores;
  if (['A', 'B', 'C', 'D'].indexOf(sid) < 0) return json_({ error: 'bad_survey_id' });
  if (!Array.isArray(sc) || sc.length !== 3 || sc.some(x => !(x >= 1 && x <= 5 && Number.isInteger(x))))
    return json_({ error: 'bad_scores' });
  const avg = Math.round(sc.reduce((a, b) => a + b, 0) / sc.length * 100) / 100;

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = getSheet_();
    // Chỉ thêm tiêu đề cho cột MỚI (J–Q); không đụng tới A–I.
    if (sh.getLastRow() >= 1 && !sh.getRange(1, 10).getValue()) {
      sh.getRange(1, 10, 1, NEW_HEADERS.length).setValues([NEW_HEADERS]);
    }
    sh.appendRow([
      cell_(d.timestamp), cell_(d.name), cell_(d.student_id), sid, cell_(d.survey_title), cell_(d.year),
      JSON.stringify(sc), avg, cell_(d.note),
      cell_(d.school), cell_(d.faculty), cell_(d.course), cell_(d.lecturer), cell_(d.term),
      cell_(d.submission_id), cell_(d.survey_version), cell_(d.data_type)
    ]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}
