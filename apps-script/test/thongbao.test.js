// ĐT 3.3 — kiểm trung tâm thông báo (tab ThongBao): sự kiện Code.gs tự sinh + pc.thongBao + ai thấy gì. Chạy: node apps-script/test/thongbao.test.js
'use strict';
const assert = require('assert'), crypto = require('crypto');
const { load } = require('./gas-mock');
const eq = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m);
const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const PC = 'pc-token-0123456789abcdef';
const G = load({ PC_TOKEN: PC, APP_TOKEN: 'app-token-chung-0123' });
const pc = (action, extra) => { const r = G.__post(Object.assign({ action, token: PC }, extra || {})); assert.ok(r.ok, action + ': ' + r.error); return r; };
const dt = (user, pw) => { const r = G.__post({ action: 'thongBao', token: pw, nguoiDung: user }); assert.ok(r.ok, r.error); return r.items; };
G.pqWrite_([
  { tokenHash: sha('qt-pass-1'), ten: 'qt', tenHienThi: 'QT', quyen: 'quantri', kho: '', trangThai: 'Bật', capNhat: '', maTruyCap: '', pcModules: '', email: '' },
  { tokenHash: sha('ql-pass-1'), ten: 'ql', tenHienThi: 'QL', quyen: 'quanly', kho: 'LX,M02', trangThai: 'Bật', capNhat: '', maTruyCap: '', pcModules: '', email: '' },
  { tokenHash: sha('nv-pass-1'), ten: 'nv', tenHienThi: 'NV', quyen: 'xuat', kho: 'M01,M02', trangThai: 'Bật', capNhat: '', maTruyCap: '', pcModules: '', email: '' },
]);
const today = G.tbHomNay_(), d = (n) => { const x = new Date(Date.now() + n * 864e5); return x.toISOString().slice(0, 10); };
const LXC = ['id', 'loai', 'ngay', 'trangThai', 'lsx', 'khach', 'thiTruong', 'matHang', 'size', 'tonKien', 'kg', 'chiTiet', 'canXuat', 'doLuc', 'cont'];
const lx = (id, ngay, lsx, doLuc, cont, loai) => [id, loai || 'xuat', ngay, 'plan', lsx, 'Khách A', '', '', '', '', '', '', '', doLuc || '', cont || ''];

// 1) lần đầu ghi lịch xuất → không báo (tránh báo cả trăm lịch)
pc('pc.writeTable', { name: G.TAB.LX, columns: LXC, rows: [lx('a', d(1), 'LSX1'), lx('b', d(2), 'LSX2')] });
assert.strictEqual(G.tbDoc_().length, 0);
// 2) lịch mới + đổi ngày / giờ / cont; lịch mới ngày đã qua không báo
pc('pc.writeTable', { name: G.TAB.LX, columns: LXC, rows: [lx('a', d(3), 'LSX1', '08:00', 'TCLU123'), lx('b', d(2), 'LSX2'), lx('c', d(1), 'LSX3', '', '', 'nhap'), lx('z', d(-3), 'LSXcu')] });
let tb = G.tbDoc_();
eq(tb.map((x) => x.tieuDe), ['Đổi lịch xuất: LSX1 · Khách A', 'Lịch nhập mới: LSX3 · Khách A']);
assert.ok(/ngày .* → .*giờ đóng — → 08:00 · cont — → TCLU123/.test(tb[0].noiDung), tb[0].noiDung);
// ghi lại y hệt → không báo trùng
pc('pc.writeTable', { name: G.TAB.LX, columns: LXC, rows: [lx('a', d(3), 'LSX1', '08:00', 'TCLU123'), lx('b', d(2), 'LSX2'), lx('c', d(1), 'LSX3', '', '', 'nhap')] });
assert.strictEqual(G.tbDoc_().length, 2);

// 3) tồn mới: 1 dòng / kho, gộp trong 30 phút
pc('pc.writeTable', { name: G.TAB.M01, columns: ['Mã hàng'], rows: [['A'], ['B']] });
pc('pc.writeTable', { name: G.TAB.M01, columns: ['Mã hàng'], rows: [['A'], ['B'], ['C']] });
pc('pc.writeTable', { name: G.TAB.M02, columns: ['Mã hàng'], rows: [['A']] });
tb = G.tbDoc_().filter((x) => x.loai === 'ton');
eq(tb.map((x) => x.tieuDe), ['Tồn kho An An vừa cập nhật', 'Tồn kho gửi vừa cập nhật']);
assert.ok(/^3 dòng/.test(tb[0].noiDung));

// 4) phiếu: PC đánh dấu Đã xử lý / Lỗi → báo người tạo; điện thoại tự hủy → không
G.__sheets[G.TAB.PX] || G.ss_().insertSheet(G.TAB.PX);
const px = G.ss_().getSheetByName(G.TAB.PX);
px.getRange(1, 1, 4, G.PX_HEADERS.length).setValues([G.PX_HEADERS,
  ['p1', 'PX-001', '', 'Chưa xử lý', 'NV', '', '', 'M02', '', 'nv'],
  ['p2', 'PX-002', '', 'Chưa xử lý', 'NV', '', '', 'M02', '', 'nv'],
  ['p3', 'PX-003', '', 'Chưa xử lý', 'NV', '', '', 'M02', '', 'nv']]);
pc('pc.markRows', { name: G.TAB.PX, updates: [{ rowNumber: 2, id: 'p1', values: { trangThai: 'Đã xử lý', xuLyLuc: 'x' } }, { rowNumber: 3, id: 'p2', values: { trangThai: 'Lỗi - không có dòng hàng' } }, { rowNumber: 4, id: 'p3', values: { trangThai: G.HUY } }]});
tb = G.tbDoc_().filter((x) => x.loai === 'phieu');
eq(tb.map((x) => x.tieuDe), ['Phiếu PX-001: PC đã nhận và xử lý', 'Phiếu PX-002 bị PC từ chối']);
assert.strictEqual(tb[1].noiDung, 'không có dòng hàng'); assert.strictEqual(tb[0].nguoiNhan, 'nv');

// 5) pc.thongBao: chỉ nhận xe / troly, mỗi khóa 1 lần
let r = pc('pc.thongBao', { items: [
  { loai: 'xe', tieuDe: 'Thư Thông tin xe: LSX1', noiDung: 'Xe 51C', mo: 'lxEmail', khoa: 'xe|m1' },
  { loai: 'troly', tieuDe: 'Trợ lý: tồn âm', khoa: 'troly|x|2026-12-15' },
  { loai: 'lx', tieuDe: 'giả', khoa: 'gia' }] });
assert.strictEqual(r.them, 2);
assert.strictEqual(pc('pc.thongBao', { items: [{ loai: 'xe', tieuDe: 'Thư Thông tin xe: LSX1', khoa: 'xe|m1' }] }).them, 0);

// 6) ai thấy gì
const ten = (items) => items.map((x) => x.loai + ':' + x.tieuDe.slice(0, 12)).sort();
const nv = dt('nv', 'nv-pass-1'), ql = dt('ql', 'ql-pass-1'), qt = dt('qt', 'qt-pass-1');
eq(nv.map((x) => x.loai).sort(), ['phieu', 'phieu', 'ton', 'ton'], 'NV: phiếu của mình + tồn kho M01/M02, không lịch (không có kho LX), không xe / Trợ lý');
eq(ql.map((x) => x.loai).sort(), ['lx', 'lx', 'ton', 'xe'], 'QL: lịch + tồn M02 + thư xe');
assert.ok(qt.some((x) => x.loai === 'troly') && qt.some((x) => x.loai === 'xe') && !qt.some((x) => x.loai === 'phieu'), ten(qt).join());
assert.ok(nv[0].luc >= nv[nv.length - 1].luc, 'mới nhất trước');
assert.strictEqual(G.__post({ action: 'pc.thongBao', token: 'sai', items: [] }).ok, false);

// 7) giữ 30 ngày
const sh = G.ss_().getSheetByName('ThongBao');
sh.getRange(2, 2).setValues([['2020-01-01T00:00:00.000Z']]);
const n = G.tbDoc_().length;
pc('pc.thongBao', { items: [{ loai: 'troly', tieuDe: 'mới', khoa: 'troly|y' }] });
assert.strictEqual(G.tbDoc_().length, n, 'dòng quá 30 ngày bị dọn, thêm 1 dòng mới');
console.log('thongbao.test.js: đạt');

// 8) pc.nhatKyTk: PC đọc nhật ký tài khoản sau mốc
G.tkGhiNhatKy_({ ten: 'qt' }, 'Tạo tài khoản', 'nv9', 'Nhân viên');
let nk = pc('pc.nhatKyTk', { sau: '' }).rows;
assert.strictEqual(nk.length, 1); assert.strictEqual(nk[0].viec, 'Tạo tài khoản'); assert.strictEqual(nk[0].nguoi, 'Điện thoại · qt');
assert.strictEqual(pc('pc.nhatKyTk', { sau: nk[0].luc }).rows.length, 0);
console.log('pc.nhatKyTk: đạt');
