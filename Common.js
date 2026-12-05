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
  if (error) { alert('เกิดข้อผิดพลาด: ' + error.message); throw error; }
  return data;
}
