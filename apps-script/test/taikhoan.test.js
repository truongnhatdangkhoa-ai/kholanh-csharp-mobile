// ĐT 3.2 — kiểm lệnh tk.* (tạo / sửa tài khoản dùng chung PC + điện thoại ngay trên điện thoại). Chạy: node apps-script/test/taikhoan.test.js
'use strict';
const assert = require('assert'), crypto = require('crypto');
const { load } = require('./gas-mock');

const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const pcHash = (pw) => { // như AuthService.Hash của PC (base64), rồi ToRow đổi sang "h:hex"
  const salt = crypto.randomBytes(16), h = crypto.pbkdf2Sync(pw, salt, 100000, 32, 'sha256');
  return { mat_khau_bam: 'h:' + h.toString('hex'), muoi: 'h:' + salt.toString('hex') };
};
const pcVerify = (pw, row) => {
  const salt = Buffer.from(String(row.muoi).slice(2), 'hex'), want = String(row.mat_khau_bam).slice(2);
  return String(row.muoi).startsWith('h:') && crypto.pbkdf2Sync(pw, salt, 100000, 32, 'sha256').toString('hex') === want;
};

const G = load({ TK_MA_DOC: 'docdocdocdocdocdoc1234', PC_TOKEN: 'pc-token-0123456789abcdef', APP_TOKEN: 'app-token-chung-0123' });
const pc = (action, extra) => G.__post(Object.assign({ action, token: 'docdocdocdocdocdoc1234' }, extra || {}));
const dt = (user, pw, action, extra) => G.__post(Object.assign({ action, token: pw, nguoiDung: user }, extra || {}));
const tkRows = () => pc('list').users;
const pq = () => G.pqRead_();

// --- dữ liệu ban đầu: PC đã đẩy 3 tài khoản lên TaiKhoan + PhanQuyen
assert.ok(pc('save', { user: Object.assign({ username: 'admin', ho_ten: 'Quản trị', vai_tro: 'admin', dang_dung: '1', quyen: '' }, pcHash('admin123')) }).ok);
assert.ok(pc('save', { user: Object.assign({ username: 'qt1', ho_ten: 'Quản trị kho', vai_tro: 'manager', dang_dung: '1', quyen: '' }, pcHash('qtpass1')) }).ok);
assert.ok(pc('save', { user: Object.assign({ username: 'xem1', ho_ten: 'Người xem', vai_tro: 'staff', dang_dung: '1', quyen: '' }, pcHash('xempass')) }).ok);
G.pqWrite_([
  { tokenHash: sha('qtpass1'), ten: 'qt1', tenHienThi: 'Quản trị kho', quyen: 'quantri', kho: 'M01,M02', trangThai: 'Bật', capNhat: '2026-12-10T08:00:00', maTruyCap: '', pcModules: '', email: '' },
  { tokenHash: sha('xempass'), ten: 'xem1', tenHienThi: 'Người xem', quyen: 'xem', kho: 'M01', trangThai: 'Bật', capNhat: '2026-12-10T08:00:00', maTruyCap: '', pcModules: '', email: '' },
  { tokenHash: sha('rieng-dt-1'), ten: 'riengdt', tenHienThi: 'Chỉ ĐT', quyen: 'xuat', kho: 'M02', trangThai: 'Bật', capNhat: '', maTruyCap: 'rieng-dt-1', pcModules: '', email: '' },
]);

// 1) quyền: cấp 1 bị chặn, Quản trị điện thoại được
let r = dt('xem1', 'xempass', 'tk.list');
assert.strictEqual(r.ok, false); assert.strictEqual(r.code, 'FORBIDDEN');
r = dt('qt1', 'qtpass1', 'toi'); assert.ok(r.ok && r.user.canTk, 'toi phải báo canTk cho Quản trị');
assert.strictEqual(dt('xem1', 'xempass', 'toi').user.canTk, false);
r = dt('qt1', 'qtpass1', 'tk.list');
assert.ok(r.ok, r.error);
assert.deepStrictEqual(r.users.map((u) => u.ten).sort(), ['admin', 'qt1', 'xem1']);
assert.ok(r.users.find((u) => u.ten === 'admin').khongSua, 'admin chỉ sửa trên PC');
assert.strictEqual(r.users.find((u) => u.ten === 'xem1').khongSua, '');
assert.deepStrictEqual(r.chiDt.map((u) => u.ten), ['riengdt']);
assert.strictEqual(r.items.length, 97, 'không phải Quản trị PC: ẩn 8 quyền nhạy cảm');
assert.ok(!r.items.some((i) => i[4]) && !('khoiphuc' in r.macDinh.manager));
assert.strictEqual(r.macDinh.staff.m1, 'xuat'); assert.strictEqual(r.macDinh.manager.m1, 'sua');

// 2) tạo tài khoản mới → đăng nhập được cả PC (pcDangNhap, PBKDF2) lẫn điện thoại
const moi = { ten: 'nv01', hoTen: 'Nhân viên Một', vaiTro: 'staff', dangDung: true, quyen: null, matKhau: 'abc123', dt: { bat: true, quyen: 'xuat', kho: ['M01', 'M02', 'XXX'] } };
r = dt('qt1', 'qtpass1', 'tk.luu', { u: moi, moi: true });
assert.ok(r.ok, r.error);
let row = tkRows().find((u) => u.username === 'nv01');
assert.ok(row && pcVerify('abc123', row), 'mã băm PBKDF2 phải khớp cách PC kiểm');
assert.strictEqual(row.vai_tro, 'staff'); assert.strictEqual(row.dang_dung, '1'); assert.strictEqual(row.quyen, '');
assert.ok(/Điện thoại · qt1/.test(row.cap_nhat_boi));
let p = pq().find((x) => x.ten === 'nv01');
assert.strictEqual(p.tokenHash, sha('abc123')); assert.strictEqual(p.maTruyCap, '', 'không lưu mật khẩu dạng chữ');
assert.strictEqual(p.kho, 'M01,M02'); assert.strictEqual(p.quyen, 'xuat'); assert.strictEqual(p.trangThai, 'Bật');
r = G.dnPost_({ ten: 'nv01', matKhau: 'abc123' }, G.PropertiesService.getScriptProperties());
assert.ok(r.ok, 'máy PC mới đăng nhập được bằng tài khoản tạo trên điện thoại: ' + r.error);
r = dt('nv01', 'abc123', 'toi'); assert.ok(r.ok && r.user.vaiTro === 'xuat');

// 3) các trường hợp bị chặn
const err = (res, re) => { assert.strictEqual(res.ok, false); assert.ok(re.test(res.error), res.error); };
err(dt('qt1', 'qtpass1', 'tk.luu', { u: moi, moi: true }), /đã có/);
err(dt('qt1', 'qtpass1', 'tk.luu', { u: Object.assign({}, moi, { ten: 'riengdt' }), moi: true }), /riêng điện thoại/);
err(dt('qt1', 'qtpass1', 'tk.luu', { u: Object.assign({}, moi, { ten: 'nv02', vaiTro: 'admin' }), moi: true }), /Quản trị PC/);
err(dt('qt1', 'qtpass1', 'tk.luu', { u: Object.assign({}, moi, { ten: 'nv02', dt: { bat: true, quyen: 'quantri', kho: [] } }), moi: true }), /admin/);
err(dt('qt1', 'qtpass1', 'tk.luu', { u: Object.assign({}, moi, { ten: 'nv02', matKhau: '123' }), moi: true }), /6 ký tự/);
err(dt('qt1', 'qtpass1', 'tk.luu', { u: Object.assign({}, moi, { ten: 'nv02', matKhau: 'xempass' }), moi: true }), /trùng/);
err(dt('qt1', 'qtpass1', 'tk.luu', { u: Object.assign({}, moi, { ten: 'a b' }), moi: true }), /Tên đăng nhập/);
err(dt('qt1', 'qtpass1', 'tk.luu', { u: { ten: 'admin', hoTen: 'x', vaiTro: 'staff' } }), /admin/);
err(dt('qt1', 'qtpass1', 'tk.xoa', { ten: 'qt1' }), /chính mình/);
assert.ok(!tkRows().some((u) => u.username === 'nv02'), 'lỗi thì không ghi gì');

// 4) sửa: quyền PC riêng (bỏ mục lạ / mức sai), khóa → điện thoại Tắt
r = dt('qt1', 'qtpass1', 'tk.luu', { u: { ten: 'NV01', hoTen: 'Nhân viên 1', vaiTro: 'manager', dangDung: false, quyen: { m1: 'sua', m21: 'xem', la: 'sua', lx: 'xem' }, dt: { bat: true, quyen: 'quanly', kho: ['M01'] } } });
assert.ok(r.ok, r.error);
row = tkRows().find((u) => u.username === 'nv01');
assert.deepStrictEqual(G.tkBoNhay_(JSON.parse(row.quyen)), { lx: 'xem', m1: 'sua' });
assert.strictEqual(row.dang_dung, '0'); assert.strictEqual(row.vai_tro, 'manager'); assert.ok(pcVerify('abc123', row), 'sửa không đổi mật khẩu');
p = pq().find((x) => x.ten === 'nv01'); assert.strictEqual(p.trangThai, 'Tắt'); assert.strictEqual(p.tokenHash, sha('abc123'));
assert.strictEqual(dt('nv01', 'abc123', 'toi').ok, false, 'tài khoản khóa không vào được điện thoại');
assert.strictEqual(G.dnPost_({ ten: 'nv01', matKhau: 'abc123' }, G.PropertiesService.getScriptProperties()).ok, false);
r = dt('qt1', 'qtpass1', 'tk.luu', { u: { ten: 'nv01', hoTen: 'Nhân viên 1', vaiTro: 'manager', dangDung: true, quyen: null, dt: { bat: true, quyen: 'quanly', kho: ['M01'] } } });
assert.ok(r.ok); assert.strictEqual(tkRows().find((u) => u.username === 'nv01').quyen, '', 'quyen null = theo vai trò');

// 5) đặt lại mật khẩu
r = dt('qt1', 'qtpass1', 'tk.matKhau', { ten: 'nv01', matKhau: 'moi456' });
assert.ok(r.ok, r.error);
assert.ok(pcVerify('moi456', tkRows().find((u) => u.username === 'nv01')));
assert.ok(dt('nv01', 'moi456', 'toi').ok); assert.strictEqual(dt('nv01', 'abc123', 'toi').ok, false);
err(dt('qt1', 'qtpass1', 'tk.matKhau', { ten: 'admin', matKhau: 'zzzzzz' }), /admin/);

// 6) tự đổi mật khẩu (doiMa) của tài khoản dùng chung → đổi cả PC; được 6 ký tự
r = dt('nv01', 'moi456', 'doiMa', { matKhauMoi: 'tuDoi7' });
assert.ok(r.ok && r.chung, r.error);
assert.ok(pcVerify('tuDoi7', tkRows().find((u) => u.username === 'nv01')));
assert.ok(dt('nv01', 'tuDoi7', 'toi').ok);
// tài khoản riêng điện thoại vẫn theo luật cũ (8 ký tự, lưu maTruyCap)
err(dt('riengdt', 'rieng-dt-1', 'doiMa', { matKhauMoi: 'ngan12' }), /8–64/);

// 7) xóa
r = dt('qt1', 'qtpass1', 'tk.xoa', { ten: 'nv01' });
assert.ok(r.ok, r.error);
assert.ok(!tkRows().some((u) => u.username === 'nv01')); assert.ok(!pq().some((x) => x.ten === 'nv01'));
assert.ok(tkRows().some((u) => u.username === 'xem1'), 'không xóa nhầm dòng khác');

// 8) nhật ký
const nk = G.__sheets.NhatKyTaiKhoan._data();
assert.deepStrictEqual(nk.slice(1).map((x) => x[2]), ['Tạo tài khoản', 'Sửa tài khoản', 'Sửa tài khoản', 'Đặt lại mật khẩu', 'Tự đổi mật khẩu', 'Xóa tài khoản']);
assert.ok(nk.every((x) => !/abc123|moi456|tuDoi7/.test(x.join(' '))), 'nhật ký không có mật khẩu');

// 9) mã chung APP_TOKEN (cấp 5) cấp được Quản trị điện thoại
r = G.__post({ action: 'tk.luu', token: 'app-token-chung-0123', u: Object.assign({}, moi, { ten: 'qt2', matKhau: 'qt2pass', dt: { bat: true, quyen: 'quantri', kho: [] } }), moi: true });
assert.ok(r.ok, r.error); assert.strictEqual(pq().find((x) => x.ten === 'qt2').kho.split(',').length, G.ALL_KHO.length);

// 10) ĐT 3.7: quyền nhạy cảm + không tự nâng quyền. qt1 = Quản trị điện thoại nhưng ở PC là Quản lý
const APP = 'app-token-chung-0123', quyenOf = (t) => { const q = tkRows().find((u) => u.username === t).quyen; return q ? JSON.parse(q) : null; };
r = G.__post({ action: 'tk.list', token: APP }); assert.strictEqual(r.items.length, 105, 'Quản trị thấy đủ');
const qt = (u, moi) => dt('qt1', 'qtpass1', 'tk.luu', { u: Object.assign({ hoTen: 'X', vaiTro: 'manager', dangDung: true, quyen: null, dt: { bat: true, quyen: 'quanly', kho: ['M01'] } }, u), moi });
const def = G.tkMacDinh_('manager');
err(qt({ ten: 'qt1', quyen: Object.assign({}, def, { m1: 'xem' }), dt: { bat: true, quyen: 'quantri', kho: ['M01'] } }), /tự đổi quyền/);
r = qt({ ten: 'qt1', hoTen: 'Đổi tên', quyen: Object.assign({}, def, { khoiphuc: 'sua', taikhoan: 'sua' }), dt: { bat: true, quyen: 'quantri', kho: ['M01'] } });
assert.ok(r.ok, r.error); assert.ok(!(quyenOf('qt1') || {}).khoiphuc, 'không tự lấy được quyền khôi phục');
r = qt({ ten: 'nv10', matKhau: 'nv10pass', quyen: { m1: 'sua', xoahet: 'sua' } }, true); assert.ok(r.ok, r.error);
assert.strictEqual(quyenOf('nv10').xoahet, '', 'quyền nhạy cảm gửi lên bị bỏ'); assert.strictEqual(quyenOf('nv10').m1, 'sua');
// Quản trị cấp quyền xóa → qt1 sửa mục khác không làm mất, kể cả khi chuyển về «theo vai trò»; không đặt lại được mật khẩu
r = G.__post({ action: 'tk.luu', token: APP, u: { ten: 'nv10', hoTen: 'X', vaiTro: 'manager', dangDung: true, quyen: Object.assign({}, def, { xoahet: 'sua' }), dt: { bat: true, quyen: 'quanly', kho: ['M01'] } } });
assert.ok(r.ok, r.error);
r = qt({ ten: 'nv10', quyen: { m1: 'xem' } }); assert.ok(r.ok, r.error); assert.strictEqual(quyenOf('nv10').xoahet, 'sua'); assert.strictEqual(quyenOf('nv10').m1, 'xem');
assert.ok(!('xoahet' in r.users.find((u) => u.ten === 'nv10').quyen), 'không lộ quyền nhạy cảm');
r = qt({ ten: 'nv10' }); assert.ok(r.ok, r.error); assert.strictEqual(quyenOf('nv10').xoahet, 'sua');
err(dt('qt1', 'qtpass1', 'tk.matKhau', { ten: 'nv10', matKhau: 'chiem99' }), /cao hơn/);
err(qt({ ten: 'nv10', matKhau: 'chiem99' }), /cao hơn/);
err(qt({ ten: 'nv10', email: 'ke@gian.com' }), /cao hơn/);
// hạ quyền PC của qt1 → không cấp được mức cao hơn mình
r = G.__post({ action: 'tk.luu', token: APP, u: { ten: 'qt1', hoTen: 'Q', vaiTro: 'manager', dangDung: true, quyen: Object.assign({}, def, { m24cc: 'xem' }), dt: { bat: true, quyen: 'quantri', kho: ['M01'] } } });
assert.ok(r.ok, r.error);
err(qt({ ten: 'nv11', matKhau: 'nv11pass' }, true), /Chấm công/);
assert.ok(!tkRows().some((u) => u.username === 'nv11'));
r = qt({ ten: 'nv11', matKhau: 'nv11pass', quyen: Object.assign({}, def, { m24cc: 'xem' }) }, true); assert.ok(r.ok, r.error);

// 11) DT-3.8: việc bên trong màn hình — thiếu khóa thì theo vai trò (không ai mất quyền), chỉ có hiệu lực khi màn hình ở mức cao nhất
const hl = G.tkHieuLuc_;
assert.strictEqual(hl('manager', { m7: 'sua' })['m7.nap'], 'sua'); assert.strictEqual(hl('manager', { m7: 'sua', 'm7.nap': '' })['m7.nap'], '');
assert.strictEqual(hl('manager', { m7: 'xem', 'm7.nap': 'sua' })['m7.nap'], '');
assert.strictEqual(hl('staff', { lx: 'sua' })['lx.xe'], ''); assert.strictEqual(hl('manager', { lx: 'sua' })['lx.xe'], 'sua');
assert.strictEqual(hl('manager', { napgoc: 'xem' })['napgoc.xoa'], ''); assert.strictEqual(hl('manager', { napgoc: 'xem', 'napgoc.xoa': 'sua' })['napgoc.xoa'], 'sua');
assert.strictEqual(hl('admin', null)['napgoc.xoa'], 'sua');
// người cấp bị bỏ tích «Xóa phiếu» thì không cấp việc đó cho người khác
r = G.__post({ action: 'tk.luu', token: APP, u: { ten: 'qt1', hoTen: 'Q', vaiTro: 'manager', dangDung: true, quyen: Object.assign({}, def, { 'm7.xoa': '' }), dt: { bat: true, quyen: 'quantri', kho: ['M01'] } } });
assert.ok(r.ok, r.error);
err(qt({ ten: 'nv12', matKhau: 'nv12pass' }, true), /Xóa, hủy trừ/);
r = qt({ ten: 'nv12', matKhau: 'nv12pass', quyen: Object.assign({}, def, { 'm7.xoa': '' }) }, true); assert.ok(r.ok, r.error);
assert.strictEqual(quyenOf('nv12')['m7.xoa'], '');

// màn hình chưa có trong bảng quyền riêng → danh sách trả mức đang có hiệu lực, không phải mặc định vai trò
assert.deepStrictEqual([G.tkDuKhoa_({ m1: 'sua' }).m2, G.tkDuKhoa_({ m1: 'sua' }).m9vt, G.tkDuKhoa_(null)], ['', 'xem', null]);

// 12) DT-3.9: tắt riêng xuất file ở Full — thiếu khóa thì vẫn được xuất; người không được xuất thì không cấp quyền xuất cho người khác
assert.strictEqual(hl('manager', { m7: 'sua' })['m7.file'], 'sua'); assert.strictEqual(hl('manager', { m7: 'sua', 'm7.file': '' })['m7.file'], '');
r = G.__post({ action: 'tk.luu', token: APP, u: { ten: 'qt1', hoTen: 'Q', vaiTro: 'manager', dangDung: true, quyen: Object.assign({}, def, { 'm7.file': '' }), dt: { bat: true, quyen: 'quantri', kho: ['M01'] } } });
assert.ok(r.ok, r.error);
err(qt({ ten: 'nv13', matKhau: 'nv13pass', quyen: Object.assign({}, def, { m7: 'xuat' }) }, true), /Tồn vị trí · Xuất file/);
r = qt({ ten: 'nv13', matKhau: 'nv13pass', quyen: Object.assign({}, def, { m7: 'xem' }) }, true); assert.ok(r.ok, r.error);

console.log('taikhoan.test.js: đạt');
