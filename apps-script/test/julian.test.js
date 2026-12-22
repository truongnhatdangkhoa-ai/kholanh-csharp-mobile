// Kiểm www/julian.js (cùng ca với tests/KhoLanh.Core.Tests/Julian463Tests.cs của app PC): node apps-script/test/julian.test.js
const assert = require('assert');
const J = require('../../www/julian.js');
[['1', 2026, '01/01/2026'], ['060', 2026, '01/03/2026'], ['060', 2028, '29/02/2028'], ['365', 2026, '31/12/2026'], ['366', 2028, '31/12/2028'],
  ['26138', 2020, '18/05/2026'], ['2026138', 2020, '18/05/2026'], ['18/5', 2026, '18/05/2026'], ['18.5.26', 2020, '18/05/2026'], [' 18-05-2026 ', 2020, '18/05/2026'], ['29/2', 2028, '29/02/2028']]
  .forEach(([t, y, d]) => { const r = J.tra(t, y); assert.strictEqual(r.loi, '', t); assert.strictEqual(J.ngay(r.x), d, t); });
[['0', 2026], ['366', 2026], ['367', 2028], ['29/2', 2026], ['31/4', 2026], ['5/13', 2026], ['6138', 2026], ['abc', 2026], ['0000001', 2026], ['99999999999', 2026]]
  .forEach(([t, y]) => { const r = J.tra(t, y); assert.strictEqual(r.x, null, t); assert.ok(r.loi, t); });
assert.deepStrictEqual(J.tra('  ', 2026), { x: null, loi: '' });
assert.strictEqual(J.days(2100), 365);
for (const y of [2026, 2028]) for (let n = 1; n <= J.days(y); n++) { const x = J.tuSo(y, n); assert.strictEqual(x.n, n); assert.strictEqual(J.tra(J.ngay(x), 2000).x.n, n); }
console.log('julian: OK');
