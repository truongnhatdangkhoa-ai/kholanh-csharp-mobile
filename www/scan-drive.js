// scan-drive.js — ĐT 2.8: gửi tài liệu Scan về máy tính qua GOOGLE DRIVE CÁ NHÂN của bạn (thư mục KhoLanh_Scan).
// Ghép 1 lần: trên PC (Scan tài liệu › Nhận từ điện thoại › Hiện mã ghép) hiện mã QR "KLSCAN1:…" — quét bằng điện thoại.
// Mã chứa: Client OAuth + refresh token (CÙNG tài khoản Google đã đăng nhập trên PC) + mã thư mục Drive. Chỉ lưu trong máy này (localStorage),
// KHÔNG đi qua Google Sheet / Apps Script. Quyền chỉ là drive.file (chỉ thấy file do chính app Kho Lạnh tạo). Hủy ghép = xóa khỏi máy này.
(function () {
  'use strict';
  const LS = 'klscan_pair', TOKEN_URL = 'https://oauth2.googleapis.com/token', UP = 'https://www.googleapis.com/upload/drive/v3/files';
  let tok = { v: '', exp: 0 };
  const get = () => { try { const o = JSON.parse(localStorage.getItem(LS) || 'null'); return o && o.r && o.c && o.f ? o : null; } catch (e) { return null; } };
  function parse(text) {
    const t = String(text || '').trim(), m = /^KLSCAN1:([A-Za-z0-9_\-]+)/.exec(t);
    if (!m) throw new Error('Đây không phải mã ghép Scan của Kho Lạnh (phải bắt đầu bằng KLSCAN1:).');
    let b = m[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
    let o; try { o = JSON.parse(decodeURIComponent(escape(atob(b)))); } catch (e) { throw new Error('Mã ghép bị hỏng — tạo lại mã trên PC.'); }
    if (!o || !o.c || !o.r || !o.f) throw new Error('Mã ghép thiếu thông tin — tạo lại mã trên PC.');
    return { c: o.c, s: o.s || '', r: o.r, f: o.f, e: o.e || '' };
  }
  function pairFromCode(text) { const o = parse(text); localStorage.setItem(LS, JSON.stringify(o)); tok = { v: '', exp: 0 }; return o; }
  function unpair() { try { localStorage.removeItem(LS); } catch (e) { /* bỏ qua */ } tok = { v: '', exp: 0 }; }
  async function access() {
    const p = get(); if (!p) throw new Error('Chưa ghép với máy tính.');
    if (tok.v && Date.now() < tok.exp - 60000) return tok.v;
    const body = new URLSearchParams({ client_id: p.c, refresh_token: p.r, grant_type: 'refresh_token' }); if (p.s) body.set('client_secret', p.s);
    let r; try { r = await fetch(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body }); } catch (e) { throw new Error('Không có mạng để nối Google.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) {
      if (j && j.error === 'invalid_grant') throw new Error('Google đã hủy phiên đăng nhập trên PC — trên PC bấm "Hiện mã ghép" tạo mã mới rồi ghép lại.');
      throw new Error('Google từ chối đăng nhập' + (j && j.error_description ? ': ' + j.error_description : '.'));
    }
    tok = { v: j.access_token, exp: Date.now() + (j.expires_in || 3000) * 1000 };
    return tok.v;
  }
  async function uploadOne(a, f, p) {
    const mime = f.blob.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : /\.png$/i.test(f.name) ? 'image/png' : 'image/jpeg');
    const meta = JSON.stringify({ name: f.name, parents: [p.f] }), B = 'kls' + Date.now().toString(36);
    const body = new Blob(['--' + B + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + B + '\r\nContent-Type: ' + mime + '\r\n\r\n', f.blob, '\r\n--' + B + '--'], { type: 'multipart/related; boundary=' + B });
    let r; try { r = await fetch(UP + '?uploadType=multipart&fields=id', { method: 'POST', headers: { Authorization: 'Bearer ' + a, 'Content-Type': 'multipart/related; boundary=' + B }, body }); } catch (e) { throw new Error('Mất mạng khi gửi ' + f.name + '.'); }
    if (r.status === 404) throw new Error('Không thấy thư mục KhoLanh_Scan trên Drive (bị xóa?) — trên PC bấm "Hiện mã ghép" rồi ghép lại.');
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error('Drive báo lỗi ' + r.status + (j && j.error && j.error.message ? ': ' + j.error.message : '') + '.'); }
  }
  // files = [{ blob, name }] — gửi lần lượt, báo tiến độ qua onProg(k, n)
  async function send(files, onProg) {
    const p = get(); if (!p) throw new Error('Chưa ghép với máy tính.');
    const a = await access();
    for (let i = 0; i < files.length; i++) { if (onProg) onProg(i + 1, files.length); await uploadOne(a, files[i], p); }
    return files.length;
  }
  function pairByQr(onDone) {
    return new Promise((res, rej) => {
      const done = (text) => { try { const o = pairFromCode(text); if (onDone) onDone(o); res(o); } catch (e) { rej(e); } };
      if (window.KlQuet && window.KlQuet.open) window.KlQuet.open({ title: 'Quét mã ghép trên màn hình PC', mode: 'fill', onPick: (v) => done(v) });
      else { const t = window.prompt('Dán mã ghép (bắt đầu bằng KLSCAN1:)'); if (t) done(t); else rej(new Error('Đã hủy.')); }
    });
  }
  window.KLScanDrive = { get, paired: () => !!get(), email: () => (get() || {}).e || '', pairFromCode, pairByQr, unpair, send };
})();
