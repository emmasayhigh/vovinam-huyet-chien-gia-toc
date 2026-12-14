# KỊCH BẢN ĐỀ XUẤT — HỒI II: ĐẢO NGƯỢC LỤC GIA CHỦY

> **Trạng thái: SCRIPT ONLY — KHÔNG PHẢI IMPLEMENTATION.**
> Tài liệu này chỉ là kịch bản / design doc. **Không một dòng code, data, UI hay save nào được sửa.**
> Mọi nội dung ở đây là đề xuất, cần task riêng + duyệt trước khi đưa vào game.

---

## 0. CẦU NỐI TỪ HỒI I

Hồi I kết thúc ở Màn 21: Triệu Vinh Tâm gục trước Huyết Thư Cao Thúy Chi, Triệu Đình An hạ vũ khí, Hứa Vũ Đại sa lưới, Ngô Giang Mạnh vẫn đứng trong bóng tối và **không** chịu đầu hàng.

Kịch bản Hồi II lấy mốc nối là nhánh **"Chân Tướng — Đình Chiến Minh Bạch"** (Nghị chọn yêu cầu bằng chứng, ở lại nghe Hoàng Anh, tha Dung Hải). Các nhánh khác vẫn vào được, chỉ đổi vài câu thoại mở đầu — không khóa tiến trình.

**Biến cố mở màn:** Hứa Vũ Đại đã bị bắt, nhưng **sổ cái lượng tử** của hắn — nơi ghi lại toàn bộ dòng tiền của mọi gia tộc — biến mất. Kẻ giữ nó dùng sổ này để tống tiền cả Thượng Hải. Nghị bị gọi trở lại, không còn là "đao của Hứa", mà là người duy nhất đủ tư cách truy tìm cuốn sổ.

**Nhân vật chính:** **Ngô Nhất Nghị** — vẫn là người chơi điều khiển xuyên suốt 25 màn. Chỉ đổi lập trường: từ "đao của Hứa Vũ Đại" thành người tự đi tìm sự thật. Talia và Linh Hạo là **boss rồi đồng minh**, Văn Anh/Tiến Đăng là **đối thủ đấu trí**, Mộc Đăng là **boss cuối** — đều **không** thay vai chính, không playable thay Nghị.

**Chế độ phụ đã có trong game (không nằm trong 25 màn chính):** `Hồi Ức Dung Hải — Đêm Bị Khai Trừ` — vào menu **Biên Niên Sử → tab Hồi Ức → nút "Bắt đầu hồi ức"** (`btn-launch-flashback`), người chơi **điều khiển trực tiếp Phó Dung Hải** trong đêm 7 năm trước tại Tổ Đình họ Phó: thâm nhập kho lưu trữ, né tuần tra, khám bàn tổ trưởng/nghe lén/kết luận két lượng tử, rồi chọn thứ mang theo lúc lưu đày. Đã hoàn thành thì chơi lại được. Hồi II đề xuất **dùng chính bằng chứng từ mode này** làm đầu vào cho các màn đấu trí 7 (Văn Anh) và 10 (Tiến Đăng) — biên lai, lệnh khai trừ bị sửa ngày.

**Chủ đề Hồi II:** *"Ai điều khiển dòng tiền, kẻ đó điều khiển cả lời nói."* — Chuyển từ đánh nhau sang **đấu trí, thẩm định, đàm phán**, rồi kết thúc bằng một trận đấu với chính người từng đứng đầu bàn cờ: **Phó Mộc Đăng (Anh Cả)**.

---

## 1. QUY ƯỚC NHẬN NHÂN VẬT (QUAN TRỌNG)

| Nhân vật | Vị trí | Sau khi thắng có nhận? | Ghi chú |
|---|---|---|---|
| **Travis Talia** | Boss cuối **Chương 1** | ✅ Có — skill **Xích Huyết Thao Thuật** | Yêu cầu của bạn |
| **Ngô Nhị Linh Hạo** | Boss **Chương 2** | ✅ Có — skill **Phẫn Cuồng Tự Huyết** | Yêu cầu của bạn |
| **Phó Mộc Đăng** | **Boss cuối Hồi 2** | ❌ **KHÔNG nhận** | Giữ nguyên định hướng: nhân vật riêng, mạnh hơn, cho tương lai |
| Các boss bịa ra (mục 6) | Boss màn | ❌ Chỉ vàng/kim cương/manh mối | — |

Sau khi đánh bại Mộc Đăng: nhận **danh hiệu "Kính Cận Trước Anh Cả"** + mảnh manh mối Hồi III — **không** mở khóa nhân vật.

---

## 2. CẤU TRÚC 8 CHƯƠNG (25 MÀN)

| Chương | Tên chương | Số màn | Loại lối chơi chính | Boss chương |
|---|---|---:|---|---|
| I | VÕ ĐƯỜNG CŨ — LỜI THÁCH CỦA TALIA | 3 | Combat → Rhythm → Boss | **Travis Talia** ✅ |
| II | CỔNG TƯ DINH — LỜI THỀ CHỮ "NHỊ" | 3 | Stealth → Bẫy → Boss | **Ngô Nhị Linh Hạo** ✅ |
| III | BÀN HẬU PHƯƠNG THÉP | 3 | **Đấu trí (Văn Anh)** → Kho tiền → Boss bịa | Hắc Quản Lý Sổ Đen |
| IV | ĐÀM PHÁN NINH BA | 3 | **Đấu trí (Tiến Đăng)** → Rượt đuổi → Boss bịa | Trọng Tài Phán Quyết |
| V | TÀN ĐẢNG HỨA VŨ ĐẠI | 3 | Combat → Phòng thủ → Boss bịa | Tàn Thủ Huyết Ký Sinh |
| VI | THẬP VẠN ĐẠI SƠN — ĐẢO CHIẾN | 3 | Hộ vệ → Sinh tồn → Boss bịa | Thủ Lĩnh Băng Đào Mồ |
| VII | BÀN NGỌC BỊ THAY DẤU | 3 | Thẩm định → Combat → Boss bịa | Tà Sư Đổi Dấu |
| VIII | ĐỈNH LỤC GIA CHỦY — ANH CẢ | 4 | Gauntlet → **Đấu trí cuối** → Boss cuối → Epilogue | **Phó Mộc Đăng** ❌ |

---

## 3. CHI TIẾT KỊCH BẢN THEO CHƯƠNG

### CHƯƠNG I — VÕ ĐƯỜNG CŨ — LỜI THÁCH CỦA TALIA

**Màn 1 — "Hẻm Võ Đường Sài Gòn"** · Combat
- Nhiệm vụ: Dọn toán tàn đảng Hứa đang lục soát võ đường cũ nơi Nghị từng tập.
- Lời thoại mở đầu (Nghị): *"Lối đánh này… mình từng đứng cùng phía. Giờ họ đứng cạnh kẻ đã cầm sổ cái."*
- Boss màn: **Đao Thủ Móc Túi** (bịa — đệ tử thấp cấp của Hứa, dùng song dao + bẫy dây xích).
- Thưởng: Vàng · Kim cương · Mảnh nhật ký võ đường.

**Màn 2 — "Nhịp Rap & Nhịp Đấm"** · Rhythm (không đánh nhau theo nghĩa thông thường)
- Cơ chế: Talia đọc rap, người chơi đúng nhịp J/K/L theo 4 phách để "đáp Beat". Sai nhịp không bị HP, bị trừ điểm Nhịp.
- Mục tiêu: đạt 80% Nhịp để mở màn 3. Cho phép retry không mất máu.
- Lời thoại (Talia): *"Anh từng nhắc tôi giữ khoảng cách an toàn. Giờ tôi hỏi lại: anh còn giữ được khoảng cách với chính mình không?"*

**Màn 3 — BOSS CHƯƠNG I: TRAVIS TALIA** · Boss
- Bối cảnh: cô chặn Nghị trước cửa võ đường, không phải địch — là **bạn tập cũ**. Talia sang Việt Nam để học Vovinam, còn Nghị lúc ấy là người bạn tập ít nói, "người anh nghiêm khắc" cô từng ngưỡng mộ. Giờ cô muốn "kiểm tra" xem Nghị còn là người cô từng biết không.
- Ba giai đoạn: (1) Vovinam thuần (đòn chân kẹp cổ phản chiếu), (2) **Huyết Đạn** — cô tự làm vết thương ở lòng bàn tay và bắn máu, (3) cao trào: "Pháo Đài Cơ Thể".
- Sau thắng: **Nhận Travis Talia + Xích Huyết Thao Thuật** (mục 5.1).
- Lời thoại kết: *"Tôi không cần anh trở lại võ đường. Tôi cần anh nhớ vì sao mình từng đứng ở đó. Đi đi — nhưng đừng đi một mình."*

---

### CHƯƠNG II — CỔNG TƯ DINH — LỜI THỀ CHỮ "NHỊ"

**Màn 4 — "Hành Lang Găng Trắng"** · Stealth
- Cơ chế: đi theo bóng, tránh tia quét võng mạc. Bị phát hiện ≠ chết; bị đẩy về đầu đoạn và trừ 1 "Lượt Thẩm Tra" (tối đa 3).
- Lời thoại (narration): *"Ông ấy đứng thứ hai suốt ba mươi năm. Để vượt qua ông, anh phải chứng minh mình không định vượt quyền — chỉ định nói sự thật."*

**Màn 5 — "Lưới Thép Điện Từ"** · Bẫy / timed (85s)
- Cơ chế: phòng cơ quan mật của chính Linh Hạo. Dùng [L] né lưới, [U+J] gạt cơ quan, không đánh nhau với lính.
- Thưởng: Chìa khóa Đại Đường · manh mối "Sổ cái nằm ở tầng 88".

**Màn 6 — BOSS CHƯƠNG II: NGÔ NHỊ LINH HẠO** · Boss
- Động cơ (canon hóa): ông trung thành tuyệt đối với họ Phó, chữ "Nhị" tự răn mình **không bao giờ vượt quyền**. Nghị muốn lên gặp Mộc Đăng → ông chắn cửa, không phải vì ghét, mà vì **vẫn là quản gia**.
- Ba giai đoạn: ô cán thép → điểm huyệt → mở cơ quan toàn phòng. Ở giai đoạn 3, ông tự kích hoạt **Phẫn Cuồng** (xem 5.2) — đây là "bản xem trước" của skill người chơi sẽ nhận.
- Sau thắng: **Nhận Ngô Nhị Linh Hạo + Phẫn Cuồng Tự Huyết**.
- Lời thoại kết: *"Thiếu gia đã cứu mạng tôi; chữ 'Nhị' là tôi tự răn mình. Nhưng ông ấy không dạy tôi phải làm gì khi chính ông ấy đi quá xa. …Đi lên đi, Nghị. Tôi giữ cửa này lại cho anh."*

---

### CHƯƠNG III — BÀN HẬU PHƯƠNG THÉP

**Màn 7 — "Đấu Trí: Ba Câu Hỏi Của Anh Hai"** · **KHÔNG ĐÁNH NHAU**
- Đối thủ: **Phó Văn Anh** (Anh Hai — Hậu Phương Thép). Ngồi bàn trà, xì gà, whisky khói.
- Cơ chế đấu trí (mục 7): 3 luận điểm —
  1. *"Sổ cái biến mất là lỗi của Nghị."* → đáp: biên lai giờ tàu 19.
  2. *"Tiền của họ Phó không thể đưa ra ánh sáng."* → đáp: **sổ giao ước họ Ngọc**.
  3. *"Anh định lật đổ Anh Cả vì một cuốn sổ?"* → đáp: **lời thề Đoạn Nghĩa Đài** + "tôi chỉ muốn hỏi, không muốn thay".
- Thắng: Văn Anh đẩy chiếc két sắt nhỏ về phía Nghị — *"Em cứ lấy. Anh chỉ cần nhớ: anh hai vẫn gác súng."* (Văn Anh là **Anh Hai**, xưng "anh" với Nghị và xưng "em" với **Anh Cả Mộc Đăng** — câu thoại trên đã đúng vai.)
- Phần thưởng: **Thẻ Bằng Chứng: Lệnh Chuyển Khoản Tầng 88**.

**Màn 8 — "Kho Vàng Dự Trữ"** · Combat + hộ tống tài liệu
- Bảo vệ 3 thùng hồ sơ đi qua kho; thùng bị phá = mất bằng chứng (không mất mạng).
- Boss bịa: **Thủ Khoản Kim Khố** — lính giữ kho mặc áo giáp tiền xu, đòn quét xì gà + bắn đạn nhựa đường.

**Màn 9 — BOSS BỊA: HẮC QUẢN LÝ SỔ ĐEN** · Boss
- Kẻ giữ sổ cái cấp thấp, từng làm thuê cho Hứa. Skill: "Bút Xóa" — xóa một ô trên HUD (tạm thời ẩn máu hoặc ẩn thanh năng lượng) → buộc người chơi đánh bằng nhịp, không nhìn HUD.
- Sau thắng: manh mối "Người thuê hắn có giọng nói của… Tiến Đăng" (bước ngoặt: thực ra Tiến Đăng đang bị mạo danh → dẫn vào chương IV).

---

### CHƯƠNG IV — ĐÀM PHÁN NINH BA

**Màn 10 — "Đấu Trí: Điều Khoản Thứ 7"** · **KHÔNG ĐÁNH NHAU**
- Đối thủ: **Phó Tiến Đăng** (Anh Ba — Tiên Phong M&A). Bàn đàm phán cảng nước sâu.
- Cơ chế: 3 điều khoản, mỗi điều khoản có "điểm mù" cần chọn đúng bằng chứng:
  1. Điều 3 ghi "giao hàng trễ 7 ngày" → thực tế là 17 ngày (đáp: biên bản cảng).
  2. Điều 5 chuyển quyền cho "công ty bình phong" → đáp: sổ giải mã Thiên Khánh.
  3. Điều 7 — **chữ ký giả của Mộc Đăng** → đáp: mẫu bút tích Anh Cả.
- Thắng: Tiến Đăng cười, *"Hóa ra mày không chỉ biết đấm. Được — anh cho mày cái tên đứng sau điều khoản 7."*
- Phần thưởng: **Thẻ Bằng Chứng: Chữ Ký Bị Sửa**.

**Màn 11 — "Cầu Cảng Ninh Ba"** · Rượt đuổi / hazard
- Chạy ngang cần cẩu, container rơi, dây cáp quật. Không cần đánh hết địch; đích là tới cabin điều khiển trong 70s.

**Màn 12 — BOSS BỊA: TRỌNG TÀI PHÁN QUYẾT** · Boss
- "Thương Tài Phán Quyết" — trọng tài mua chuộc, mang bảng tính tiền làm khiên. Đòn đặc trưng: "Phạt Giao Dịch" — đóng băng 2s nếu người chơi spam một chiêu (phản lại lối chơi lặp).

---

### CHƯƠNG V — TÀN ĐẢNG HỨA VŨ ĐẠI

**Màn 13 — "Chợ Đen Quảng Châu"** · Combat đông
- Đánh nhau liên tục 3 đợt, có "móc túi" — địch trộm vàng của người chơi, đánh bại mới lấy lại.
- Boss bịa: **Đao Thủ Chợ Đen** (song dao, lẩn trong đám đông).

**Màn 14 — "Chuyến Tàu Số 19"** · Phòng thủ / hộ tống
- Bảo vệ nhân chứng (không đánh thay được). Nhân chứng bị trúng đòn = mất 1 bằng chứng, vẫn tiếp tục.
- Cơ chế mới: người chơi có thể **đứng che** cho nhân chứng (giảm 60% sát thương cho NPC).

**Màn 15 — BOSS BỊA: TÀN THỦ HUYẾT KÝ SINH** · Boss
- Tàn đảng dùng bùa máu ăn cắp từ Thiên Khánh. Giai đoạn 2 cô ấy/anh ta hút máu từ lính để hồi — đánh dọn lính trước để cắt nguồn hồi.
- (Cốt truyện: đây là cầu nối để Talia nhận ra "xích huyết thao thuật" của cô bị kẻ khác lạm dụng → củng cố lý do cô gia nhập.)

---

### CHƯƠNG VI — THẬP VẠN ĐẠI SƠN — ĐẢO CHIẾN

**Màn 16 — "Cổng Hầm Mỏ"** · Hộ vệ cùng Hoàng Anh (ally)
- Hoàng Anh đứng tuyến đầu, người chơi bẻ góc. Cuốc sắt 38kg phá lá chắn — dùng tín hiệu của ông để mở cửa đòn kết liễu.

**Màn 17 — "Bão Tuyết Trên Đỉnh"** · Sinh tồn có đồng hồ
- Không có boss. Giữ nhiệt độ (đứng gần bếp lửa tạm), né lở tuyết, cứu 3 sơn cước. Thưởng: Huyết Thư phụ bản.

**Màn 18 — BOSS BỊA: THỦ LĨNH BĂNG ĐÀO MỒ** · Boss
- Kẻ đào mộ Cao Thúy Chi bị Triệu gia thuê trước đây. Đòn: "Xẻng Băng" quật đất, "Mồ Đầy" triệu hồi bóng ma tuyết.
- Sau thắng: manh mối cuối — *"Kẻ thuê không phải Triệu Vinh Tâm. Chữ ký… là của Anh Cả."*

---

### CHƯƠNG VII — BÀN NGỌC BỊ THAY DẤU

**Màn 19 — "Thẩm Định: Dấu Khắc Bị Đảo"** · Đấu trí nhẹ (Ngọc Hương Phi / Ngọc Cảnh Quốc)
- Không đánh. So sánh 3 miếng ngọc, chọn miếng có dấu khắc bị đảo. Sai 2 lần → vẫn tiếp tục nhưng mất thưởng kim cương.
- Lời thoại (Cảnh Quốc): *"Ngọc qua mài giũa mới sáng. Chữ ký qua phép thử mới thật."*

**Màn 20 — "Hầm Cổ Vật"** · Combat
- Đánh nhau trong hầm tối, ánh sáng theo nhịp đòn. Boss bịa trung gian: **Hộ Pháp Ngọc Giả** (bù nhìn đá, chỉ vỡ khi dính phản đòn chân [U+K]).

**Màn 21 — BOSS BỊA: TÀ SƯ ĐỔI DẤU** · Boss
- Kẻ thay con dấu họ Ngọc (thay cho Thiên Khánh đang bị giam). Dùng bùa + đổi chỗ với trợ lý → người chơi cần đánh đúng "bản thể" sau mỗi 3 giây.
- Sau thắng: **Chìa Khóa Lõi Lượng Tử** — mở đường lên tầng 88.

---

### CHƯƠNG VIII — ĐỈNH LỤC GIA CHỦY — ANH CẢ

**Màn 22 — "81 Tầng Dữ Liệu"** · Gauntlet
- 4 đợt liên tục, không hồi máu giữa đợt. Boss bịa cuối gauntlet: **Vệ Sĩ Lõi Lượng Tử** (khiên đám đông, phản đòn tay [U+J]).

**Màn 23 — "Lời Cuối Trước Cửa"** · **Đấu trí cảm xúc (không đánh)**
- Văn Anh và Tiến Đăng đứng trước cửa, chia nhau nói:
  - Văn Anh: *"Anh ấy không sai. Anh ấy chỉ tin rằng mình có thể tính trước cả nỗi đau của người khác. …Mày sẽ đánh anh mình chứ?"*
  - Tiến Đăng: *"Đánh đi. Nhưng đừng đánh để thay chỗ anh ấy. Đánh để anh ấy nghe lại câu năm xưa."*
- Người chơi chọn 1 trong 3 câu đáp (không ảnh hưởng ending, chỉ đổi thoại màn cuối).

**Màn 24 — BOSS CUỐI HỒI II: PHÓ MỘC ĐĂNG** · Boss 3 giai đoạn — **KHÔNG NHẬN NHÂN VẬT**
- Giai đoạn 1 **"Bộ Óc Lượng Tử"**: dự báo 3 đòn tiếp theo của người chơi trên HUD → bắt buộc đổi nhịp, không spam.
- Giai đoạn 2 **"Anh Hai Đứng Sau"**: triệu hồi đúng **3 bóng** — **Talia, Linh Hạo** (đã nhận ở chương I/II, dùng chính skill người chơi đang có) và **Văn Anh hoặc Tiến Đăng** (tùy kết quả đấu trí chương III/IV; chưa nhận, chỉ là đối thủ đấu trí — dùng đòn đặc trưng làm "cảnh báo", không cho unlock). Đây không phải màn nhận nhân vật.
- Giai đoạn 3 **"Kính Vỡ"**: Mộc Đăng bỏ kính, tốc độ tăng, nhưng mỗi lần đánh trúng chính mình cũng mất máu (câu nói: *"Ta tính trước được mọi thứ, trừ chính ta."*).
- **Sau thắng: KHÔNG mở khóa Phó Mộc Đăng.** Chỉ nhận danh hiệu + mảnh Hồi III. Lời thoại cuối:
  > *"Mày thắng được ta. Nhưng ta vẫn là Anh Cả — và ta vẫn đang ngồi ở cái ghế này. Hẹn gặp lại, Nghị."*

**Màn 25 — "Gương Mặt Sau Kính"** · Epilogue (cutscene, không đánh)
- Talia ngồi dùng máu băng vết thương cho Nghị; Linh Hạo rót trà; Văn Anh nhả khói; Tiến Đăng đóng vali. Mộc Đăng đứng một mình trên tầng 88, cầm mảnh kính vỡ.
- Hook Hồi III: sổ cái cuối cùng có **tên một người chưa từng xuất hiện** — để dành cho nội dung tương lai (không đặt tên trong script này).

---

## 4. ĐA DẠNG LỐI CHƠI (TỔNG HỢP)

| Loại | Màn | Ghi chú |
|---|---|---|
| Combat thường | 1, 8, 13, 20 | Có biến thể: trộm vàng, hạn chế tầm nhìn |
| Boss | 3, 6, 9, 12, 15, 18, 21, 22, 24 | 6 boss bịa ở màn boss + 2 boss nhận + 1 boss cuối (cộng 4 boss bịa nằm trong màn combat: tổng 10 — xem mục 6) |
| **Đấu trí (không đánh)** | **7 (Văn Anh), 10 (Tiến Đăng), 19, 23** | Xem mục 7 |
| Rhythm | 2 | Rap + nhịp đấm |
| Stealth | 4 | Tránh quét võng mạc |
| Bẫy / timed | 5, 11 | 85s / 70s |
| Phòng thủ + hộ tống | 14, 16 | NPC có thể bị thương nhưng không game over |
| Sinh tồn | 17 | Nhiệt độ + lở tuyết |
| Gauntlet không hồi máu | 22 | — |
| Cutscene | 25 | — |

---

## 5. SKILL ĐỀ XUẤT CHO 2 NHÂN VẬT NHẬN ĐƯỢC

> **Lưu ý canon:** Talia trong Biên Niên Sử là nữ rapper người Anh học Vovinam — **không có** xích huyết thao thuật. Linh Hạo là quản gia trung thành — **không có** trạng thái điên cuồng. Đây là **skill/gameplay do bạn yêu cầu**, đánh dấu là sáng tạo game, không phải lore canon. Khi implement cần ghi rõ trong UI: "Biến thể võ thuật riêng" để không làm sai hồ sơ nhân vật.

### 5.1 Travis Talia — XÍCH HUYẾT THAO THUẬT ("bắn máu")

| Input | Tên skill | Hiệu ứng đề xuất |
|---|---|---|
| J / J→J | Huyết Đạn Liên Thanh | Bắn 3→5 viên máu nhỏ, xuyên lính, tự mất 1 HP/viên |
| K / K→K | Huyết Lệ | Cú đá kèm vệt máu cắt ngang mặt đất (AoE hẹp) |
| W+J | Kim Huyết Thống | Đâm máu dạng lưỡi kiếm, xuyên giáp nhẹ |
| W+U | Huyết Đạn Xuyên | Nạp 1.2s → bắn mũi máu lớn, xuyên cả boss (CD 7s) |
| L | Bước Huyết | Né, để lại vệt máu làm chậm địch 0.8s |
| U+J / U+K | Phản Huyết | Đỡ thành công → phun máu ngược, gây Xuất Huyết DoT |
| I | **Pháo Đài Cơ Thể** | Tay tích máu 2s → bắn chùm máu khổng lồ diện rộng; kết thúc hồi máu 5% cho người chơi |

Passive: **"Tự Huyết Cường Hóa"** — mỗi lần bắn máu, +2 Năng Lượng; nếu HP < 30%, sát thương máu +25% (rủi ro đổi lấy sát thương).

### 5.2 Ngô Nhị Linh Hạo — PHẪN CUỒNG TỰ HUYẾT

| Input | Tên skill | Hiệu ứng đề xuất |
|---|---|---|
| Passive | **Chữ Nhị Phẫn Nộ** | Khi **bị tấn công**, 25% xác suất vào **Phẫn Cuồng** 6s: tự mất 1.5% max HP/s, **+35% sát thương, +25% tốc chạy** |
| J / K | Găng Trắng Chưởng | Quyền/đá găng trắng, nhịp chậm nhưng chính xác |
| W+U | Khóa Đại Đường | Đỡ hoàn hảo → **kích hoạt Phẫn Cuồng chắc chắn 5s** (CD 8s) |
| U+J / U+K | Điểm Huyệt Đảo | Phản đòn, đánh vào huyệt làm địch chậm 1s |
| L | Ô Cán Thép Lướt | Né ngang, để lại lưới thép điện từ nhỏ |
| I | Tấm Khiên Thứ Hai | Triệu cơ quan mật: 3 lưới thép khóa địch; nếu đang Phẫn Cuồng, sát thương nhân đôi |

Tradeoff thiết kế: càng bị đánh càng mạnh nhưng càng tự mất máu — người chơi phải chủ động kết thúc trận trước khi bleed ăn hết HP.

---

## 6. DANH SÁCH BOSS "BỊA RA" (đều là ý tưởng game, không có trong Biên Niên Sử)

| # | Tên | Màn | Đặc trưng |
|---|---|---:|---|
| 1 | Đao Thủ Móc Túi | 1 | Song dao + dây xích, lẩn đám đông |
| 2 | Đao Thủ Chợ Đen | 13 | Trộm vàng người chơi |
| 3 | Thủ Khoản Kim Khố | 8 | Áo giáp tiền xu, bắn đạn nhựa đường |
| 4 | Hắc Quản Lý Sổ Đen | 9 | "Bút Xóa" — ẩn một thanh HUD |
| 5 | Trọng Tài Phán Quyết | 12 | "Phạt Giao Dịch" — phạt spam chiêu |
| 6 | Tàn Thủ Huyết Ký Sinh | 15 | Hút máu lính để hồi |
| 7 | Thủ Lĩnh Băng Đào Mồ | 18 | Xẻng băng + bóng ma tuyết |
| 8 | Hộ Pháp Ngọc Giả | 20 | Bù nhìn đá, chỉ vỡ bằng [U+K] |
| 9 | Tà Sư Đổi Dấu | 21 | Đổi bản thể mỗi 3s |
| 10 | Vệ Sĩ Lõi Lượng Tử | 22 | Khiên đám đông, phản đòn tay |

---

## 7. CƠ CHẾ "ĐẤU TRÍ" (KHÔNG ĐÁNH NHAU)

Dùng cho màn 7, 10, 19, 23. Không có HP, không có thanh năng lượng.

- **Lập Luận (3–4 thẻ):** thẻ người chơi có sẵn, mỗi thẻ dùng 1 lần.
- **Bằng Chứng:** thu thập ở các màn trước (biên lai, sổ giao ước, mẫu bút tích…). Chọn đúng bằng chứng → đối thủ mất 1 "Thế".
- **Thái Độ / Tin Cậy:** thanh 0–100. Chọn sai → -25; đúng → +20. Dưới 20 vẫn tiếp tục cốt truyện, chỉ mất thưởng.
- **Đồng Hồ:** 60s mỗi lượt. Hết giờ = coi như chọn sai (không game over).
- **Luật chống spam:** mỗi bằng chứng chỉ dùng được 1 lần trong toàn Hồi II → bắt người chơi nhớ và phối hợp.
- **Kết quả:** Thắng → nhận thẻ bằng chứng mới + thoại riêng. Thua → vẫn mở màn tiếp theo.

**Ví dụ màn 7 (Văn Anh):**
| Luận điểm của Văn Anh | Bằng chứng đúng |
|---|---|
| "Sổ mất là lỗi Nghị" | Biên lai tàu số 19 |
| "Tiền họ Phó không thể ra ánh sáng" | Sổ giao ước họ Ngọc |
| "Mày định lật Anh Cả?" | Lời thề Đoạn Nghĩa Đài |

**Ví dụ màn 10 (Tiến Đăng):**
| Điều khoản | Bằng chứng đúng |
|---|---|
| Giao trễ 7 ngày (thực tế 17) | Biên bản cảng Ninh Ba |
| Chuyển cho công ty bình phong | Sổ giải mã Thiên Khánh |
| Chữ ký Mộc Đăng | Mẫu bút tích Anh Cả |

---

## 8. PHÂN LOẠI CANON / SÁNG TẠO (để dev không nhầm khi implement)

**Giữ đúng Biên Niên Sử:**
- Phó Mộc Đăng = **Anh Cả** (đã bổ sung vào tài liệu gốc), Chủ Gia Tộc đời thứ 4, boss cuối **không nhận**.
- Phó Văn Anh = Anh Hai, Phó Tiến Đăng = Anh Ba.
- Ngô Nhị Linh Hạo = quản gia, chữ "Nhị" tự răn đứng thứ hai, trung thành tuyệt đối.
- Travis Talia = nữ rapper Anh, ~1,35m, **sang Việt Nam học Vovinam và tập chung với Nghị ở một võ đường TP.HCM** (bạn đồng môn, **không phải thầy của Nghị** — trong mắt cô, Nghị là "người anh tập luyện nghiêm khắc"); nhận ra đòn kẹp cổ ở Thập Vạn Đại Sơn, khuyên Nghị ra trình diện.
- Cao Thúy Chi / Huyết Thư / cuốc sắt 38kg / Ngô Giang Mạnh / Hạch Tâm Lượng Tử Xích Huyết.

**Sáng tạo game MỚI (đề xuất, chưa canon):**
- Xích Huyết Thao Thuật của Talia, Phẫn Cuồng Tự Huyết của Linh Hạo.
- 10 boss bịa ở mục 6.
- Sổ cái lượng tử biến mất, màn đấu trí, các màn rhythm/stealth/sinh tồn.
- Ngọc Hương Phi / Cảnh Quốc xuất hiện dạng thẩm định (nhân vật có trong sử, nhưng chi tiết màn này là mới).

**CHƯA ĐƯỢC XÁC NHẬN / không tự gán:**
- Tên "người đứng sau sổ cái" — cố tình để trống cho Hồi III.
- Không thêm quan hệ huyết thống, phản bội, cái chết mới cho bất kỳ nhân vật canon nào.

---

## 9. ĐIỀU KIỆN KỸ THUẬT KHI IMPLEMENT (sau này, KHÔNG làm lúc này)

- Volume 2 trong `STORY_META.volumes` cần mở `unlocked: true` sau khi clear Màn 21.
- `STORY_META.acts` phải thêm 8 act mới; `stages` thêm 25 màn; `mainOrder` tự tính lại như Hồi I.
- Hai skill mới cần đăng ký trong module riêng theo kiến trúc `js/entities/characters/<id>.js` (1 nhân vật = 1 file) — **không** sửa logic registry.
- Boss cuối Mộc Đăng: `unlockChar` phải **null** (hoặc không có field) — tuyệt đối không tự mở khóa.
- Cần test mới: `tests/test_h2_script.js` kiểm tra 8 chương/25 màn, 2 nhân vật nhận được, và khẳng định `Mộc Đăng không bị unlock`.

---

## 10. BẢN ĐỒ CHIẾN ĐẤU — MỖI MÀN MỘT LUẬT RIÊNG

> Mục tiêu: sửa lỗi Hồi I "toàn đánh trên cùng một kiểu nền, boss chỉ đổi màu/max HP". Ở Hồi II, **địa hình tự nó ép người chơi đổi cách đánh**.

| Màn | Bối cảnh (biome) | Luật địa hình | Hệ quả bắt buộc |
|---:|---|---|---|
| 1 | Hẻm Sài Gòn sau mưa | Dây xích căng ngang, bậc gỗ trượt, mái tôn nhỏ giọt | Phải né dây bằng [L], không đứng yên quá 2s |
| 3 | Sân võ đường cũ | Sàn gỗ vang tiếng, dây đai quấn cột; máu của Talia tạo vệt trơn | Vệt máu lan dần → đổi hướng di chuyển giữa phase |
| 6 | Đại Đường tầng 88 | Sàn cẩm thạch, cơ quan bật lên theo nhịp 3, bàn trà là điểm tựa | Đứng sai ô = bị lưới; dùng bàn trà để gạt đòn |
| 8 | Kho vàng dự trữ | Kệ tiền xếp chồng, cột chịu lực; đập cột → thùng rơi | Bảo vệ thùng vừa đánh vừa tránh đòn rơi từ trên |
| 9 | Phòng sổ đen | Tối, chỉ có màn hình xanh; HUD bị "Bút Xóa" | Đánh bằng nhịp, không nhìn thanh máu |
| 12 | Cầu cảng Ninh Ba | Cần cẩu đung đưa, container xếp chồng, dây cáp quật | Boss đứng trên cao → phải lên container bằng [L]+[Space+K] |
| 13 | Chợ đen Quảng Châu | Mái vải che nắng, đám đông NPC đi ngang che tầm nhìn | Địch lẩn đám đông → phải đẩy người hoặc dùng AoE |
| 15 | Hầm tàu số 19 | Hành lang hẹp, hơi nước, ống dẫn nóng | Boss hút máu lính → dọn lính trước, không đuổi boss ngay |
| 16 | Cổng hầm mỏ | Dốc đá, đá rơi định kỳ, giá đỡ gỗ | Dùng tín hiệu Hoàng Anh để biết khi nào cột gãy |
| 18 | Đỉnh Thập Vạn Đại Sơn | Bão tuyết, tầm nhìn 6 mét, lở tuyết định kỳ | Không nhìn xa → đánh theo âm thanh + bóng cây |
| 20 | Hầm cổ vật | Tối tuyệt đối, ánh sáng chỉ bật khi đánh trúng | Nhịp sáng–tối quyết định thời điểm phản đòn [U+K] |
| 21 | Bàn thẩm định | Bàn dài, 3 miếng ngọc phản chiếu, gương soi | Boss đổi chỗ với trợ lý → đánh bản thể sau mỗi 3s |
| 22 | Tầng 81 dữ liệu | Sàn lưới, ô rơi xuống tầng dưới, dòng code chảy | Không được đứng cùng ô quá 1.5s |
| 24 | Nóc tháp / lõi lượng tử | Kính vỡ, trọng lực đổi theo phase, bóng đồng minh đứng sau | Mỗi phase đổi luật (xem mục 3, Màn 24) |

**Nguyên tắc vàng:** không màn nào dùng lại nguyên palette/bối cảnh của màn ngay trước; mỗi màn có **ít nhất 1 vật tương tác** (cột, dây, sàn, bàn, màn hình, gương).

---

## 11. CUTSCENE LỒNG TRONG MÀN

> Vì ít người đọc hộp thoại dài, cutscene phải **kể bằng hình ảnh**, tối đa **2 câu thoại / 6–14 giây**, bỏ qua được.

### 11.1 Quy ước chung
- **3 trigger:** `pre` (trước màn), `mid` (đổi phase boss), `post` (sau khi thắng). Gắn trực tiếp vào từng màn — không đợi tới hết chương mới chiếu.
- **Skip [ESC]**, tự skip khi replay màn, không khóa input sau khi kết thúc.
- **Format shot** tham khảo `cinematics/opening/src/engine/TimelineData.ts`: `{a, b, name, bg, tint, weather, cam, actors, fx, plate, text}`.
- Ưu tiên `fx` (shock, flash, sparks, slash, text) hơn chữ; `text` chỉ dùng cho câu chốt.

### 11.2 Bảng shot dự kiến

| ID | Màn / trigger | Shot 1 | Shot 2 | Shot 3 | Câu chốt |
|---|---|---|---|---|---|
| CS-01 | 1 / `pre` | Tầng 88 tối, màn chủ lượng tử tắt; sổ cái vỡ thành hạt sáng bay ra | Cận cảnh tay Nghị quấn lại băng đai Vovinam | Cắt sang hẻm mưa | "Sổ cái biến mất. Họ gọi anh lại." |
| CS-02 | 3 / `pre` | Talia đứng khung cửa, mưa phùn, kính đính đá lấp lánh | Nghị quay lưng, nắm đấm còn dính máu khô | Cận cảnh hai đôi giày cũ trên sàn gỗ | "Bạn tập cũ. Không phải thầy." |
| CS-03 | 3 / `mid` (phase 2) | Talia cứa lòng bàn tay, máu bắn thành vệt cung | `fx: slash` + `text: 'HUYẾT ĐẠN'` | Gót giày Nghị trượt trên vệt máu | "Anh nhắc tôi giữ khoảng cách — tôi vẫn nhớ." |
| CS-04 | 6 / `pre` | Cửa Đại Đường đóng, găng trắng lau bàn trà | Linh Hạo quay lưng, ô cán thép dựng sau vai | Cận cảnh chữ "Nhị" khắc trong gọng kính | "Tôi đứng thứ hai. Không vượt quyền." |
| CS-05 | 7 / `post` | Văn Anh đẩy két nhỏ qua bàn, khói xì gà che mặt | Nghị mở két → biên lai tầng 88 | Cận cảnh ly whisky còn ấm | "Anh hai vẫn gác súng." |
| CS-06 | 10 / `mid` | Tiến Đăng chỉ vào điều khoản 7, nét chữ nhòe dưới đèn | `fx: flash` → chữ ký hiện hai dạng | Cắt sang vali đóng sập | "Chữ ký này không phải của Anh Cả." |
| CS-07 | 15 / `mid` | Tàn Thủ hút máu lính, bùa đỏ sáng lên | Talia nhìn vết máu trên tay mình, nhận ra kỹ thuật bị lạm dụng | Nghị chặn cô lại | "Cùng là máu. Nhưng ta không dùng nó để cướp mạng." |
| CS-08 | 16 / `mid` | Hoàng Anh vung cuốc 38kg vào cột gỗ | `fx: shock` + `rocks` | Cột gãy, cổng hầm mở | "Đi!" |
| CS-09 | 17 / `mid` | Bão tuyết trắng xóa, 3 sơn cước ôm nhau run rẩy | Nghị đứng chắn gió, áo phủ băng | `fx: flash` — không thoại | *(im lặng có chủ đích)* |
| CS-10 | 21 / `post` | Tà Sư Đổi Dấu bị lộ, lớp bùa rơi xuống bàn ngọc | Cảnh Quốc úp sổ giao ước lên miếng ngọc thật | Hương Phi gật đầu | "Giữ dấu, đừng giữ hận." |
| CS-11 | 24 / `pre` | Mộc Đăng ngồi, kính phản chiếu 3 bóng mờ | Nghị đứng cửa, bàn tay còn run | `fx: text: 'ANH CẢ'` | "Mày đến để hỏi, hay để thay ta?" |
| CS-12 | 24 / `mid` (phase 2) | Ba bóng xuất hiện: Talia, Linh Hạo, và Văn Anh hoặc Tiến Đăng | Mỗi bóng tung 1 đòn đặc trưng | Nghị đỡ, kính vỡ một vệt | "Chính những người mày cứu… đang đứng sau ta." |
| CS-13 | 24 / `post` | Kính rơi vỡ, Mộc Đăng quay đi, không ngoảnh lại | Nghị cầm mảnh kính, không đeo vào | Tầng 88 sáng lại, ghế vẫn trống | "Ta vẫn là Anh Cả. Hẹn gặp lại." |
| CS-14 | 25 / `post` | Nóc tháp: Talia băng vết thương, Linh Hạo rót trà | Văn Anh nhả khói, Tiến Đăng đóng vali | Mộc Đăng đứng một mình, tay cầm mảnh kính | "Hồi II khép lại — chưa hết cuộc chơi." |

Tổng **14 cutscene**: chương I 3, II 1, III 1, IV 1, V 1, VI 2, VII 1, VIII 4. **Không chương nào trống cutscene.**

---

## 12. NGUYÊN TẮC CHỐNG NHÀM (so với lỗi Hồi I)

1. **Không 2 màn liên tiếp cùng biome/palette** — bắt buộc đổi nền, ánh sáng và thời tiết.
2. **Mỗi boss có 1 luật riêng bắt đổi input** — không phải chỉ đổi màu, tăng HP hay thêm wave. Ví dụ: Hắc Quản Lý xóa HUD → đánh bằng nhịp; Trọng Tài phạt spam → phải đổi chiêu; Hộ Pháp Ngọc Giả chỉ vỡ bằng [U+K].
3. **Mỗi phase boss đổi luật, không chỉ đổi damage** — phase 2 của Mộc Đăng gọi bóng, phase 3 đổi trọng lực và tự mất máu.
4. **Mỗi chương có ít nhất 1 màn phi chiến đấu hoặc biome mới** — đảm bảo người chơi không bị "đánh 25 màn liền".
5. **Không dùng mẫu "3 wave liên tục" quá 1 lần/chương** — Hồi I lạm dụng mẫu này.
6. **Mỗi màn đánh có ít nhất 1 vật tương tác** với địa hình (xem mục 10).
7. **Cutscene ≤14s, ≤2 câu, skip được, ưu tiên hình ảnh** — người không đọc lore vẫn hiểu cảm xúc qua shot.
8. **Phần thưởng có ý nghĩa cơ chế**, không chỉ vàng: thẻ bằng chứng mở đấu trí, chìa khóa mở đường, danh hiệu không mở nhân vật (riêng Mộc Đăng).

---

*Hết kịch bản đề xuất. Chưa implement. Chưa sửa game.*
