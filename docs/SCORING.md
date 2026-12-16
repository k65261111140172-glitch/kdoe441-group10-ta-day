# Cách tính điểm trong TA Day-in-Life (v1.8.3)

Tài liệu này chỉ mô tả những gì code đang làm (`src/game/engine.ts`, `src/lib/xp.ts`, `src/screens/Phone.tsx`, `src/screens/Crisis.tsx`). Không có luật nào mới. Mọi con số đều là số giả định cho bài tập. Trong game, phần giải thích này nằm ở tab "Cách tính điểm" của báo cáo cuối ngày (từ v1.8.3, màn chào không còn thẻ cách tính điểm).

## 1. Có những thước đo nào?

| Thước đo | Ở đâu | Đo cái gì | Thang |
|---|---|---|---|
| ⭐ **Điểm năng lực** | Thanh trên cùng (HUD) | Tổng điểm các quyết định nghề TA trong ngày | Tối đa 1030 (1020 nếu bạn gọi nhầm ứng viên chưa đạt); có thể âm |
| ⭐ **Điểm bước này** | Chip ở đầu mỗi nhiệm vụ | Trước khi làm: tối đa của bước. Sau khi làm: điểm nhận được | Theo từng bước |
| 👥 **Pipeline** | Thanh chỉ số trên cùng | Số ứng viên phù hợp sau 1 tuần, từ các kênh (LinkedIn lấy từ chuỗi Boolean). Xem mục 7 | Số người |
| ⭐ **Shortlist** | Thanh chỉ số trên cùng | Số CV bạn chuyển sang Shortlist | 0 đến 6 |
| 💛 **Trải nghiệm ứng viên (CX)** | Thanh chỉ số trên cùng | Ứng viên thấy được đối xử tốt đến đâu | 1 đến 5, bắt đầu 4,0 |
| ⏱ **Lead time** | Thanh chỉ số trên cùng | Số ngày dự kiến để tuyển xong | Bắt đầu 16 ngày, mục tiêu 15 đến 20 |
| Rủi ro nghỉ sớm | Báo cáo cuối ngày | Nguy cơ người mới nghỉ trong thử việc | Thấp (0), Trung bình (1 đến 2), Cao (từ 3) |
| Fulfillment rate | Báo cáo cuối ngày | Số người đã tuyển trên kế hoạch | 2/4 trước hôm nay, 3/4 nếu ứng viên nhận offer |
| Hạng S, A, B, C | Báo cáo cuối ngày | Điểm năng lực trên điểm tối đa cả ngày | Xem mục 4 |
| 💛 Trải nghiệm trong cuộc gọi | Phone screen | Cuộc gọi dễ chịu đến đâu | 0 đến 100, bắt đầu 80 |
| 🔎 Thông tin thu được | Phone screen | Bạn biết thêm bao nhiêu để kiểm chứng claim | 0 đến 100 |
| 📞 Phút gọi | Phone screen | Số phút đã dùng | Dự kiến 15 phút |
| ⏳ Thời gian xử lý | Sự cố 15:45 | Thời gian còn lại để chọn | 90 giây (tùy chọn) |
| 🎯 Ngân sách kênh | Sourcing | Số điểm ngân sách chưa chia | 10 điểm |
| 🤖 Match ATS | Thẻ CV | Phần mềm ATS chấm CV khớp từ khóa | 0 đến 100% |

Ba thước đo cuối không cộng điểm cho bạn. Match ATS cố tình gây nhiễu: chỉ must-have quyết định CV nào đúng.

## 2. Điểm năng lực

Mỗi lựa chọn cho điểm vào một hoặc vài trong 11 năng lực của khung HR-1 (ví dụ Hợp tác với Hiring Manager, Luật lao động và bảo vệ dữ liệu). Thanh ⭐ cộng tất cả lại và nhân 10. Ví dụ một câu hỏi cho 3 điểm năng lực Hoạch định nhân lực và 2 điểm Hợp tác với Hiring Manager thì thanh tăng **+50**.

Điểm có thể bị trừ. Mỗi lần điểm đổi, game hiện một dòng nhỏ ngay dưới thanh trên cùng trong khoảng 3 giây, ví dụ “+50 Điểm năng lực: hỏi hạn nhận việc, lộ yêu cầu 30 ngày”, và lưu vào **Lịch sử điểm** (mở từ thẻ giải thích của thanh). Tổng các dòng trong Lịch sử điểm luôn bằng số trên thanh.

Dưới đây là điểm trên thanh (đã nhân 10).

### 09:00 Intake (tối đa 150, thực tế đạt được tối đa 120)

Chọn 3 trong 6 câu hỏi.

| Câu hỏi | Điểm | KPI |
|---|---|---|
| Hỏi hạn nhận việc | +50 | |
| Hỏi JD còn gì cần cập nhật | +40 | |
| Hỏi ngân sách lương | +30 | |
| Hỏi người làm cùng và thách thức 3 tháng đầu | +30 | |
| Hỏi chung chung “muốn tuyển bạn thế nào” | 0 | |
| Hỏi Hiring Manager nên đăng ở kênh nào | −10 | |
| Không hỏi hạn nhận việc | 0 | Lead time +2 ngày |
| Không hỏi JD cập nhật | 0 | Lead time +2 ngày |

Vì sao tối đa 150 mà chỉ đạt được 120: code tính tối đa bằng cách cộng 3 điểm tốt nhất **của từng năng lực**, nên các điểm đó đến từ nhiều câu khác nhau mà không bộ 3 câu nào có đủ. Bộ tốt nhất (hạn nhận việc, JD, rồi ngân sách hoặc bối cảnh) cho 120.

### 10:30 Sourcing (tối đa 110)

**Chia 10 điểm ngân sách cho 5 kênh.** Số ứng viên của một kênh = làm tròn(ứng viên mỗi điểm × số điểm^0,85). Số đạt must-have = làm tròn(số ứng viên × tỷ lệ phù hợp).

| Kênh | Ứng viên mỗi điểm | Tỷ lệ phù hợp | Tối đa điểm |
|---|---|---|---|
| LinkedIn | 4 | 45% | 5 |
| TopCV | 10 | 25% | 5 |
| Nhóm Facebook | 12 | 10% | 5 |
| Trường đại học | 5 | 40% | 5 |
| Referral | 2 | 60% | 3 |

| Tiêu chí | Điểm | KPI |
|---|---|---|
| Dùng từ 3 kênh trở lên | +20 | |
| Tỷ lệ đạt trên tổng ứng viên từ 28% | +20 | Nếu không đạt: lead time +2 ngày |
| Có từ 12 ứng viên đạt | +10 | Nếu không đạt: lead time +2 ngày |
| Trường đại học + referral từ 3 điểm | +10 | |

**Chuỗi Boolean** (tối đa 50). Nếu chuỗi giống một mẫu có sẵn: mẫu cân bằng (OR, AND, NOT) +50, mẫu chưa lọc cấp bậc +30, mẫu toàn OR hoặc toàn AND 0. Nếu bạn tự viết:

- Cấu trúc (tối đa +30): +10 nếu có 1 đến 4 AND, +10 nếu có OR và dấu ngoặc, +10 nếu có NOT.
- Từ khóa (tối đa +20): +10 nếu có từ chỉ nghề (xuất nhập khẩu, import, export, logistics), +10 nếu có IELTS hoặc tiếng Anh.
- Chuỗi quá hẹp (từ 5 AND, hoặc đòi từ 3 năm kinh nghiệm) hoặc quá rộng (không có AND, từ 2 OR): cấu trúc tối đa +10, từ khóa 0.

### 13:00 Lọc CV (tối đa 200)

Với mỗi CV trong 6 CV:

| Việc | Điểm | KPI |
|---|---|---|
| Xếp đúng (shortlist CV đạt đủ must-have, loại CV thiếu) | +20 | |
| Xếp sai | 0 | Lead time +1 ngày |
| Loại CV thiếu must-have và chọn đúng must-have bị thiếu làm lý do | +10 | |
| Loại một CV với lý do không phải must-have (khoảng trống, điểm ATS, hình thức) | −10 | |
| CV đơn giản, điểm ATS thấp nhất nhưng đạt hết: shortlist | +20 thêm | |
| CV nhiều buzzword, ATS cao nhưng không có IELTS: loại | +20 thêm | |

### 14:00 Phone screen (tối đa 140, thực tế 130)

Chọn 3 trong 6 câu hỏi.

| Câu hỏi | Điểm | Trong cuộc gọi |
|---|---|---|
| Kể một lần làm thật (hành vi) | +40 | Trải nghiệm +5, thông tin +40, 5 phút |
| Bài toán nhỏ kiểm tra kỹ năng | +30 | Trải nghiệm +5, thông tin +35, 4 phút |
| Lương mong muốn và ngày đi làm | +20 | Trải nghiệm +5, thông tin +20, 3 phút |
| Vì sao muốn làm ở công ty | +10 | Trải nghiệm +5, thông tin +15, 3 phút |
| Câu có/không dẫn dắt | 0 | Trải nghiệm −10, thông tin +5, 1 phút |
| Chuyện riêng tư | −30, CX −0,6 | Trải nghiệm −40, thông tin 0, 2 phút |

Ba thanh trong cuộc gọi chỉ để bạn thấy; chúng không cộng vào Điểm năng lực. Trải nghiệm dưới 50 và phút gọi quá 15 thì thanh chuyển đỏ.

Quyết định sau cuộc gọi, nếu ứng viên đạt mọi must-have: mời phỏng vấn kèm ghi chú đúng +40, mời mà không ghi chú +10, loại −10. Nếu ứng viên bạn gọi thực ra thiếu must-have: dừng lịch sự và hẹn báo kết quả +30, vẫn mời phỏng vấn −10.

Tối đa 140 nhưng thực tế 130, cùng lý do như Intake (bộ 3 câu tốt nhất cho 90, tối đa ghi 100).

### 15:45 Sự cố (tối đa 190)

Ứng viên hủy lịch, chọn 2 việc:

| Việc | Điểm | KPI |
|---|---|---|
| Gọi ngay, hỏi thăm, đề xuất 2 khung giờ mới | +40 | CX +0,2 |
| Báo ngay Hiring Manager và người phỏng vấn | +50 | |
| Đề xuất phỏng vấn online 19:00 | +10 | |
| Email nhắc ứng viên về tính chuyên nghiệp | −20 | CX −0,5 |
| Xóa ứng viên khỏi pipeline | −10 | CX −0,3, lead time +1 |
| Chờ đến 16:00, chưa báo ai | −10 | Lead time +1 |

Hiring Manager giục, chọn 1 câu trả lời: số liệu và fast-track +100 (lead time −2), hỏi lại hạn và tiêu chí +50 (lead time −1), offer ngay cho người ATS cao nhất −30 (rủi ro +2), từ chối cứng nhắc −10.

Hết 90 giây (nếu bật giới hạn thời gian): CX −0,2. “Cần thêm thời gian” nhân thời gian lên 10 lần.

### 17:00 Offer và thư từ chối (tối đa 190)

**Ứng viên có nhận offer không?** Điểm hấp dẫn = phần lương + giá trị quyền lợi. Phần lương = (lương − 12) / (15 − 12), hoặc 1,5 nếu trả vượt khung 16,5 triệu. Quyền lợi: đào tạo hải quan 0,35, lộ trình 6 tháng 0,35, hybrid 0,15, thưởng chốt trong 2 giờ −0,4. Ứng viên nhận khi điểm hấp dẫn từ 1,2.

| Quyết định | Điểm | KPI |
|---|---|---|
| Ứng viên nhận offer | +30 | Nếu từ chối: lead time +7 ngày |
| Lương trong khung 12 đến 15 triệu | +20 | |
| Trả vượt khung | −10 | Lead time +3 ngày |
| Mỗi quyền lợi tốt (đào tạo, lộ trình) | +10 | |
| Không dùng thưởng chốt nhanh | +10 | |
| Dùng thưởng chốt nhanh | −20 | CX −0,3, rủi ro +1 |
| Thử việc 30 hoặc 60 ngày | +20 | |
| Thử việc 90 ngày | −20 | CX −0,3 |
| Thư từ chối tử tế | +60 | CX +0,3 |
| Thư mẫu chung | +10 | |
| Không gửi thư | −30 | CX −0,8 |
| Hỏi đồng ý rồi mới lưu hồ sơ | +30 | |
| Xóa hồ sơ khi kết thúc tuyển dụng | +20 | |
| Lưu hồ sơ vô thời hạn | −10 | |
| Chia sẻ hồ sơ cho công ty đối tác | −30 | |

Nếu phone screen không dẫn tới một ứng viên đạt được mời phỏng vấn, game dùng ứng viên dự phòng: lead time +2 ngày.

### 17:45 Báo cáo (tối đa 50)

Chọn 2 chỉ số: fulfillment rate +30, time-to-fill +20, tỷ lệ chuyển đổi +10, lượt xem tin 0, tổng số CV 0, giờ làm thêm 0.

## 3. Tổng điểm tối đa

| Bước | Tối đa (dùng để xếp hạng) | Thực tế đạt được |
|---|---|---|
| Intake | 150 | 120 |
| Sourcing | 110 | 110 |
| Lọc CV | 200 | 200 |
| Phone screen | 140 (130 nếu gọi nhầm ứng viên chưa đạt) | 130 (120) |
| Sự cố | 190 | 190 |
| Offer | 190 | 190 |
| Báo cáo | 50 | 50 |
| **Cả ngày** | **1030** | **990** |

## 4. Xếp hạng cuối ngày

Tỷ lệ = Điểm năng lực ÷ tối đa cả ngày (1030 hoặc 1020).

| Hạng | Tỷ lệ |
|---|---|
| S | từ 85% |
| A | từ 70% |
| B | từ 50% |
| C | dưới 50% |

Code chỉ có 4 mốc này. Trong game, “Đạt” được hiểu là hạng B trở lên. Vạch nhỏ trên thanh ⭐ đánh dấu mốc 50%.

## 5. Các chỉ số KPI

- **Pipeline** = tổng của phễu tuyển dụng (mục 7). Cùng một số ở thanh trên cùng, ở thẻ kết quả Sourcing, ở màn Lọc CV và ở tab Phễu của báo cáo.
- **Shortlist** = số CV ở cột Shortlist khi bạn chốt.
- **CX** = 4,0 + tổng các thay đổi CX ở trên, làm tròn 1 chữ số, giữ trong khoảng 1 đến 5.
- **Lead time** = 16 ngày + tổng các thay đổi lead time ở trên. Quá 20 ngày thì số chuyển đỏ.
- **Rủi ro nghỉ sớm** = tổng rủi ro (offer ngay +2, thưởng chốt nhanh +1).
- **Fulfillment rate** = (2 + 1 nếu ứng viên nhận offer) ÷ 4.

## 6. Báo cáo cuối ngày hiện gì

- **Phần đầu:** dấu hạng, một dòng kết quả (ví dụ "Tuyển được 3/4 vị trí trong 16 ngày") và 4 vòng KPI có vạch mục tiêu: Fulfillment (mục tiêu 4/4), Time-to-fill (mục tiêu ≤20 ngày), CX (mục tiêu ≥4/5), Rủi ro nghỉ thử việc (mục tiêu ≤1). Mỗi vòng ghi ✓ Đạt hoặc ⚠ Chưa đạt.
- **Quyết định:** 7 chấm theo giờ; bấm một chấm để xem bạn đã làm gì và TA có kinh nghiệm làm gì.
- **Phễu:** Pipeline → CV đọc kỹ → Shortlist → Phone screen → Offer → Nhận offer, kèm % giữa hai bậc.
- **Năng lực:** 11 thanh, mỗi thanh = điểm năng lực đó ÷ tối đa của năng lực đó. Thanh cao nhất màu xanh, 2 thanh thấp nhất màu vàng.
- **Huy hiệu**, **Tưởng rằng và thực tế** (thẻ lật).
- **Cách tính điểm:** điểm theo từng bước (09:00 đến 17:45) trên tối đa của bước, các mốc S ≥85%, A ≥70%, B ≥50% (dưới 50% là C), và 2 quyết định làm bạn mất nhiều điểm nhất. "Mất" = điểm tốt nhất mà một bộ câu trả lời có thể đạt ở quyết định đó, trừ điểm bạn nhận được.

## 7. Phễu tuyển dụng

Phễu chỉ để hiển thị, **không đổi điểm**. Điểm Sourcing vẫn chấm theo kế hoạch ngân sách và luật Boolean ở mục 2 (`sourcingResult`). Code: `sourcingFunnel()` trong `src/game/engine.ts`.

### Trước v1.8.3 (vì sao các số không khớp)

| Chỗ hiện | Công thức cũ |
|---|---|
| Thanh trên cùng, Pipeline | Tổng **ứng viên** mọi kênh: Σ làm tròn(ứng viên mỗi điểm × điểm^0,85) |
| Thẻ kết quả Sourcing | Tổng **ứng viên đạt**: Σ làm tròn(ứng viên × tỷ lệ phù hợp) |
| Chuỗi Boolean | Số hồ sơ khớp chỉ dùng để chấm điểm, không vào phễu |
| Màn Lọc CV | Luôn 6 CV, không nói lấy từ bao nhiêu |
| Báo cáo, Pipeline | Lại là tổng ứng viên (như thanh trên cùng) |

Ví dụ kế hoạch LinkedIn 2, TopCV 1, Facebook 0, Trường 4, Referral 3: thanh trên cùng ghi 38, thẻ kết quả ghi 15, chuỗi Boolean khớp 7 hồ sơ nhưng không hiện ở đâu, màn Lọc CV có 6 CV.

### Từ v1.8.3

Một tuần sau khi đăng tuyển, mỗi kênh mang về số ứng viên phù hợp:

- **LinkedIn** = min(số hồ sơ chuỗi Boolean của bạn khớp, số người ngân sách LinkedIn cho phép liên hệ). Số người liên hệ được = làm tròn(4 × điểm LinkedIn^0,85). 0 điểm LinkedIn thì LinkedIn mang về 0, dù chuỗi khớp bao nhiêu.
- **Kênh khác** = làm tròn(ứng viên mỗi điểm × điểm^0,85 × tỷ lệ phù hợp), tức số "ứng viên đạt" như trước.
- **Tổng** = cộng các kênh. Nếu tổng dưới 6, phần thiếu đến từ "Ứng tuyển thẳng qua web công ty" để luôn có đủ 6 CV đọc.
- **CV đọc kỹ** = 6: ATS xếp hạng cả phễu, trước 14:00 bạn chỉ kịp đọc 6 CV điểm cao nhất. Màn Lọc CV ghi "6 trong N CV, theo điểm ATS".

Số hồ sơ khớp trong bộ 80 hồ sơ LinkedIn mẫu: chuỗi cân bằng 7, chuỗi chưa lọc cấp bậc 27, chuỗi toàn OR 73, chuỗi toàn AND 0.

Ví dụ trên (LinkedIn 2 điểm, chuỗi cân bằng): LinkedIn min(7, 7) = 7, TopCV 3, Facebook 0, Trường 6, Referral 3, **tổng 19**. Số 19 hiện ở thanh trên cùng, thẻ kết quả, màn Lọc CV ("6 trong 19 CV") và tab Phễu. Nếu chuỗi khớp nhiều hơn số liên hệ được (ví dụ khớp 15, LinkedIn 3 điểm chỉ liên hệ được 10), thẻ kết quả ghi rõ "Chuỗi khớp 15 hồ sơ; 3 điểm chỉ đủ liên hệ 10."

Điểm vẫn chấm theo kế hoạch: tiêu chí "Có từ 12 ứng viên đạt" và "Tỷ lệ đạt từ 28%" dùng số dự kiến từ ngân sách, nên trong game ghi là "Kế hoạch đủ 12 người phù hợp".
