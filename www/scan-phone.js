// scan-phone.js — tab "Scan" trên điện thoại (ĐT 0.7): chụp / chọn ảnh hoặc PDF → tự cắt trang, khử bóng, làm trắng nền → lưu / chia sẻ PDF.
// Chỉ là phần nối: lõi + giao diện DÙNG CHUNG với PC (scan-core.js, scan-ui.js, scan.css — chép y nguyên từ app/html/).
// Nạp lười: lần đầu mở tab mới nạp scan-core.js + scan-ui.js; jsPDF / pdf.js nạp khi lưu PDF / chọn file PDF.
// Quyền: mã kho 'SCAN' (Cài đặt › Tài khoản › Kho điện thoại) — kiểm ở app.js › canScan.
(function () {
  'use strict';
  const V = '?v=1.34';
  const loading = {};
  function loadScript(src) {
    if (!loading[src]) {
      loading[src] = new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = src + V;
        s.onload = res; s.onerror = () => { delete loading[src]; rej(new Error('Không nạp được ' + src + ' — mở lại app khi có mạng để tải bản cập nhật.')); };
        document.head.appendChild(s);
      });
    }
    return loading[src];
  }
  async function ensure(name) {
    if (name === 'pdfjs') {
      if (!window.pdfjsLib) await loadScript('lib/pdf.min.js');
      try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js' + V; } catch (e) { /* bỏ qua */ }
      return;
    }
    if (name === 'jszip') { if (!window.JSZip) await loadScript('lib/jszip.min.js'); return; }
    if (!(window.jspdf && window.jspdf.jsPDF)) await loadScript('lib/jspdf.umd.min.js');
  }
  const share = () => window.KLShare || {};
  const tell = (m, bad) => (share().toast ? share().toast(m, bad) : alert(m));
  // Hộp ghép máy tính: quét mã QR trên màn hình PC (Scan tài liệu › Nhận từ điện thoại › Hiện mã ghép) hoặc dán mã
  function pcSetup() {
    const D = window.KLScanDrive; if (!D) return;
    const old = document.getElementById('scPcDlg'); if (old) old.remove();
    const w = document.createElement('div'); w.id = 'scPcDlg';
    w.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:18px';
    const em = D.email();
    w.innerHTML = '<div style="background:var(--card,#fff);color:var(--text,#1A2433);border-radius:14px;padding:18px;max-width:420px;width:100%;font-size:15px;line-height:1.45">'
      + '<b style="font-size:17px">Gửi Scan về máy tính</b>'
      + '<p style="margin:10px 0 0">' + (D.paired() ? 'Đã ghép với máy tính' + (em ? ' (Google: <b>' + em.replace(/[<>&]/g, '') + '</b>)' : '') + '.' : 'Chưa ghép. Trên PC mở <b>Scan tài liệu › Nhận từ điện thoại › Hiện mã ghép</b>, rồi quét mã QR bằng điện thoại.') + '</p>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">'
      + '<button type="button" data-a="qr" style="flex:1;min-width:120px;padding:11px;border:0;border-radius:10px;background:#1F6FD6;color:#fff;font-weight:700">Quét mã QR</button>'
      + '<button type="button" data-a="paste" style="flex:1;min-width:120px;padding:11px;border:1px solid #B9C3D0;border-radius:10px;background:transparent;color:inherit;font-weight:600">Dán mã</button>'
      + (D.paired() ? '<button type="button" data-a="un" style="flex:1;min-width:120px;padding:11px;border:1px solid #B42318;border-radius:10px;background:transparent;color:#B42318;font-weight:600">Hủy ghép</button>' : '')
      + '<button type="button" data-a="x" style="flex:1;min-width:80px;padding:11px;border:1px solid #B9C3D0;border-radius:10px;background:transparent;color:inherit">Đóng</button></div></div>';
    document.body.appendChild(w);
    const close = () => w.remove(), ok = (o) => { close(); tell('Đã ghép với máy tính' + (o && o.e ? ' (' + o.e + ')' : '') + '. Bấm "Gửi PDF về máy tính" để gửi.'); };
    w.addEventListener('click', (e) => {
      const a = e.target && e.target.dataset && e.target.dataset.a; if (!a) { if (e.target === w) close(); return; }
      if (a === 'x') close();
      else if (a === 'un') { D.unpair(); close(); tell('Đã hủy ghép trên điện thoại này.'); }
      else if (a === 'qr') { close(); D.pairByQr(ok).catch((er) => tell(er.message, true)); }
      else if (a === 'paste') { const t = window.prompt('Dán mã ghép (bắt đầu bằng KLSCAN1:)'); if (!t) return; try { ok(D.pairFromCode(t)); } catch (er) { tell(er.message, true); } }
    });
  }
  let mounted = null, mounting = null;
  async function mount() {
    const root = document.getElementById('scanRoot'); if (!root) return;
    try {
      await loadScript('scan-core.js'); await loadScript('scan-ui.js'); await loadScript('scan-drive.js');
      mounted = window.KLScanUI.mount(root, {
        platform: 'phone', camera: true, ensure,
        toast: (m, bad) => (share().toast ? share().toast(m, bad) : alert(m)),
        save: (blob, name) => share().saveToPhone({ blob, name, mime: blob.type || 'application/pdf' }),
        share: (blob, name) => share().shareFile({ blob, name, mime: blob.type || 'application/pdf' }),
        // ĐT 2.8: gửi về máy tính qua Google Drive cá nhân (đã ghép bằng mã QR trên PC)
        sendPc: (files, onProg) => window.KLScanDrive.send(files, onProg),
        pcPaired: () => window.KLScanDrive.paired(),
        pcSetup
      });
    } catch (e) {
      root.innerHTML = '<p style="padding:16px;color:var(--red)">' + String(e.message || e).replace(/[<>&]/g, '') + '</p>';
    }
  }
  window.ScanPhone = {
    show() { if (!mounted && !mounting) mounting = mount().finally(() => { mounting = null; }); },
    hide() { /* giữ nguyên các trang đang làm khi chuyển tab */ },
    busy() { return !!(window.__klaBusy && window.__klaBusy()); }
  };
})();
