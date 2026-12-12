# v1.4: rà soát thứ bậc UX

Ảnh chụp ở thư mục này (1440×900, 1366×768, 390×844). Kết quả kiểm tra tự động: `CHECKS.md`.

## Mỗi màn hình một câu: làm gì, mắt nhìn theo thứ tự nào

| Màn hình | Người chơi cần làm | Thứ tự nhìn (sau khi sửa) |
|---|---|---|
| Khởi động (5 câu) | Chọn 1 đáp án rồi bấm "Tiếp". | Thẻ "Câu n/5" và thanh tiến độ → câu hỏi chữ lớn → các thẻ đáp án → "Tiếp" (có lý do khi chưa bấm được) |
| Intake | Chọn 3 câu hỏi gửi chị Chi Lan. | Thẻ nhiệm vụ "0/3" → khung chat → ô câu hỏi viền teal → hồ sơ vị trí bên phải |
| Sourcing | Làm lần lượt 3 bước: chia điểm, ghép chuỗi Boolean, bấm "Tìm hồ sơ". | Thẻ "Bước n/3" → khối đang làm (viền teal) → khối sau mờ, ghi "Làm bước n trước" → nút "Tìm hồ sơ" |
| Lọc CV | Mở từng CV, chuyển sang Shortlist hoặc Loại kèm lý do. | Thẻ "n/6 CV" → hàng must-have → thẻ CV đầu tiên trong cột Mới (viền teal) → "Chốt shortlist" |
| Phone screen | Hỏi 3 câu, rồi chọn bước tiếp theo. | Thẻ "Câu n/3" → cuộc gọi (phụ đề từng câu) → ô câu hỏi viền teal → sau cuộc gọi: ô "Bước tiếp theo" viền teal |
| Sự cố | Chọn 2 việc xử lý lịch hủy, rồi trả lời chị Chi Lan. | Thẻ "Sự cố n/2" → hộp thoại, đồng hồ màu amber → ô lựa chọn viền teal → nút có lý do |
| Offer | Gửi offer trước 17:30 (giờ màu amber), rồi gửi thư từ chối. | Thẻ nhiệm vụ → cột trái "Thông tin cần dùng" (band, mong muốn, offer bên khác in to) → cột phải 5 khối đánh số, khối cần làm viền teal → "Kiểm tra trước khi gửi" và "Gửi email" (dính khi cuộn) |
| Tổng kết | Chọn 2 chỉ số, rồi đọc kết quả. | Thẻ "Bước 1/2" → 6 chỉ số (viền teal) → "Gửi báo cáo"; sau đó: 4 KPI (chưa đạt thì nền amber) → dòng thời gian |
| Suy ngẫm | Viết ít nhất 1 câu trả lời. | Thẻ "1/2" → ô trả lời đầu tiên viền teal → nút "Làm bài kiểm tra sau" có lý do bấm được |
| Kiểm tra sau | Như bài khởi động, thêm 2 câu góp ý. | Như trên, trang cuối là "Góp ý cho nhóm" và "Nộp bài" |

## Kiểm tra 5 giây

Cách làm: nhìn mỗi ảnh 1366×768 trong 5 giây, ghi lại "phải làm gì", so với câu ở bảng trên. Người làm là Claude, chưa phải người dùng thật; nhóm nên làm lại với 3–5 bạn năm nhất.

- Trước khi sửa: Sourcing có 2 cột ngang hàng nên không rõ làm cột nào trước; Offer có 4 nhóm điều khiển bên trái và bản xem trước bên phải nên mắt nhảy qua lại; Phone screen chỉ có dòng chữ nhỏ "Hỏi đủ 3 câu".
- Sau khi sửa: cả 10 màn hình đều đọc ra đúng việc cần làm từ thẻ nhiệm vụ teal ở góc trên bên trái.
- Còn lại: Offer ở 1366×768 vẫn phải cuộn khoảng 150 px trong cột soạn thư; vì vậy khối "Kiểm tra trước khi gửi" và nút "Gửi email" dính ở cột trái khi cuộn.

## Nielsen: phát hiện và cách sửa

| Nguyên tắc | Vấn đề ở v1.3 | Sửa ở v1.4 |
|---|---|---|
| 1. Hiển thị trạng thái hệ thống | Đối phương trả lời ngay hoặc chỉ có 3 chấm, không biết ai đang gõ | "{Tên} đang nhập…" dưới avatar, tiếng gõ phím, giờ trong game ở mỗi tin; cuộc gọi có sóng âm và phụ đề từng câu |
| 1. Hiển thị trạng thái hệ thống | Nút xám không nói vì sao (lỗi nút "Làm bài kiểm tra sau") | Mọi nút chính bị khóa đều có một dòng chữ đậm bên cạnh nói còn thiếu gì; test tự động kiểm tra không có lớp vô hình che nút |
| 2. Khớp với thế giới thật | Offer là danh sách điều khiển, không giống một email | Soạn thư theo 5 khối của một email offer thật: Lời chào, Vị trí và lương, Ngày bắt đầu, Hạn phản hồi, Người liên hệ |
| 3. Quyền kiểm soát | Bài kiểm tra không quay lại được câu trước | "Quay lại câu n" trong bài kiểm tra; gợi ý "Bắt đầu từ đây" đóng được; "Bỏ qua chờ" vẫn còn |
| 4. Nhất quán | Mỗi màn hình đặt hướng dẫn một kiểu | Một thẻ nhiệm vụ teal duy nhất ở trên cùng mọi màn hình; teal là "làm ở đây", amber chỉ cho thời gian và cảnh báo |
| 5. Phòng lỗi | Gõ Boolean từ đầu dễ sai cú pháp | Nút từ khóa và toán tử chèn đúng chỗ con trỏ, "Dùng chuỗi mẫu", đếm hồ sơ khớp ngay khi gõ |
| 6. Nhận ra thay vì nhớ | Offer phải nhớ band, mong muốn và offer bên khác từ thư ở trên | Cột "Thông tin cần dùng" luôn hiện các con số này, chữ to |
| 8. Tối giản | Sourcing hiện 3 chuỗi ví dụ và 5 kết quả ngay từ đầu | Chỉ còn 1 link "Dùng chuỗi mẫu"; 5 hồ sơ đầu hiện sau khi bấm "Tìm hồ sơ" |
| 9. Giúp nhận ra và sửa lỗi | Lỗi Boolean chỉ có chữ đỏ | Thêm âm báo lỗi nhẹ (âm thanh không bao giờ là tín hiệu duy nhất) |
| 10. Trợ giúp | Thuật ngữ Boolean khó với năm nhất | Vẫn giữ thông báo thuật ngữ và link "Xem cú pháp"; thẻ nhiệm vụ có từ gạch chân chấm mở giải thích |

## ui-ux-pro-max (chỉ dùng phần UX)

Đã chạy `--domain ux` (tour, empty state, validation, modal focus, drag, toast, easing) và `--stack shadcn`, đọc quick-reference §1–3 và pre-delivery checklist trong `pro-rules.md`. Không dùng `--design-system`, không lấy bảng màu hay font của skill.

- Đã sửa: link "Bỏ qua đến nội dung chính"; `scroll-padding` để ô đang focus không bị thanh trên và thanh dưới che; trên màn hình cảm ứng mọi nút cao tối thiểu 44 px; `touch-action: manipulation`; kéo thả CV vẫn có menu "Chuyển" và bàn phím; màu không bao giờ là tín hiệu duy nhất (có dấu check, số, chữ).
- Tương phản cặp màu mới (contrast.py): amber-800 trên amber-50 11,1:1; teal-800 trên teal-50 10,8:1; trắng trên teal-600 5,7:1; chữ đen trên teal-50 16,4:1. Tất cả đạt từ 4,5:1.
- Khác với skill, giữ theo đề bài: nút bị khóa kèm lý do (skill khuyên để nút luôn bấm được rồi báo lỗi); thông báo giữ 6 giây (skill khuyên 3–5 giây) vì người chơi năm nhất đọc tiếng Việt có thuật ngữ tiếng Anh.
- Chưa làm: chế độ tối (game chỉ có giao diện sáng); thử với cỡ chữ hệ thống lớn nhất.
