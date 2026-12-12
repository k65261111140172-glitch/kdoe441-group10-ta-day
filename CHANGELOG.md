# Change log

## v1.1 – góp ý nội bộ của nhóm (team review, before user testing) · 2026-12-12

### Giao diện chuyên nghiệp hơn, ít “giống AI”
- Gom toàn bộ màu, cỡ chữ, bo góc, đổ bóng vào một file token (`src/styles/tokens.css`); thang màu teal #0F766E và amber #F59E0B được sinh tự động và đã kiểm tra độ tương phản. Lý do: màu sắc nhất quán, dễ sửa ở một chỗ.
- Amber chỉ còn dùng cho đồng hồ trong game, cảnh báo và nhãn “ATS match”. Lý do: màu nhấn dùng tràn lan làm người chơi không biết đâu là điểm cần chú ý.
- Bỏ gradient, đổ bóng trên thẻ, nút bo tròn kiểu viên thuốc, icon trong ô màu, hiệu ứng nảy và đếm số chạy. Đổ bóng chỉ còn ở hộp thoại, thông báo và khung cuộc gọi. Lý do: các chi tiết trang trí này làm sản phẩm trông như do AI tạo.
- Màn hình ATS và dashboard KPI hiển thị dạng bảng/danh sách; bỏ thẻ lồng thẻ. Lý do: dữ liệu dạng bản ghi đọc nhanh hơn trong bảng.
- Nút chính luôn ở góc dưới bên phải, viết theo dạng động từ + đối tượng (“Chốt shortlist”, “Gửi email từ chối”); bỏ dấu chấm than. Lý do: vị trí và cách gọi nhất quán giúp người chơi không phải tìm nút.
- Ô điều khiển (ô nhập, ô chọn) có viền đậm hơn để đạt tương phản 3:1. Lý do: chuẩn tiếp cận WCAG 2.2 AA.

### Giải thích thuật ngữ HR
- Mỗi bước có một câu giải thích ngay dưới tiêu đề; mỗi thuật ngữ được giải thích ngay lần đầu xuất hiện (Hiring Manager, intake, JD, must-have / nice-to-have, sourcing, kênh tuyển dụng, Boolean, ATS và “match %”, shortlist, phone screen, offer, khung lương, thử việc, fulfillment rate, lead time, conversion, candidate experience). Lý do: người chơi là sinh viên năm nhất, nhiều người chưa biết các từ này.
- Phần Boolean có giải thích từng toán tử (AND, OR, NOT, “ngoặc kép”, (ngoặc đơn)) với ví dụ ngay trên vị trí đang tuyển.
- Nút “Thuật ngữ” trên thanh trên cùng mở danh sách đầy đủ, mỗi giải thích dưới 30 chữ. Lý do: tra lại bất cứ lúc nào mà không rời màn hình.

### Phone screen 14:00 làm lại
- Hiện rõ dòng claim trên CV cần kiểm chứng; 6 câu hỏi thuộc 6 kiểu khác nhau (hành vi, kiểm tra kỹ năng, dẫn dắt có/không, thực tế về lương và ngày đi làm, động lực, câu hỏi riêng tư không được phép hỏi); hỏi 3 câu, từng câu một, xem câu trả lời và nhận xét ngay sau mỗi câu. Lý do: bản cũ cho chọn 3 câu một lúc nên người chơi không thấy hệ quả của từng câu.
- 3 ứng viên với 3 claim khác nhau (Excel, số lô hàng, tiếng Anh); mỗi lượt chơi gặp một người theo mã tester, thứ tự câu hỏi cũng thay đổi. Lý do: tránh học thuộc đáp án khi chơi lại.
- Chấm điểm: câu hành vi và kiểm tra kỹ năng được điểm cao nhất; câu thực tế và động lực được một phần; câu dẫn dắt không có điểm; câu riêng tư bị trừ điểm và giải thích vì sao TA không bao giờ được hỏi. Cuối cuộc gọi có mục “Bạn biết được gì” và kết luận claim có đúng không. Bước này tính vào năng lực “Candidate Screening, Assessment & Selection” và “Cross-Cultural & Multi-Level Communication”.

### Xem lại các bước đã làm
- Thanh bước (7 bước) trên cùng: bước đã xong bấm được để xem lại, bước chưa tới bị khóa. Nút “Quay lại bước trước” ở góc dưới bên trái.
- Chế độ xem lại chỉ để đọc, có dòng “Bạn đang xem lại bước này. Lựa chọn đã được ghi nhận.” và nút “Tiếp tục bước X”.
- Mỗi bước có địa chỉ riêng (#/intake, #/sourcing…), nên nút Back của trình duyệt dùng được, tải lại trang không mất tiến độ và không làm lùi đồng hồ. Không mở lại được bài kiểm tra trước sau khi nộp và không nhảy thẳng tới bài kiểm tra sau. Lý do: góp ý của nhóm là người chơi muốn đọc lại phản hồi cũ.

### Khác
- Rút gọn chữ lặp lại (phần kết quả trùng với ghi chú, phần xem trước offer, giải thích đáp án đúng ở màn hình cuối) để bù cho phần giải thích thuật ngữ mới, giữ thời gian chơi trong khoảng 15–20 phút.
- Rút ngắn thời gian chờ “đang gõ” trong chat còn dưới 0,7 giây.
- Sửa lỗi: trình duyệt Chromium mới khiến màn hình bị treo sau khi bấm “Bắt đầu chơi”.

## v1 — 2026-12-11 · Bản thử nghiệm đầu tiên (prototype)

- Kịch bản 7 bước “Một ngày làm TA Executive”: Intake (chat với Hiring Manager), Sourcing (phân bổ 10 điểm cho 5 kênh + chuỗi Boolean), Sàng lọc 6 CV trên ATS giả lập, Phone screen, Xử lý sự cố, Offer & thư từ chối, Dashboard cuối ngày.
- 6 CV được tạo ngẫu nhiên theo mã tester từ bộ dữ liệu giả định, có 3 “bẫy”: CV đẹp nhưng thiếu must-have, CV nhiều buzzword, CV đơn giản nhưng đạt mọi must-have.
- Dashboard KPI (fulfillment rate, time-to-fill so với 15–20 ngày, trải nghiệm ứng viên, stage conversion), bảng 11 năng lực (radar), Myth vs Reality.
- Suy ngẫm (3 câu hỏi) và “30 ngày tới”, luôn bắt đầu bằng việc nhắn cho một TA đang đi làm.
- Pre-test và post-test cùng 5 câu hỏi, 2 câu đánh giá và 1 góp ý mở; so sánh điểm trước/sau.
- Lưu kết quả trên thiết bị, tải CSV, trang quản trị ẩn `#admin`, gửi Google Form (tùy chọn, cấu hình trong `config.js`).
- Trang Hướng dẫn, Change log, Giới thiệu & Ghi công. Giao diện tiếng Việt, chạy offline, tương thích điện thoại.

<!-- Các phiên bản sau (v2, v3…) sẽ được thêm sau mỗi vòng thử nghiệm với người dùng. -->
