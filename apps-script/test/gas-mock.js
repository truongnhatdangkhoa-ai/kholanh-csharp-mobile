// Giả lập tối thiểu Google Apps Script (SpreadsheetApp, Utilities, PropertiesService, LockService, CacheService, ContentService)
// để chạy Code.gs bằng node — dùng cho các bài kiểm trong thư mục này. Chạy: node apps-script/test/<tên>.test.js
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');

function makeSheet(name) {
  let data = [];   // mảng dòng (mảng ô), chỉ số 0
  const width = () => data.reduce((m, r) => Math.max(m, r.length), 0);
  const trim = () => { while (data.length && data[data.length - 1].every((c) => c === '' || c == null)) data.pop(); };
  const sh = {
    name, _data: () => data,
    getName: () => name,
    getLastRow: () => { trim(); return data.length; },
    getLastColumn: () => width(),
    getMaxRows: () => Math.max(1000, data.length), getMaxColumns: () => Math.max(26, width()),
    insertRowsAfter() {}, insertColumnsAfter() {}, setFrozenRows() {},
    deleteRow(r) { data.splice(r - 1, 1); },
    appendRow(row) { trim(); data.push(row.slice()); },
    getDataRange() { return sh.getRange(1, 1, Math.max(data.length, 1), Math.max(width(), 1)); },
    getRange(r, c, nr, nc) {
      nr = nr || 1; nc = nc || 1;
      const rg = {
        getValues() { const out = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) { const v = (data[r - 1 + i] || [])[c - 1 + j]; row.push(v == null ? '' : v); } out.push(row); } return out; },
        setValues(v) { for (let i = 0; i < nr; i++) { while (data.length < r + i) data.push([]); const row = data[r - 1 + i]; for (let j = 0; j < nc; j++) { while (row.length < c + j) row.push(''); row[c - 1 + j] = v[i][j]; } } return rg; },
        clearContent() { for (let i = 0; i < nr; i++) { const row = data[r - 1 + i]; if (!row) continue; for (let j = 0; j < nc; j++) if (row.length >= c + j) row[c - 1 + j] = ''; } return rg; },
        getValue() { return rg.getValues()[0][0]; },
        setValue(v) { return rg.setValues([[v]]); },
        setNumberFormat() { return rg; }, setFontWeight() { return rg; },
      };
      return rg;
    },
  };
  return sh;
}

function load(props) {
  const sheets = {};
  const ss = {
    getName: () => 'Giả lập', getSheets: () => Object.values(sheets),
    getSheetByName: (n) => sheets[n] || null,
    insertSheet: (n) => (sheets[n] = makeSheet(n)),
  };
  const store = Object.assign({}, props || {});
  const cache = {};
  const ctx = {
    console, Math, Date, JSON, String, Number, Array, Object, RegExp, Error, parseInt, isNaN,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in store ? store[k] : null), setProperty: (k, v) => { store[k] = String(v); }, setProperties: (o) => Object.assign(store, o), deleteProperty: (k) => { delete store[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType() { return this; }, text: t }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
      getUuid: () => crypto.randomUUID(),
      formatDate: (d) => d.toISOString().replace('T', ' ').slice(0, 19),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
  ctx.__sheets = sheets; ctx.__props = store;
  // gọi doPost như điện thoại / PC
  ctx.__post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
  return ctx;
}

module.exports = { load, makeSheet };
