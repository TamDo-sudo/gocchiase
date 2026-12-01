"""build_site.py - Chạy file này để tạo ra index.html (web khảo sát, đăng lên GitHub Pages được).
Cách chạy:  py build_site.py     (không cần cài thêm thư viện nào)
Mọi thứ hay chỉnh nằm ở PHẦN 1 và PHẦN 2 ngay bên dưới."""
import json

# ===== PHẦN 1: GIAO DIỆN (đổi màu, font, tiêu đề tại đây) =====
TITLE = "Góc chia sẻ – Áp lực học tập của sinh viên"
FONT = "Be Vietnam Pro"      # tên font trên fonts.google.com (có hỗ trợ tiếng Việt)
BG, BLUE, ACCENT, INK = "#F6EFE4", "#DCEFF6", "#F47C5A", "#1F354D"   # be, xanh nhạt, cam nhấn, chữ
SHEET_URL = "https://script.google.com/macros/s/AKfycbwbZF_WRJ_dRaRpAKyoCaGukqvxynzsK13xvJBpMNot1CAtkMFQjxKWyidQS-9JOa1bXg/exec"               # dán link Google Apps Script vào đây nếu muốn gom dữ liệu về Google Sheets

# ===== PHẦN 2: NỘI DUNG KHẢO SÁT (thêm/sửa/xóa khảo sát tại đây) =====
SURVEYS = [
    {"id": "A", "icon": "📚", "title": "Phương pháp học", "desc": "Ghi chép, ôn tập, tự học",
     "qs": ["Tôi khó ghi chép và hệ thống hóa kiến thức trên lớp.",
            "Tôi chưa có cách ôn tập phù hợp nên dễ quên bài.",
            "Tôi lúng túng khi tự đọc tài liệu hoặc giải bài nâng cao."],
     "tips": ["Thử ghi chú Cornell hoặc Mindmap cho 2 môn trọng tâm.",
              "Tự tóm tắt bài 15 phút sau buổi học, ôn lại sau 1 – 3 – 7 ngày.",
              "Giải thích lại khái niệm khó cho bạn cùng học để tìm lỗ hổng."]},
    {"id": "B", "icon": "⏰", "title": "Quản lý thời gian", "desc": "Trì hoãn, kế hoạch, cân bằng",
     "qs": ["Tôi hay trì hoãn và chỉ làm bài khi sát hạn.",
            "Tôi khó cân bằng giữa học, làm thêm và hoạt động khác.",
            "Tôi ít lập kế hoạch tuần hoặc khó giữ đúng kế hoạch."],
     "tips": ["Ghi lại thời gian trong 3 ngày để thấy khung giờ bị trôi.",
              "Học theo Pomodoro: 25 phút tập trung, 5 phút nghỉ.",
              "Tối Chủ nhật chốt 3 việc ưu tiên cho mỗi ngày trong tuần."]},
    {"id": "C", "icon": "🧘", "title": "Tâm lý & Stress", "desc": "Áp lực, động lực, lo âu",
     "qs": ["Tôi chịu áp lực lớn về điểm số và kỳ vọng.",
            "Tôi đôi khi mất động lực hoặc mông lung về ngành học.",
            "Tôi thường lo âu, căng thẳng trước kỳ thi."],
     "tips": ["Viết ra nỗi lo và tách phần mình kiểm soát được.",
              "Chia mục tiêu lớn thành các bước nhỏ làm được mỗi ngày.",
              "Ngủ đủ, vận động nhẹ; khi cần hãy gặp cố vấn học tập hoặc phòng tham vấn tâm lý."]},
    {"id": "D", "icon": "🏫", "title": "Môi trường & Kết nối", "desc": "Không gian, tài liệu, bạn học",
     "qs": ["Chỗ tự học của tôi dễ bị xao nhãng.",
            "Tôi thiếu thiết bị hoặc tài liệu học phù hợp.",
            "Tôi ngại hỏi giảng viên hoặc thiếu bạn học cùng."],
     "tips": ["Tắt thông báo, thử học ở thư viện 2 – 3 buổi mỗi tuần.",
              "Tìm giáo trình, slide chuẩn từ thư viện số của trường.",
              "Lập nhóm học 3 – 4 bạn, mỗi tuần hỏi giảng viên ít nhất 1 câu."]},
]

# ===== PHẦN 3: KHUNG HTML + CSS + JAVASCRIPT (ít cần sửa) =====
TEMPLATE = r'''<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>__TITLE__</title>
<link href="https://fonts.googleapis.com/css2?family=__FONTURL__:wght@400;600;800&display=swap" rel="stylesheet">
<style>
:root{--bg:__BG__;--blue:__BLUE__;--ac:__ACCENT__;--ink:__INK__;--font:'__FONT__',system-ui,sans-serif}
*{box-sizing:border-box}
body{margin:0;display:flex;min-height:100vh;background:var(--bg);color:var(--ink);font-family:var(--font)}
aside{width:230px;flex:none;padding:24px 18px;background:#fbf7f0;border-right:1px solid #eadfcf;position:sticky;top:0;height:100vh}
aside h2{margin:0 0 6px}aside a,aside button{display:block;width:100%;text-align:left;margin:6px 0;padding:9px 12px;border:0;border-radius:10px;background:none;color:var(--ink);font:inherit;text-decoration:none;cursor:pointer}
aside a:hover,aside button:hover{background:var(--blue)}.chip{font-size:.85rem;color:#64748b;margin-bottom:14px}
main{flex:1;max-width:980px;margin:0 auto;padding:24px}
.hero{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:28px 32px;border-radius:24px;border:1px solid #cde4ec;background:linear-gradient(120deg,var(--blue),#f3ece0)}
.hero h1{margin:0 0 10px;font-size:2.1rem;font-weight:800;line-height:1.2}.hero p{margin:0 0 14px;line-height:1.5}
.b{display:inline-block;margin:0 8px 6px 0;padding:7px 14px;border-radius:999px;background:#fff;font-weight:600;font-size:.88rem}
.dots{background:#fff;border:2px solid #334155;border-radius:14px;padding:16px 20px;letter-spacing:4px;font-size:1.3rem;white-space:nowrap}.dots i{color:var(--ac);font-style:normal}
.card{background:#fff;border:1px solid #eadfcf;border-radius:18px;padding:20px 22px;margin-top:18px;box-shadow:0 2px 10px rgba(80,60,30,.05)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px}.grid .card{margin:0}
.ic{font-size:1.8rem}h2,h3{margin:.2em 0}small{color:#64748b}.prog{height:10px;border-radius:9px;background:#e7dccb;margin:16px 0 0;overflow:hidden}.prog i{display:block;height:100%;background:var(--ac);transition:width .4s}
.btn{margin-top:10px;padding:10px 20px;border:0;border-radius:999px;background:var(--ac);color:#fff;font:600 .95rem var(--font);cursor:pointer}.btn.ghost{background:var(--blue);color:var(--ink)}
.q{font-weight:600;margin:16px 0 8px}.scale{display:flex;gap:8px}.pill{flex:1;padding:9px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;font:inherit;cursor:pointer}.pill.on{background:var(--ac);border-color:var(--ac);color:#fff}
input,select{width:100%;margin:8px 0;padding:11px 14px;border:1px solid #cbd5e1;border-radius:12px;font:inherit;background:#fafafa}
.bar{display:grid;grid-template-columns:150px 1fr 120px;gap:10px;align-items:center;margin:10px 0}.bar div{height:12px;background:#eee6d8;border-radius:9px;overflow:hidden}.bar i{display:block;height:100%}
.tips{background:#f0f9ff;border-left:4px solid #0284c7;border-radius:10px;padding:8px 18px;margin-top:14px}
.two{display:flex;gap:16px;flex-wrap:wrap;align-items:center}
@media(max-width:760px){body{flex-direction:column}aside{width:100%;height:auto;position:static}.hero{flex-direction:column;align-items:flex-start}.bar{grid-template-columns:1fr}}
</style></head><body>
<aside><h2>Góc chia sẻ</h2><div class="chip" id="chip"></div><a href="#top">Tổng quan</a><a href="#list">Các khảo sát</a><a href="#res">Kết quả</a><button onclick="logout()">Đổi người dùng</button><button onclick="admin()">🔐 Nhà quản lý</button></aside>
<main id="app"></main>
<script>
const SURVEYS=__SURVEYS__, SHEET_URL="__SHEET__";
const $=s=>document.querySelector(s), LS=localStorage;
const get=(k,d)=>{try{return JSON.parse(LS.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{LS.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let user=get('gcs_user',null), db=get('gcs_db',{}), cur=null, view='home', rows=[];
const me=()=>db[user.key]||(db[user.key]={ans:{},done:{}});
const level=v=>v<2.5?['Ổn','#6bbf59']:v<3.5?['Cần lưu ý','#e8b04c']:['Điểm nghẽn','#e5684a'];
function login(an){const nm=$('#nm').value.trim(),cd=$('#cd').value.trim();
 if(!an&&!nm){alert('Hãy nhập tên hoặc chọn "Tiếp tục ẩn danh"');return}
 user=an?{key:'anon'+Date.now(),name:'bạn'}:{key:(cd||nm).toLowerCase(),name:nm};user.year=$('#yr').value;
 put('gcs_user',user);render()}
function logout(){user=null;cur=null;LS.removeItem('gcs_user');render()}
function pick(id,i,v){me().ans[id+i]=v;put('gcs_db',db);render()}
function submit(id){const d=me(),a=[0,1,2].map(i=>d.ans[id+i]);
 if(a.includes(undefined)){alert('Bạn còn câu chưa chọn');return}
 d.done[id]=+(a.reduce((x,y)=>x+y)/3).toFixed(2);put('gcs_db',db);cur=null;
 if(SHEET_URL)fetch(SHEET_URL,{method:'POST',mode:'no-cors',body:JSON.stringify({time:new Date().toISOString(),name:user.name,year:user.year,survey:id,answers:a,score:d.done[id]})}).catch(()=>{});
 render()}
const loginHTML=()=>`<div class="card"><h2>👋 Đăng nhập nhanh</h2><p>Chỉ nhập một lần. Lần sau web sẽ tự nhận ra bạn trên máy này.</p>
<input id="nm" placeholder="Tên hoặc biệt danh"><input id="cd" placeholder="MSSV hoặc email (không bắt buộc)">
<select id="yr"><option>Năm 1</option><option>Năm 2</option><option>Năm 3</option><option>Năm 4</option><option>Năm 5+</option></select>
<button class="btn" onclick="login()">Vào làm khảo sát</button> <button class="btn ghost" onclick="login(true)">Tiếp tục ẩn danh</button></div>`;
const form=(s,d)=>`<div class="card"><h2>${s.icon} ${s.title}</h2><small>1 = Hoàn toàn không đồng ý · 5 = Hoàn toàn đồng ý</small>`+
 s.qs.map((q,i)=>`<p class="q">${i+1}. ${q}</p><div class="scale">`+[1,2,3,4,5].map(v=>`<button class="pill ${d.ans[s.id+i]==v?'on':''}" onclick="pick('${s.id}',${i},${v})">${v}</button>`).join('')+`</div>`).join('')+
 `<button class="btn" onclick="submit('${s.id}')">Xem kết quả</button> <button class="btn ghost" onclick="cur=null;render()">Đóng</button></div>`;
function results(d){const ids=Object.keys(d.done);
 if(!ids.length)return `<div class="card" id="res"><h2>Kết quả & giải pháp</h2><p>Hoàn thành ít nhất 1 khảo sát để xem điểm và gợi ý giải pháp.</p></div>`;
 const top=SURVEYS.find(s=>s.id==ids.sort((a,b)=>d.done[b]-d.done[a])[0]);
 return `<div class="card" id="res"><h2>Kết quả & giải pháp</h2><div class="two"><div style="flex:1;min-width:240px">${radar(d)}</div><div style="flex:1.4;min-width:260px">`+SURVEYS.filter(s=>d.done[s.id]!=null).map(s=>{const v=d.done[s.id],[l,c]=level(v);
  return `<div class="bar"><span>${s.title}</span><div><i style="width:${v*20}%;background:${c}"></i></div><b>${v}/5 · ${l}</b></div>`}).join('')+
  `</div></div><div class="tips"><h3>Gợi ý cho "${top.title}" (điểm nghẽn lớn nhất)</h3><ul>${top.tips.map(t=>`<li>${t}</li>`).join('')}</ul></div><button class="btn" onclick="dl()">📥 Tải lộ trình (.md)</button></div>`}
function radar(d){const n=SURVEYS.length,R=85,c=110,pt=(i,v)=>[c+R*v/5*Math.sin(2*Math.PI*i/n),c-R*v/5*Math.cos(2*Math.PI*i/n)];
 const g=[1,2,3,4,5].map(k=>`<polygon points="${SURVEYS.map((s,i)=>pt(i,k).join(',')).join(' ')}" fill="none" stroke="#e2d8c6"/>`).join('');
 const P=SURVEYS.map((s,i)=>pt(i,d.done[s.id]||0).join(',')).join(' ');
 const L=SURVEYS.map((s,i)=>{const [x,y]=pt(i,5.9);return `<text x="${x}" y="${y}" font-size="9" text-anchor="middle" fill="#1f354d">${esc(s.title)}</text>`}).join('');
 return `<svg viewBox="-30 0 280 220" width="100%">${g}<polygon points="${P}" fill="rgba(244,124,90,.3)" stroke="#F47C5A" stroke-width="2"/>${L}</svg>`}
function dl(){const d=me(),ids=Object.keys(d.done).sort((a,b)=>d.done[b]-d.done[a]);
 let t='# LỘ TRÌNH CẢI THIỆN HỌC TẬP\n\n'+SURVEYS.filter(s=>d.done[s.id]!=null).map(s=>`- ${s.title}: ${d.done[s.id]}/5`).join('\n')+'\n';
 ids.slice(0,2).forEach(id=>{const s=SURVEYS.find(x=>x.id==id);t+=`\n## Trọng tâm: ${s.title}\n`+s.tips.map((x,i)=>`- Bước ${i+1}: ${x}`).join('\n')+'\n'});
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/markdown'}));a.download='lo_trinh.md';a.click()}
async function admin(){if(!SHEET_URL){alert('Chưa gắn Google Sheets: hãy điền SHEET_URL trong build_site.py');return}
 const k=prompt('Mật khẩu quản lý:');if(!k)return;
 try{const r=await(await fetch(SHEET_URL+'?key='+encodeURIComponent(k))).json();
  if(r.error){alert('Sai mật khẩu');return}
  rows=r.rows.filter(x=>x[3]&&!isNaN(+x[7]));view='admin';render()}catch(e){alert('Không tải được dữ liệu')}}
const adminHTML=()=>`<div class="card"><h2>📊 Góc Nhà quản lý</h2><p>Tổng số lượt làm khảo sát: <b>${rows.length}</b></p>`+
 SURVEYS.map(s=>{const r=rows.filter(x=>x[3]==s.id),m=r.length?r.reduce((a,x)=>a+ +x[7],0)/r.length:0,[l,c]=level(m);
  return `<div class="bar"><span>${s.title} (${r.length})</span><div><i style="width:${m*20}%;background:${c}"></i></div><b>${m.toFixed(2)}/5 · ${l}</b></div>`}).join('')+
 `<button class="btn ghost" onclick="view='home';render()">← Quay lại</button></div>`;
function render(){const app=$('#app');
 if(view=='admin'){app.innerHTML=adminHTML();return}
 if(!user){$('#chip').textContent='Chưa đăng nhập';app.innerHTML=loginHTML();return}
 const d=me(),n=Object.keys(d.done).length;$('#chip').textContent='👤 '+user.name+' · '+(user.year||'');
 app.innerHTML=`<div class="hero" id="top"><div><h1>Áp lực học tập của<br>sinh viên</h1><p>Chào ${esc(user.name)}! Chọn một khảo sát để tìm điểm nghẽn và nhận gợi ý giải pháp học tập phù hợp.</p>
 <span class="b">Ẩn danh</span><span class="b">Chỉ mất vài phút</span><span class="b">Không cần mật khẩu</span></div><div class="dots">○ ○ ○ <i>●</i> ○</div></div>
 <div class="prog"><i style="width:${n/SURVEYS.length*100}%"></i></div><small>Đã hoàn thành ${n}/${SURVEYS.length} khảo sát</small>
 ${cur?form(SURVEYS.find(s=>s.id==cur),d):''}<h2 id="list" style="margin-top:22px">Các khảo sát</h2><div class="grid">`+
 SURVEYS.map(s=>`<div class="card"><div class="ic">${s.icon}</div><h3>${s.title}</h3><small>${s.desc}</small><br>${d.done[s.id]!=null?`<small>Điểm: ${d.done[s.id]}/5</small><br>`:''}<button class="btn" onclick="cur='${s.id}';render()">${d.done[s.id]!=null?'Làm lại':'Bắt đầu'}</button></div>`).join('')+`</div>`+results(d)}
render();
</script></body></html>'''

html = TEMPLATE
for key, val in {
    "__TITLE__": TITLE, "__FONT__": FONT, "__FONTURL__": FONT.replace(" ", "+"),
    "__BG__": BG, "__BLUE__": BLUE, "__ACCENT__": ACCENT, "__INK__": INK,
    "__SHEET__": SHEET_URL, "__SURVEYS__": json.dumps(SURVEYS, ensure_ascii=False),
}.items():
    html = html.replace(key, val)

with open("index.html", "w", encoding="utf-8") as f:
    f.write(html)
print("Đã tạo index.html – mở file này bằng trình duyệt để xem thử.")
