// julian.js — màn "Ngày Julian" (ĐT 3.5): số thứ tự ngày trong năm (001–365/366) theo từng năm, đổi 2 chiều Julian ↔ ngày.
// Cùng quy tắc với app PC (kholanh-csharp › Julian/JulianCore.cs) — đổi cách hiểu ô tra thì sửa cả 2. Chạy tại chỗ, không cần mạng.
(function (root) {
  'use strict';
  const MIN = 1900, MAX = 2100, THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const p2 = (n) => String(n).padStart(2, '0');
  const nhuan = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = (y) => (nhuan(y) ? 366 : 365);
  const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m = 1…12
  const mk = (y, m, d) => ({ y, m, d, n: Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1, thu: new Date(Date.UTC(y, m - 1, d)).getUTCDay() });
  const tuSo = (y, n) => { const t = new Date(Date.UTC(y, 0, n)); return mk(y, t.getUTCMonth() + 1, t.getUTCDate()); };
  const so = (x) => String(x.n).padStart(3, '0');
  const ngay = (x) => `${p2(x.d)}/${p2(x.m)}/${x.y}`;
  // Trả { x, loi } — «138» (năm đang chọn), «26138», «2026138», «18/5», «18.5.26», «18-05-2026».
  function tra(text, year) {
    const t = String(text == null ? '' : text).trim();
    if (!t) return { x: null, loi: '' };
    if (/^([0-9]{1,3}|[0-9]{5}|[0-9]{7})$/.test(t)) {
      const n = +t.slice(-3), y = t.length === 5 ? 2000 + +t.slice(0, 2) : t.length === 7 ? +t.slice(0, 4) : year;
      if (y < MIN || y > MAX) return { x: null, loi: `Năm phải từ ${MIN} đến ${MAX}.` };
      if (n < 1 || n > days(y)) return { x: null, loi: `Năm ${y} chỉ có ngày Julian 001 đến ${days(y)}.` };
      return { x: tuSo(y, n), loi: '' };
    }
    const m = /^([0-9]{1,2})\s*[/.,\-\s]\s*([0-9]{1,2})(?:\s*[/.,\-\s]\s*([0-9]{4}|[0-9]{2}))?$/.exec(t);
    if (!m) return { x: null, loi: 'Gõ số Julian (138 hoặc 26138) hoặc ngày (18/5, 18/5/2026).' };
    const d = +m[1], mo = +m[2], y = m[3] ? (m[3].length === 2 ? 2000 : 0) + +m[3] : year;
    if (y < MIN || y > MAX) return { x: null, loi: `Năm phải từ ${MIN} đến ${MAX}.` };
    if (mo < 1 || mo > 12 || d < 1 || d > dim(y, mo)) return { x: null, loi: `Ngày ${d}/${mo}/${y} không có thật.` };
    return { x: mk(y, mo, d), loi: '' };
  }
  const core = { tra, so, ngay, days, tuSo };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }

  const $ = (id) => document.getElementById(id);
  const homNay = () => { const t = new Date(); return mk(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
  let nam = 0, built = false;
  const cung = (a, b) => !!a && !!b && a.y === b.y && a.n === b.n;

  function thangHtml(m, nay, chon) {
    const dau = (mk(nam, m, 1).thu + 6) % 7; // tuần bắt đầu Thứ hai
    let h = '<i></i>'.repeat(dau);
    for (let d = 1; d <= dim(nam, m); d++) {
      const x = mk(nam, m, d);
      h += `<span class="jl-o${x.thu === 0 ? ' cn' : ''}${cung(x, nay) ? ' nay' : ''}${cung(x, chon) ? ' chon' : ''}" aria-label="${THU[x.thu]} ${ngay(x)}, Julian ${so(x)}"><small>${d}</small><b>${so(x)}</b></span>`;
    }
    return `<section class="jl-th" id="jlT${m}"><h3>Tháng ${m}<small>${so(mk(nam, m, 1))} – ${so(mk(nam, m, dim(nam, m)))}</small></h3>
      <div class="jl-g"><em>T2</em><em>T3</em><em>T4</em><em>T5</em><em>T6</em><em>T7</em><em class="cn">CN</em>${h}</div></section>`;
  }
  function render() {
    const nay = homNay(), r = tra($('jlTra').value, nam);
    if (r.x) nam = r.x.y;
    const hien = r.x || nay;
    $('jlNam').textContent = nam;
    $('jlKq').className = 'jl-kq' + (r.loi ? ' loi' : '');
    $('jlKq').innerHTML = r.loi ? `<span>${r.loi}</span>` : `<span>${r.x ? '' : 'Hôm nay · '}${THU[hien.thu]} ${ngay(hien)}</span><b>${so(hien)}</b>`;
    $('jlBang').innerHTML = Array.from({ length: 12 }, (_, i) => thangHtml(i + 1, nay, r.x)).join('');
    return r.x;
  }
  function toi(m) { // cuộn tới tháng, chừa thanh trên + hàng nút tháng đang dính
    const el = $('jlT' + m), dinh = $('jlThang'); if (!el) return;
    const top = parseFloat(getComputedStyle(dinh).top) || 0;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - top - dinh.offsetHeight - 6) });
  }
  function doiNam(y) { nam = Math.min(MAX, Math.max(MIN, y)); $('jlTra').value = ''; render(); }
  root.JulianPhone = {
    show() {
      if (!built) {
        built = true; nam = homNay().y;
        $('jlThang').innerHTML = Array.from({ length: 12 }, (_, i) => `<button type="button" data-jl="${i + 1}" aria-label="Tháng ${i + 1}">Th ${i + 1}</button>`).join('');
        $('jlTruoc').onclick = () => doiNam(nam - 1);
        $('jlSau').onclick = () => doiNam(nam + 1);
        $('jlNay').onclick = () => { doiNam(homNay().y); toi(homNay().m); };
        $('jlTra').oninput = () => render();
        $('jlTra').onkeydown = (e) => { if (e.key !== 'Enter') return; const x = render(); $('jlTra').blur(); if (x) toi(x.m); };
        $('jlThang').onclick = (e) => { const b = e.target.closest('[data-jl]'); if (b) toi(+b.dataset.jl); };
      }
      render();
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
