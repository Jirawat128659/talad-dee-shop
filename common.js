const db = supabase.createClient(
  'https://wtpyalkegwissiwctqqu.supabase.co',
  'sb_publishable_cncot7dgLP_j1_QDb9QRAg_U5W9JiDh' // คีย์สาธารณะ ใส่ในหน้าเว็บได้
);
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const baht = (n) => '฿' + Number(n).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const fmtDate = (d) => new Date(d).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
const safeUrl = (u) => (/^https:\/\//i.test(u || '') ? u : '');
const mapLink = (lat, lng) => `https://www.google.com/maps?q=${Number(lat)},${Number(lng)}`;
const STATUS = { pending_payment: 'รอชำระเงิน', shipping: 'กำลังจัดส่ง', delivered: 'จัดส่งสำเร็จ', completed: 'สำเร็จ', cancelled: 'ยกเลิก' };
const PAYMENT = { transfer: 'โอนเงิน/พร้อมเพย์', cod: 'เก็บเงินปลายทาง (COD)' };
const login = () => db.auth.signInWithOAuth({ provider: 'custom:line', options: { redirectTo: location.origin + location.pathname } });
const logout = async () => { await db.auth.signOut(); location.reload(); };

const MESSAGES = {
  'not enough stock': 'สินค้าในสต็อกไม่พอ', 'product not available': 'มีสินค้าที่ปิดขายแล้ว กรุณารีเฟรชหน้า',
  'invalid coupon': 'โค้ดส่วนลดใช้ไม่ได้', 'coupon unavailable': 'โค้ดส่วนลดถูกใช้หมดแล้ว',
  'missing delivery details': 'กรุณากรอกชื่อ เบอร์โทร และที่อยู่ให้ครบ', 'invalid location': 'ตำแหน่งหมุดไม่ถูกต้อง',
  'not signed in': 'กรุณาเข้าสู่ระบบก่อน', 'not allowed': 'ไม่มีสิทธิ์ทำรายการนี้',
  'violates row-level security': 'ไม่มีสิทธิ์ทำรายการนี้', 'cod disabled': 'ร้านปิดรับเก็บเงินปลายทางชั่วคราว', 'shipping fee locked': 'แก้ค่าส่งไม่ได้แล้ว เพราะออเดอร์นี้ชำระหรือส่งไปแล้ว', 'invalid fee': 'ค่าส่งไม่ถูกต้อง', 'order not found': 'ไม่พบออเดอร์หรือสถานะเปลี่ยนไปแล้ว', 'profiles_len': 'ข้อมูลยาวเกินกำหนด',
  'no spins left': 'คุณไม่มีสิทธิ์หมุนแล้ว', 'wheel disabled': 'วงล้อปิดอยู่ชั่วคราว', 'no prize available': 'ขณะนี้รางวัลในวงล้อหมดชั่วคราว', 'already claimed': 'คุณรับคูปองนี้แล้ว', 'coupon fully claimed': 'คูปองนี้ถูกรับครบแล้ว', 'not enough stamps': 'แสตมป์ไม่พอสำหรับแลกรางวัล', 'not enough points': 'คะแนนไม่พอสำหรับแลกรางวัล', 'invalid reward': 'รางวัลนี้แลกไม่ได้แล้ว', 'reward unavailable': 'ของรางวัลหมดชั่วคราว',
  'too many addresses': 'เพิ่มที่อยู่ได้สูงสุด 10 รายการ', 'cannot delete': 'ลบไม่ได้', 'empty cart': 'ตะกร้าว่าง', 'invalid quantity': 'จำนวนสินค้าไม่ถูกต้อง',
  'not a bundle': 'สินค้านี้ไม่ใช่สินค้าชุด', 'empty bundle': 'สินค้าชุดต้องมีสินค้าอย่างน้อย 1 รายการ', 'invalid amount': 'จำนวนไม่ถูกต้อง', 'invalid table': 'ตารางไม่ถูกต้อง', 'cannot cancel': 'ออเดอร์นี้ยกเลิกไม่ได้แล้ว', 'already requested': 'ส่งคำขอยกเลิกไปแล้ว', 'reason required': 'กรุณากรอกเหตุผลที่ต้องการยกเลิก',
};
function friendly(m) {
  for (const [k, v] of Object.entries(MESSAGES)) if (m.includes(k)) return v + (k === 'not enough stock' && m.includes(':') ? ': ' + m.split(':').pop().trim() : '');
  return m;
}
function check({ data, error }) {
  if (error) { toast(friendly(error.message), true); throw error; }
  return data;
}
function applyTheme(color) {
  if (/^#[0-9a-f]{6}$/i.test(color || '')) document.documentElement.style.setProperty('--brand', color);
}
function toast(message, bad) {
  let box = $('#toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); }
  ($('dialog[open]') || document.body).append(box); // ให้เห็นเหนือหน้าต่าง modal
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = message;
  box.append(t);
  setTimeout(() => t.remove(), 3500);
}
function modal(html) {
  const d = $('#modal');
  d.innerHTML = '<div class="row"><span></span><button type="button" class="alt" data-close aria-label="ปิด">✕</button></div>' + html;
  if (!d.open) d.showModal();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]') || e.target.id === 'modal') $('#modal').close();
  document.querySelectorAll('.dropdown[open]').forEach((d) => { if (!d.contains(e.target) || e.target.closest('.dropdown>div button, .dropdown>div a')) d.open = false; });
});

// ----- แผนที่ปักหมุด (Leaflet + OpenStreetMap) -----
function pickLocation(start, done) {
  let pos = start && start.lat != null ? { lat: Number(start.lat), lng: Number(start.lng) } : null;
  modal(`<h3>ปักหมุดที่อยู่จัดส่ง</h3><p class="muted">แตะบนแผนที่เพื่อวางหมุด หรือกดใช้ตำแหน่งปัจจุบัน</p>
    <div id="map"></div>
    <div class="row"><button type="button" class="alt" id="mapGps">📍 ใช้ตำแหน่งปัจจุบัน</button><button type="button" id="mapOk">ยืนยันตำแหน่ง</button></div>`);
  let map, marker;
  const icon = window.L ? L.divIcon({ html: '📍', className: 'pin', iconSize: [30, 30], iconAnchor: [15, 30] }) : null;
  const put = (lat, lng, pan) => {
    pos = { lat, lng };
    if (!map) return;
    if (marker) marker.setLatLng([lat, lng]); else marker = L.marker([lat, lng], { icon }).addTo(map);
    if (pan) map.setView([lat, lng], 17);
  };
  if (window.L) {
    $('#map').textContent = '';
    map = L.map('map').setView(pos ? [pos.lat, pos.lng] : [13.7563, 100.5018], pos ? 17 : 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    map.on('click', (e) => put(e.latlng.lat, e.latlng.lng));
    if (pos) put(pos.lat, pos.lng);
    setTimeout(() => map.invalidateSize(), 150);
    $('#modal').addEventListener('close', () => map.remove(), { once: true });
  } else $('#map').textContent = 'โหลดแผนที่ไม่สำเร็จ ใช้ปุ่ม "ใช้ตำแหน่งปัจจุบัน" แทนได้';
  $('#mapGps').onclick = () => {
    if (!navigator.geolocation) return toast('เบราว์เซอร์นี้ไม่รองรับการอ่านตำแหน่ง', true);
    navigator.geolocation.getCurrentPosition((p) => put(p.coords.latitude, p.coords.longitude, true),
      () => toast('อ่านตำแหน่งไม่ได้ กรุณาอนุญาตการเข้าถึงตำแหน่ง หรือแตะบนแผนที่', true), { enableHighAccuracy: true });
  };
  $('#mapOk').onclick = () => {
    if (!pos) return toast('กรุณาปักหมุดก่อน', true);
    $('#modal').close();
    done(pos);
  };
}
async function reverseGeocode(lat, lng) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=th&lat=${lat}&lon=${lng}`);
    return r.ok ? (await r.json()).display_name || '' : '';
  } catch { return ''; }
}

// ---------- Popup โปรโมชั่น (ใช้ร่วมกันทั้งหน้าร้านและตัวอย่างในหลังร้าน) ----------
// p = แถวจากตาราง promo_popups ; opt.preview = true => ไม่บันทึกเวลาพักใด ๆ
function showPromo(p, opt = {}) {
  const img = safeUrl(p.image_url); if (!img) return;
  document.getElementById('promoOv')?.remove();
  const link = safeUrl(p.link_url), mins = Math.max(1, Math.floor(Number(p.snooze_minutes)) || 10);
  const label = String(p.snooze_label || '').trim() ? String(p.snooze_label).replace(/\{n\}/g, mins) : `ไม่ต้องแสดงโปรโมชั่นนี้อีก ${mins} นาที`;
  const ov = document.createElement('div'); ov.id = 'promoOv'; ov.className = 'promo-ov';
  const pic = `<img class="promo-img" src="${esc(img)}" alt="${esc(p.title || 'โปรโมชั่น')}">`;
  const hasText = p.title || p.body || (link && p.button_text);
  ov.innerHTML = `<div class="promo-box" role="dialog" aria-modal="true" aria-label="${esc(p.title || 'โปรโมชั่น')}">
    <button type="button" class="promo-x" aria-label="ปิด">✕</button>
    ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">${pic}</a>` : pic}
    ${hasText ? `<div class="promo-text">${p.title ? `<b>${esc(p.title)}</b>` : ''}${p.body ? `<div>${esc(p.body)}</div>` : ''}${link && p.button_text ? `<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">${esc(p.button_text)}</a>` : ''}</div>` : ''}
    ${p.show_snooze === false ? '' : `<label class="promo-snooze"><input type="checkbox"><span>${esc(label)}</span></label>`}</div>`;
  document.body.append(ov);
  let closed = false;
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  // ปิด: ถ้าติ๊ก checkbox จึงบันทึก "เวลาที่พักถึง" ด้วยค่านาทีปัจจุบัน (แก้ค่าทีหลังมีผลกับการพักครั้งถัดไปเท่านั้น)
  function close() {
    if (closed) return; closed = true;
    if (!opt.preview && ov.querySelector('.promo-snooze input')?.checked) { try { localStorage.setItem('promo_snooze_' + p.id, String(Date.now() + mins * 60000)); } catch {} }
    ov.classList.remove('show'); document.removeEventListener('keydown', onKey);
    setTimeout(() => ov.remove(), 280);
  }
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('.promo-x')) close(); });
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('show')));
}
// เลือก popup ที่ควรแสดงตอนเข้าเว็บ (เปิดใช้งาน/อยู่ในช่วงเวลา/ไม่ได้พัก/ไม่ซ้ำใน session)
function pickPromo(list) {
  const now = Date.now();
  for (const p of [...(list || [])].sort((a, b) => b.id - a.id)) {
    if (!p.is_active || !safeUrl(p.image_url)) continue;
    if (p.starts_at && new Date(p.starts_at) > now) continue;
    if (p.ends_at && new Date(p.ends_at) < now) continue;
    try {
      if (Number(localStorage.getItem('promo_snooze_' + p.id)) > now) continue;
      if (p.show_mode === 'session' && sessionStorage.getItem('promo_seen_' + p.id)) continue;
    } catch {}
    return p;
  }
  return null;
}
function startPromo(list) {
  const p = pickPromo(list); if (!p) return;
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    try { sessionStorage.setItem('promo_seen_' + p.id, '1'); } catch {}
    showPromo(p);
  }, Math.max(0, Number(p.delay_seconds) || 0) * 1000);
}

// ---------- แถบประกาศ (ตัวอักษรวิ่ง) ใช้ร่วมกันทั้งหน้าร้านและตัวอย่างในหลังร้าน ----------
// แสดงข้อความเต็มค้างไว้ก่อน แล้ววิ่งจากขวาไปซ้าย วนซ้ำ ความเร็วเป็นพิกเซล/วินาที
function drawAnnounce(el, c) {
  el._anim?.cancel(); el._anim = null;
  if (el._ro) { el._ro.disconnect(); el._ro = null; }
  if (!c.text) { el.hidden = true; el.textContent = ''; return; }
  const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || d));
  el.hidden = false; el.className = 'announce';
  el.style.background = /^#[0-9a-f]{6}$/i.test(c.bg || '') ? c.bg : '#fef3c7';
  el.style.color = /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : '#92400e';
  el.style.fontSize = num(c.size, 14, 10, 40) + 'px';
  el.style.fontWeight = c.bold ? '700' : '500';
  const still = c.marquee === false || matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.classList.toggle('still', still);
  el.innerHTML = '<span class="ann-t"></span>';
  const t = el.firstChild; t.textContent = c.text;
  if (still) return;
  const speed = num(c.speed, 60, 10, 400);
  const run = () => {
    el._anim?.cancel();
    const W = el.clientWidth, w = t.offsetWidth; if (!W || !w) return;
    const x0 = Math.max(0, Math.round((W - w) / 2)), hold = 2500;
    const t1 = (x0 + w) / speed * 1000, t2 = (W - x0) / speed * 1000, total = hold + t1 + t2;
    const f = (x, o) => ({ transform: `translateX(${x}px)`, offset: o });
    el._anim = t.animate([f(x0, 0), f(x0, hold / total), f(-w, (hold + t1) / total), f(W, (hold + t1) / total), f(x0, 1)], { duration: total, iterations: Infinity, easing: 'linear' });
  };
  run();
  if (window.ResizeObserver) { let first = true; el._ro = new ResizeObserver(() => { if (first) { first = false; return; } run(); }); el._ro.observe(el); }
}
