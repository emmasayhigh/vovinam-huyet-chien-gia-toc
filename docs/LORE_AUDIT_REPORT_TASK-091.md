# BÁO CÁO RÀ SOÁT & CHUẨN HÓA LORE — TASK-091

**Nguồn sự thật duy nhất:** `BIÊN NIÊN SỬ GIA TỘC HỌ PHÓ (ĐẠI TOÀN THƯ) (4).md` (đọc toàn bộ 413 dòng) + `ĐOẠN NGHĨA ĐÀI_ HUYẾT ẤN VẠN CÂN.md` (đọc toàn bộ 189 dòng).

---

## 1. TỔNG SỐ FILE ĐÃ KIỂM TRA

| Hạng mục | Số lượng |
|---|---:|
| File nguồn chứa lore (đã lập danh mục, trừ `node_modules`/`.git`/`dist`/binary) | **160** |
| Dòng chứa tên/thông tin lore trong 160 file đó | **1.874** |
| Nếu tính cả 399 snapshot `.playwright-mcp/page-*.yml` | 559 file / 3.444 dòng |
| File trực tiếp đọc & đối chiếu chi tiết | 24 |
| File `.json` có lore | 28 `tasks/TASK-*.json` (không có lore trong `data/accounts.json`, `vercel.json`, `package-lock.json`, `tsconfig.json`) |

## 2. TỔNG SỐ VỊ TRÍ CHỨA LORE ĐÃ KIỂM TRA

**1.874 dòng / 160 file** (phân bổ: `js/` 939, `tests/` 371, 2 file `.md` gốc 229+189, `cinematics/` 83, `index.html` 70, `docs/` 40, `tasks/` 44, `harness/` 60, server/scripts/CSS/misc 37).

## 3. TỔNG SỐ LỖI LORE PHÁT HIỆN

**44 lỗi** thuộc 3 nhóm:

1. **39 lỗi sai danh tính (A)** — toàn bộ chi tiết lore thuộc về **Phó Mộc Đăng** theo Biên Niên Sử bị gán cho **Đàn Em Họ Phó**:
   - Giang Mạnh huynh đệ kết nghĩa / ve vãn Hạ Thanh Lam / thề Đoạn Nghĩa Đài (8 vị trí).
   - Văn Anh "gác súng", điều phối dòng tiền, đoàn xe lên Thập Vạn Đại Sơn, câu thoại gốc (7 vị trí).
   - Tiến Đăng phối hợp cùng anh em (3 vị trí).
   - Hoàng Anh được ba anh em đón trên núi (2 vị trí).
   - Đào Tử & Thiên Khánh bắt nạt thuở nhỏ / âm mưu Tây Hồ (4 + 7 vị trí).
   - Dung Hải mưu hại / bẫy Tây Hồ (4 vị trí).
   - Hứa Vũ Đại nhận bảng kê ẩn danh (1 vị trí).
   - Duyên gia tộc Họ Phó (2 vị trí), lời dẫn Hồ Kim Kê (1 vị trí).

2. **4 lỗi sai vai vế / diễn đạt (B, D)**:
   - `js/data/stages.js:315`: "em hai Văn Anh" (phải là **Anh Hai**).
   - `js/data/clans.js:237`: "Em Ba Tiến Đăng" (phải là **Anh Ba**).
   - `js/entities/characters/vananh.js:144,150`: "Em Ba Tiến Đăng" ×2 → **Anh Ba**.
   - `js/entities/characters/vananh.js:188`: lời thoại gốc của Văn Anh xưng "Mộc Đăng, **em** cứ việc…" → đổi thành "**anh**" (xem M6).
   - **M6 (bổ sung theo chỉ đạo của dev):** Hồi 1 dòng 126 của chính Biên Niên Sử gọi Mộc Đăng là "em", mâu thuẫn với bảng dòng 26/28 xếp Văn Anh = Anh Hai, Tiến Đăng = Anh Ba (ngầm định Mộc Đăng = **Anh Cả**). Ưu tiên vai vế Anh Cả → sửa "em" → "anh".

## 4. TỔNG SỐ LỖI ĐÃ SỬA

**44 / 44**. Tất cả đều là **thay thế chuỗi văn bản** (string literal), không dòng code nào bị xóa, không hàm/logic nào bị đổi.

## 5. TỔNG SỐ NỘI DUNG ĐƯỢC BỔ SUNG

**0.** Không thêm tình tiết, nhân vật, quan hệ hay chiến tích mới. Không tự sáng tác lore.

## 6. TỔNG SỐ NỘI DUNG ĐƯỢC GIỮ NGUYÊN

**1.831 dòng lore** giữ nguyên, bao gồm toàn bộ:
- Hệ thống "Đàn Em Họ Phó" **vai trò riêng** (tình báo / EMP / hỗ trợ chi viện) trong `danempho.js`, `clans.js`, UI chọn tướng, ally system, raid, cinematics — đây là thực thể game riêng biệt, **không** bị gộp vào Phó Mộc Đăng.
- Toàn bộ tuyến điều tra/đối chất/flashback nơi "Đàn Em Họ Phó" là nhân vật game-specific (xem mục 8).
- Mọi mô tả kỹ năng, chỉ số, animation, CSS, DOM, save, server.

## 7. NHỮNG THÔNG TIN CHƯA THỂ XÁC MINH (CHƯA ĐƯỢC XÁC NHẬN)

Các thông tin này **có trong game nhưng không xuất hiện trong Biên Niên Sử** → giữ nguyên, không tự ý xóa/sửa:

| Thông tin | Vị trí | Ghi chú |
|---|---|---|
| Cố Tộc Trưởng **Phó Khắc Nghiệp** (đời thứ 3, bị xóa mặt, mưu sát) | `js/world/story.js:232,238`, `js/features/investigation.js:31,177,198`, `js/features/deduction.js:36`, `js/ui/menu/chronicles.js:448` | Biên Niên Sử chỉ nhắc "Lão Gia tộc trưởng đời thứ ba" mà không nêu danh tính |
| "Thảm sát 20 năm trước", "âm mưu 7 năm", lệnh khai trừ ký ngày 14 / tấn công ngày 19 | `stages.js`, `investigation.js`, `flashback.js`, `deduction.js`, `confrontation.js`, `gameStory.js` | Cốt truyện điều tra riêng của game |
| Khoản **50 triệu USD**, danh xưng "Kiến Trúc Sư Thần Số" | `investigation.js:200–204`, `story.js:158`, `clans.js:124` | Không có trong Biên Niên Sử |
| Hội Đồng Tam Quyền, Viện Nghiên Cứu Hòa Bình | `story.js:232,237` | Kết thúc bổ sung của game |
| Boss Hồi I: Hắc Lang, Thiết Quyền, Huyết Ảnh, Long Vương | `js/entities/characters/{haclang,thietquyen,huyetanh,longvuong}.js`, `story.js` | Nhân vật game-only |
| "Hộ tống y quán Bảo Tử Mặc" (raid) | `js/features/raid.js:116` | Biên Niên Sử có Bảo Tử Mặc nhưng không córaid này |
| Các nhân vật canon **chưa có trong code**: Cave Kính Cáo, Phó Vân Anh, Ngô Mạnh Cường (tên đầy đủ), Ngô Dương Mẫn (tên đầy đủ), Ngọc Cảnh Quốc, Ngọc Hương Phi, Ngọc Lục Châu, An Ngọc Hải, Minh Tùng, Bảo Giới Mặc, Travis Talia, Đình Nhất Tùng | Chỉ có trong 2 file `.md` gốc | Đây là nội dung tương lai, **không** phải lỗi và không bị xóa |

## 8. MÂU THUẪN CẦN NGƯỜI PHÁT TRIỂN QUYẾT ĐỊNH (KHÔNG TỰ SỬA)

| # | Mâu thuẫn | Bằng chứng | Khuyến nghị (chưa áp dụng) |
|---|---|---|---|
| M1 | "Đàn Em Họ Phó" bị gán vai **kẻ chủ mưu** ký lệnh khai trừ, bắt tay Hứa Vũ Đại, nhận 50 triệu USD, bị đổ tội trong âm mưu Tây Hồ | `investigation.js`, `confrontation.js`, `deduction.js`, `flashback.js`, `story.js:48,122,237,252,267,282,297`, `gameStory.js:253,280`, `chronicles.js:478` | Biên Niên Sử không xác nhận. Cần quyết định: giữ nguyên như tuyến game riêng, hay tách thành một thực thể khác. **Không tự chuyển sang Phó Mộc Đăng** (rủi ro đưa nhân vật tương lai vào sự kiện chưa canon). |
| M2 | `clans.js:154` ghi "thế lực bóng tối **Tây Hồ**" cho Ngô Giang Mạnh | Biên Niên Sử & `ĐOẠN NGHĨA ĐÀI`: Họ Ngô ở **Tô Châu**; Tây Hồ thuộc Họ ĐÌNH | Đổi "Tây Hồ" → "Tô Châu" nếu muốn khớp 100%; hiện giữ nguyên do game dùng "Tây Hồ" cho nhiều tuyến bẫy Đào Tử. |
| M3 | `cinematics/opening/src/engine/Characters.ts:104` viết "Thái Cực **Điều** Pháp" (thiếu "ếu") | Biên Niên Sử: **Thái Cực Điếu Pháp** | Sửa cả source lẫn bản build `assets/cinematics/opening.html` theo cùng một đợt rebuild; không sửa lẻ từng file. |
| M4 | `story.js:246,261,276` dùng nhãn "Hồi III / Hồi IV" cho lựa chọn đặt ở CHƯƠNG IV (màn 15, 17) | `STORY_META.acts` | Thống nhất lại nhãn chương nếu cần. |
| M5 | `dunghai.js:72` giữ "Đàn Em Họ Phó — người ký lệnh khai trừ" trong khi các dòng khác đã trả lại cho Phó Mộc Đăng | Biên Niên Sử không nêu người ký lệnh | Cố tình giữ để **không tự sáng tác**; cần quyết định M1. |
| M6 ✅ ĐÃ SỬA | Hồi 1 dòng 126 gọi Mộc Đăng là "em", nhưng bảng dòng 26/28 xếp Văn Anh = Anh Hai, Tiến Đăng = Anh Ba → Mộc Đăng là **Anh Cả** | Mâu thuẫn nội bộ trong tài liệu gốc | Theo xác nhận của dev: sửa **cả game lẫn tài liệu gốc** — `vananh.js:188` đổi "Mộc Đăng, **em** cứ việc…" → "Mộc Đăng, **anh** cứ việc…"; `BIÊN NIÊN SỬ…(4).md` dòng 25 bổ sung "**Anh Cả** — Chủ Gia Tộc Đời Thứ 4", dòng 126 đổi "em cứ việc… đã có anh hai gác súng" → "anh cứ việc… đã có Văn Anh này gác súng" (khớp 100% với game). |

## 9. DANH SÁCH CHÍNH XÁC CÁC FILE ĐÃ CHỈNH SỬA

| File | Số chuỗi đổi | Loại thay đổi |
|---|---:|---|
| `js/entities/characters/giangmanh.js` | 8 | Đàn Em Họ Phó → Phó Mộc Đăng |
| `js/entities/characters/vananh.js` | 8 | 7 × tên + 2 × "Em Ba"→"Anh Ba" + 1 × xưng hô câu thoại |
| `js/entities/characters/tiendang.js` | 3 | Đàn Em Họ Phó → Phó Mộc Đăng |
| `js/entities/characters/hoanganh.js` | 2 | Đàn Em Họ Phó → Phó Mộc Đăng |
| `js/entities/characters/daotu.js` | 4 | Đàn Em Họ Phó → Phó Mộc Đăng |
| `js/entities/characters/thienkhanh.js` | 7 | Đàn Em Họ Phó → Phó Mộc Đăng |
| `js/entities/characters/dunghai.js` | 4 | Đàn Em Họ Phó → Phó Mộc Đăng (giữ nguyên dòng ký lệnh khai trừ) |
| `js/entities/characters/huavudai.js` | 1 | who: Đàn Em Họ Phó → Phó Mộc Đăng |
| `js/data/clans.js` | 2 | Phó Mộc Đăng / Anh Ba Tiến Đăng |
| `js/data/stages.js` | 2 | "Anh Hai Văn Anh", Phó Mộc Đăng ↔ Ngô Giang Mạnh |
| `BIÊN NIÊN SỬ GIA TỘC HỌ PHÓ (ĐẠI TOÀN THƯ) (4).md` | 2 | Dòng 25: thêm "Anh Cả —"; dòng 126: "em"→"anh", "anh hai gác súng"→"Văn Anh này gác súng" |
| `tasks/TASK-091.json` | — | Task spec mới |
| `docs/LORE_AUDIT_REPORT_TASK-091.md` | — | Báo cáo này |

**Tổng cộng 10 file game + 1 file lore gốc + 2 file quản trị.** Không file nào bị xóa bởi task này.

## 10. XÁC NHẬN HỆ THỐNG CODE / GAMEPLAY KHÔNG BỊ THAY ĐỔI

- **0 dòng logic**, 0 hàm, 0 điều kiện, 0 event listener, 0 chỉ số, 0 thuộc tính animation, 0 CSS/DOM, 0 save/schema/API bị sửa. Mọi thay đổi nằm hoàn toàn bên trong dấu nháy của chuỗi văn bản.
- `node harness/run-tests.js`: **37/37 suites PASS, 0 FAIL** (trước và sau khi sửa).
- `node harness/browser-smoke.js`: **0 console error, 0 page error**, Canvas & singleton intact.
- `node harness/gate.js --task=tasks/TASK-091.json`: Gate 2 (51 interface) PASS, Gate 3 (81 script) PASS, Gate 4 (37 suite) PASS, Gate 5 (browser) PASS. **Gate 1 FAIL** — nhưng chỉ do các thay đổi **có sẵn trước task này** trong working tree (TASK-072…090: ~40 file, kể cả việc xóa `js/entities/characters/linhhao.js` đã được TASK-084 ủy quyền). Gate so sánh với `HEAD`, không phải với thời điểm bắt đầu task, nên báo scope violation cho toàn bộ công việc trước đó. Task này **không** tạo ra violation nào mới và không đụng vào các file đó.

---

## BẢNG ĐỐI CHIẾU BEFORE / AFTER (tiêu biểu)

| # | File | BEFORE | AFTER | Căn cứ Biên Niên Sử |
|---|---|---|---|---|
| 1 | `giangmanh.js:93` | "…khi **Đàn Em Họ Phó** buông lời xấc xược đòi quan hệ thân xác với… Hạ Thanh Lam" | "…khi **Phó Mộc Đăng** buông lời…" | Hồi 2, dòng 154: chính Mộc Đăng buột miệng đòi quan hệ với Thanh Lam |
| 2 | `giangmanh.js:94` | "Từng là huynh đệ kết bái … cùng **Đàn Em Họ Phó**" | "…cùng **Phó Mộc Đăng**" | Hồi 2, dòng 150; bảng dòng 33 |
| 3 | `vananh.js:188` | "'**Đàn Em Họ Phó** cứ việc điều khiển dòng tiền thế giới…'" | "'**Mộc Đăng, anh cứ việc** điều khiển dòng tiền thế giới…'" | Vai vế Anh Cả theo bảng dòng 26/28 (override câu thoại mâu thuẫn ở dòng 126) |
| 4 | `tiendang.js:155` | "Cùng **Đàn Em Họ Phó** và Anh Hai Văn Anh dẫn đoàn xe…" | "Cùng **Phó Mộc Đăng** và Anh Hai Văn Anh…" | Hồi 5, dòng 254 |
| 5 | `hoanganh.js:69` | "…đón **Đàn Em Họ Phó**, Văn Anh, Tiến Đăng…" | "…đón **Phó Mộc Đăng**, Văn Anh, Tiến Đăng…" | Hồi 5, dòng 254–256 |
| 6 | `daotu.js:99,120` | "từng cùng Thiên Khánh bắt nạt **Đàn Em Họ Phó**" | "…bắt nạt **Phó Mộc Đăng**" | Hồi 3, dòng 176 |
| 7 | `thienkhanh.js:317` | "Bị **Đàn Em Họ Phó** ném tập sao kê biển thủ…" | "Bị **Phó Mộc Đăng** ném…" | Hồi 8, dòng 351 |
| 8 | `huavudai.js:89` | who: '**Đàn Em Họ Phó**' — gửi bảng kê ẩn danh | who: '**Phó Mộc Đăng**' | Hồi 8, dòng 375 |
| 9 | `stages.js:315` | "bạn sinh tử của **em hai** Văn Anh" | "bạn sinh tử của **Anh Hai** Văn Anh" | Bảng dòng 26: Phó Văn Anh = Anh Hai |
| 10 | `clans.js:237` | "**Đàn Em Họ Phó** điều khiển dòng tiền, **Em Ba** Tiến Đăng…" | "**Phó Mộc Đăng** điều khiển dòng tiền, **Anh Ba** Tiến Đăng…" | Hồi 1, dòng 125–128 |

---

## FUTURE LORE SUGGESTIONS (KHÔNG ĐƯA VÀO GAME)

1. Tách thực thể "Đàn Em Họ Phó" (hiện là kẻ chủ mưu trong tuyến điều tra) thành một NPC riêng, để Phó Mộc Đăng thật chỉ xuất hiện đúng Biên Niên Sử.
2. Khi đưa Phó Mộc Đăng thật vào game tương lai, giữ nguyên các chi tiết canon: Chủ Gia Tộc đời thứ 4, bộ óc lượng tử, mối nợ lời xin lỗi với Giang Mạnh, bị Đào Tử & Thiên Khánh bắt nạt thuở nhỏ — **không** nhận bất kỳ chi tiết nào từ M1/M2.
3. Bổ sung (nếu có bản quyền) các nhân vật canon còn thiếu: Phó Vân Anh, Cave Kính Cáo, Ngô Mạnh Cường, Ngô Dương Mẫn, họ Ngọc, họ Bảo, Travis Talia, Đình Nhất Tùng — chỉ khi có căn cứ trực tiếp từ Biên Niên Sử.
