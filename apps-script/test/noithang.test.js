// ĐT 3.4 — kiểm pc.themPhieu (phiếu điện thoại gửi THẲNG máy chủ PC 1.434, PC chép lên Sheet). Chạy: node apps-script/test/noithang.test.js
'use strict';
const assert = require('assert');
const { load } = require('./gas-mock');
const PC = 'pc-token-0123456789abcdef';
const G = load({ PC_TOKEN: PC, APP_TOKEN: 'app-token-chung-0123' });
const pc = (action, extra) => G.__post(Object.assign({ action, token: PC }, extra || {}));
const phieu = { id: 'dt_noithang01', maPhieu: 'PX-0001', ngayTao: '2026-12-16T02:00:00.000Z', nguoiTao: 'KHO1', ghiChu: 'gc', module: 'M02', lsxXuat: '', nguoiDung: 'kho1' };
const items = [{ phieuId: 'x', maHang: 'G1', tenHang: 'Tôm', phieuNhap: 'PN1', soLo: 'LO1', size: 'NL85', soKien: 10, soLuongXuat: 3 }];

// 1) phiếu mới → dòng hàng + đầu phiếu «Đã xử lý»
let r = pc('pc.themPhieu', { phieu, items, xuLyLuc: '2026-12-16T02:00:01.000Z' });
assert.ok(r.ok, r.error); assert.ok(!r.existed);
const px = G.readTab_(G.TAB.PX), pxi = G.readTab_(G.TAB.PXI);
assert.strictEqual(px.rows.length, 1);
const h = px.headers, row = px.rows[0];
assert.strictEqual(row[h.indexOf('trangThai')], 'Đã xử lý');
assert.strictEqual(row[h.indexOf('xuLyLuc')], '2026-12-16T02:00:01.000Z');
assert.strictEqual(row[h.indexOf('nguoiDung')], 'kho1');
assert.strictEqual(pxi.rows.length, 1);
assert.strictEqual(pxi.rows[0][pxi.headers.indexOf('phieuId')], 'dt_noithang01');
assert.strictEqual(pxi.rows[0][pxi.headers.indexOf('soLuongXuat')], 3);

// 2) gửi lại cùng phiếu → không thêm dòng
r = pc('pc.themPhieu', { phieu, items });
assert.ok(r.ok && r.existed);
assert.strictEqual(G.readTab_(G.TAB.PX).rows.length, 1);
assert.strictEqual(G.readTab_(G.TAB.PXI).rows.length, 1);

// 3) phiếu điện thoại đã gửi qua Sheet (Chưa xử lý) mà PC đã nhận nối thẳng → chỉ đánh dấu Đã xử lý
const sh = G.ss_().getSheetByName(G.TAB.PX);
sh.getRange(3, 1, 1, G.PX_HEADERS.length).setValues([['dt_quasheet01', 'PX-0002', '', 'Chưa xử lý', 'KHO1', '', '', 'M02', '', 'kho1']]);
r = pc('pc.themPhieu', { phieu: Object.assign({}, phieu, { id: 'dt_quasheet01' }), items, xuLyLuc: 'X' });
assert.ok(r.existed);
const p2 = G.readTab_(G.TAB.PX).rows[1];
assert.strictEqual(p2[h.indexOf('trangThai')], 'Đã xử lý'); assert.strictEqual(p2[h.indexOf('xuLyLuc')], 'X');

// 4) chặn: sai mã PC, id lạ, không dòng hàng
assert.strictEqual(pc('pc.themPhieu', { token: 'sai', phieu, items }).ok, false);
assert.ok(/không hợp lệ/.test(pc('pc.themPhieu', { phieu: Object.assign({}, phieu, { id: 'abc' }), items }).error));
assert.ok(/chưa có dòng/.test(pc('pc.themPhieu', { phieu, items: [] }).error));
// điện thoại (không phải PC) không gọi được
assert.strictEqual(G.__post({ action: 'pc.themPhieu', token: 'app-token-chung-0123', phieu, items }).ok, false);
console.log('noithang.test.js: OK');
