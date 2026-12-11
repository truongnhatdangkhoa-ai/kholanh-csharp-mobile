# Kho Lạnh — bản điện thoại MỚI (đi cùng app PC C#)

- Tách từ `truongnhatdangkhoa-ai/kholanh-anan-mobile` (24/11/2026, commit đầu = nguyên trạng). Repo cũ và app PC cũ **chỉ đọc, giữ nguyên** — người dùng vẫn dùng bản cũ hằng ngày.
- App PC đi cùng: `truongnhatdangkhoa-ai/kholanh-csharp` (`src/KhoLanh.Core/PhoneSync/`, `docs/DONG-BO-DIEN-THOAI.md`). Giao thức Apps Script (`apps-script/Code.gs`) giữ như bản cũ; đổi giao thức thì sửa cả 2 repo.
- Hệ thống mới dùng **Google Sheet riêng** (không chung Sheet với bản cũ). `www/app-config.js` có link Web App của Sheet MỚI (người dùng gửi 24/11/2026) — không thay bằng link Sheet cũ.
- Danh tính app: `capacitor.config.json` appId `vn.anan.kholanh.moi`, tên "Kho Lạnh" (bỏ "(mới)" 26/11/2026 — app cũ đã ngưng) — KHÔNG đổi về mã cũ (sẽ đè app cũ trên điện thoại).
- Giao diện "Băng sạch" như app PC: chỉ đổi màu qua biến đầu `www/app.css` (khối `:root` + `html[data-theme="dark"]`), không viết mã màu cứng mới. Icon sinh từ `kholanh-csharp/docs/brand/icon-1024.png` (`icons/`, `www/icon-*.png`).
- Giao diện, chú thích, thông báo: tiếng Việt. Phiên bản hiện ở `APP_VERSION` (`www/app.js`).
- Chụp thử trên trình duyệt: Playwright mở `www/index.html` (390 × 844); ảnh mẫu ở `docs/anh/`.
- CI: `build-apk.yml` (APK mỗi lần đẩy), `build-ios.yml`, `web-preview.yml` (GitHub Pages = nguồn tự cập nhật app; cần bật Settings → Pages → Source: GitHub Actions).
- Bản web tên miền riêng `https://app.kcenter.xyz` (cho iPhone, Thêm vào Màn hình chính): GitHub Pages Custom domain + CNAME `app` → `truongnhatdangkhoa-ai.github.io` (DNS only) ở Cloudflare — xem `docs/TEN-MIEN-RIENG.md`. Custom domain đặt ở Settings → Pages (đăng bằng Actions nên KHÔNG dùng file CNAME).
- Code.gs có phần cho app PC C#: tài khoản dùng chung (tab `TaiKhoan`, `tkPost_`, `pc.tkCaiMa`, `pc.tkDatLaiMa` đặt lại mã — PC 1.109), máy PC mới chỉ cần đăng nhập (`pcDangNhap` → `dnPost_`, PBKDF2 JS thuần `dnKiemMk_`; đối chiếu bằng `kholanh-csharp/tests/KhoLanh.Core.Tests/Data/dangnhap-maymoi-golden.gen.js`), `pc.ghMayMoi` (Thuộc tính `KL_GH_TOKEN`). Sửa Code.gs xong: dán vào Apps Script + Triển khai › Quản lý triển khai › Phiên bản mới (giữ đường dẫn).

- ĐT 2.8 (30/11/2026): Scan › «Gửi PDF / ảnh gốc về máy tính» → Google Drive cá nhân (thư mục `KhoLanh_Scan`). `www/scan-drive.js` (`KLScanDrive`): ghép bằng mã QR `KLSCAN1:` hiện trên PC (Scan › Nhận từ điện thoại › Hiện mã ghép; chứa Client OAuth + refresh token + mã thư mục — chỉ lưu localStorage, KHÔNG qua Sheet), đổi refresh → access token bằng fetch, tải lên multipart REST. Phải dùng CHUNG Client OAuth với PC (quyền drive.file chỉ thấy file của cùng Client). `scan-ui.js` thêm host.sendPc / pcPaired / pcSetup (hộp ghép ở `scan-phone.js`). App PC: repo kholanh-csharp 1.224 (`ScanNhanService`).
- ĐT 2.9 (30/11/2026): sửa Scan không vuốt lên xuống được sau khi chụp — `.sc-scroll` (khung ảnh xem trước, phủ ~62% màn hình) có `overscroll-behavior: contain` chặn cuộn trang khi chạm vào ảnh; nay chỉ `contain` khi đã phóng to (`.is-zoom`), chưa phóng to thì vuốt dọc cuộn cả trang. Chưa thử trên máy thật.
- ĐT 3.0 (03/12/2026, theo mẫu người dùng duyệt «Mẫu app điện thoại 3.0»): Tổng quan chỉ còn Tìm nhanh + Lịch xuất + Phiếu (bỏ thẻ kho) ·
  Tồn kho chỉ 2 kho `STOCK_KHO` (Tồn vị trí An An · Vị trí Bột) bằng 2 nút `#khoSeg` (`renderKhoSeg`), 1 ô tìm + dòng «Hiểu là» (`smartHintHtml`);
  NXT Bột/Sốt bỏ khỏi điện thoại, Tồn kho An An / Tồn kho gửi chỉ ở Báo cáo (`selectKho` m01/m02 → Báo cáo) — số liệu vẫn tải cho Tìm nhanh ·
  Báo cáo chia 2 kho (`bcKho`): thẻ tổng tồn (`bcTotal`, chuyển từ Tổng quan), An An = Phân loại + file Excel, Kho gửi = tra mã thông minh + bảng theo Size (`bcGuiTable`) + file ·
  Tra cứu 3 tab (Lô đã kiểm · Tôm NK · Quy định) + nút «Kiểm tra kết quả theo chỉ tiêu…» (`#ksCheckBtn`) ·
  Cài đặt = trang đầy đủ (`.sheet.is-page`), mở từ nút chữ cái tài khoản góc phải (`paintAvatar`), có Đăng xuất ·
  Xem lại phiếu: tiến trình Đã soạn / Đã gửi / PC nhận (`phieuStepsHtml`), «Tổng theo size» (`phieuSizeHtml` / `cartSizeHtml`, Vị trí Bột theo mã), «Tạo phiếu giống» cho phiếu đã nhận (`copyPhieu`).
  Chụp thử: Playwright + giả lập Web App (route script.google.com) — ảnh `docs/anh/30-*.png`.
- ĐT 3.1 (11/12/2026, mẫu người dùng duyệt «Mẫu Kiểm kê trên điện thoại»): **Kiểm kê CHỈ XEM** — tab `kk` (`#view-kk`, `renderKk`), mở bằng nút thứ 3 «Kiểm kê» ở nhóm nút chuyển kho của Tồn kho (`paintKhoSeg` dùng chung 2 màn, `onKhoSegClick`).
  Dữ liệu: PC 1.404 đẩy tab `KiemKe_Ton` (= «Tồn kiểm kê» PC, `KiemKe/KkPhone`) → Code.gs lệnh `kiemKe` (mã kho `KK` trong `ALL_KHO` / `KHO_OF_ACTION`; Code.gs mới phải dán + Triển khai phiên bản mới).
  Tìm thông minh = `makeLotMatch` + `smartHintHtml` (nhãn size BTP 50…), Hiện (còn hàng mặc định, lưu `klanan.kkHien`) + Sắp xếp, lọc nhiều cột `openFilterSheet` (Kho / Khu / Dãy từ vị trí `TGn.Khu.Dãy…`, Nhóm, Ngày kiểm, Trang, Mã, Size, HĐ, Đặc tính, Lô), chạm dòng = bảng chi tiết (lần xuất, cùng mã ở vị trí khác). KHÔNG chọn nhiều / lập phiếu / xuất file. Ảnh `docs/anh/31*.png`.
