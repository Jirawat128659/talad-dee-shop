const db = supabase.createClient(
  'https://wtpyalkegwissiwctqqu.supabase.co',
  'sb_publishable_cncot7dgLP_j1_QDb9QRAg_U5W9JiDh' // คีย์สาธารณะ ใส่ในหน้าเว็บได้
);
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const baht = (n) => '฿' + Number(n).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const STATUS = { pending_payment: 'รอชำระเงิน', verifying: 'รอตรวจสลิป', paid: 'ชำระแล้ว', shipped: 'จัดส่งแล้ว', completed: 'สำเร็จ', cancelled: 'ยกเลิก' };
const login = () => db.auth.signInWithOAuth({ provider: 'custom:line', options: { redirectTo: location.origin + location.pathname } });
const logout = async () => { await db.auth.signOut(); location.reload(); };
function check({ data, error }) {
  if (error) { toast('เกิดข้อผิดพลาด: ' + error.message, true); throw error; }
  return data;
}
function toast(message, bad) {
  let box = $('#toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); }
  ($('dialog[open]') || document.body).append(box); // ให้เห็นเหนือหน้าต่าง modal
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = message;
  box.append(t);
  setTimeout(() => t.remove(), 3000);
}
function modal(html) {
  const d = $('#modal');
  d.innerHTML = '<div class="row"><span></span><button type="button" class="alt" data-close aria-label="ปิด">✕</button></div>' + html;
  if (!d.open) d.showModal();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]') || e.target.id === 'modal') $('#modal').close();
  document.querySelectorAll('.dropdown[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; });
});
