// Số bản Code.gs phải khớp ở 4 chỗ: ghi chú đầu file, BAN_CODE_GS, dòng HẾT FILE, trang /exec. Chạy: node apps-script/test/phienban.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { load } = require('./gas-mock');
const s = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
const G = load({});
const ban = G.BAN_CODE_GS;
assert.ok(/^DT-\d+\.\d+$/.test(ban), 'BAN_CODE_GS: ' + ban);
const dau = s.split('\n').slice(0, 3).join('\n').match(/PHIÊN BẢN: (\S+)\s+NGÀY: (\d\d\/\d\d\/\d{4})/);
assert.ok(dau, 'Thiếu dòng PHIÊN BẢN · NGÀY ở đầu file');
assert.strictEqual(dau[1], ban, 'PHIÊN BẢN đầu file khác BAN_CODE_GS');
const cuoi = s.trimEnd().split('\n').pop().match(/HẾT FILE Code\.gs · (\S+)/);
assert.ok(cuoi, 'Dòng cuối phải là HẾT FILE');
assert.strictEqual(cuoi[1], ban, 'Dòng HẾT FILE khác BAN_CODE_GS');
assert.ok(s.includes('banCodeGs: BAN_CODE_GS'), 'Trang /exec phải trả BAN_CODE_GS');
console.log('phienban: OK ' + ban);
