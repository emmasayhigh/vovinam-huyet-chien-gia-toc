# MÃ QUÀ TẶNG OFFLINE (LOCAL GIFT CODE) — VOVINAM: HUYẾT CHIẾN GIA TỘC

## 1. Mã Full Tài Nguyên & Full Skin (Chỉ chạy trên máy Local)

- **Gift Code**: `LOCALTEST_FULL`

### Phần thưởng nhận được
- **Vàng**: `99.999.999`
- **Kim Cương**: `99.999.999`
- **Vé Quay**: `999`
- **Full Nhân Vật**: Mở khóa toàn bộ `13/13` võ sĩ
- **Full Trang Phục (Skin)**: Mở khóa toàn bộ skin trong game, bao gồm cả **2 skin Giáng Sinh**:
  - `Ông Già Noel Đại Gia` — Triệu Vinh Tâm (`skin_vinhtam_noel_santa`)
  - `Tuần Lộc Đêm Đông` — Ngô Nhất Nghị (`skin_nghi_noel_winter`)
- **Nguyên Liệu Raid**: `999` cho cả 4 loại (`Lệnh Bài Cá Koi`, `Ấn Tín Thái Cực`, `Ngọc Ấn Giao Ước`, `Mảnh Xích Huyết`)

---

## 2. Cách sử dụng nhanh

1. Khởi động game ở chế độ local bằng `start_game.bat` (hoặc chạy `node server.js`).
2. Đăng nhập / tạo một tài khoản trong game.
3. Mở mục **Quà Tặng / Gift Code** ngoài sảnh chính.
4. Nhập chính xác mã:
   ```text
   LOCALTEST_FULL
   ```
5. Bấm xác nhận để nhận toàn bộ tài nguyên, nhân vật và trang phục.

---

## 3. Lưu ý kỹ thuật & bảo mật

- Mã `LOCALTEST_FULL` được xử lý tại `server-gifts.js` và **chỉ hoạt động khi chạy local** (`!process.env.RENDER && !process.env.RENDER_SERVICE_ID && !process.env.VERCEL && process.env.NODE_ENV !== 'production'`).
- Trên máy chủ production (Render / Vercel), mã này tự động bị vô hiệu hóa (trả lỗi `404`).
- Nếu muốn tạo các mã Gift Code tùy chỉnh riêng cho server, hãy mở trang quản trị `gift-admin.html`.
