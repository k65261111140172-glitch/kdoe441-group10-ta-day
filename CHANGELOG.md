# Change log

## v1.10.1: điểm Kiểm tra cuối là số nguyên, 2026-12-18

- **Vấn đề:** Thẻ kết quả ở màn Kiểm tra cuối có thể ghi điểm lẻ, ví dụ "Lúc đầu 0,4/5 → Bây giờ 5/5, ✓ Tăng 4,6 điểm" (gặp trong lượt quay video demo). Theo luật chấm, mỗi câu chỉ được 1 hoặc 0, nên điểm phải là số nguyên từ 0 đến 5. Nguyên nhân: hàm `scoreTest` (src/content/tests.ts) vẫn cho Q4 điểm từng phần, 0,2 cho mỗi nhận định được đánh giá đúng, kể cả nhận định không chọn. Chọn sai Q4 (ví dụ chỉ chọn b) vẫn được 0,4. Chip từng câu và dữ liệu gửi về Sheet đã dùng luật đúng (Q4 chỉ đúng khi chọn đúng a và c), nên chỉ con số trên thẻ là lệch.
- **Thay đổi:** `scoreTest` đếm số câu đúng theo đúng luật của dữ liệu gửi về Sheet: mỗi câu 1 hoặc 0, Q4 chỉ được 1 khi chọn đúng hai nhận định a và c. "Lúc đầu" và "Bây giờ" luôn là số nguyên trên 5; dòng thay đổi là hiệu hai số đó: "Tăng N điểm", "Giữ nguyên" hoặc "Giảm N điểm". Chip từng câu: "Tiến bộ" (sai trước, đúng sau), "Giữ vững" (đúng cả hai lần), "Chưa đúng" (sai lần sau), "Cần xem lại" (đúng trước, sai sau). Tiếng Anh: Improved, Still right, Not yet right, Needs review. Cùng con số này cũng sửa ở file CSV tải về và bảng lượt chơi của trang quản trị (`pre_score`, `post_score`, `score_change`).
- **Lý do:** Người chơi và nhóm thấy cùng một điểm, đúng luật chấm đã công bố.

  Trước và sau (thẻ kết quả, 4 trường hợp): [a trước](docs/screens/v1.10.1-final-a-before.png), [a sau](docs/screens/v1.10.1-final-a-after.png), [b trước](docs/screens/v1.10.1-final-b-before.png), [b sau](docs/screens/v1.10.1-final-b-after.png), [c trước](docs/screens/v1.10.1-final-c-before.png), [c sau](docs/screens/v1.10.1-final-c-after.png), [d trước](docs/screens/v1.10.1-final-d-before.png), [d sau](docs/screens/v1.10.1-final-d-after.png).

Không đổi: luật chấm, mã lựa chọn, nội dung và thứ tự 5 câu hỏi trước và sau, các bước chơi, ⭐ Điểm năng lực, các tab báo cáo, video. Dữ liệu gửi về Sheet không đổi và chưa bao giờ sai: từ v1.6d, `pre` và `post` là 5 số 1/0 theo đúng luật (chỉ `appVersion` thành 1.10.1). Điểm lẻ có từ bản đầu tiên ở file CSV tải về, và hiện trên thẻ kết quả từ v1.6c. Kiểm tra tự động mới: tests/final-score.mjs (5 trường hợp, chặn địa chỉ gửi kết quả, mã TEAM98: điểm, dòng thay đổi và chip ở cả VI và EN, tải lại trang giữa chừng, so dữ liệu chờ gửi với câu trả lời). tests/playthrough.mjs nay chỉ nhận điểm nguyên.

## v1.10: một game, hai ngôn ngữ (nút VI | EN), 2026-12-16

- **Vấn đề:** Bản tiếng Anh là một repo và một trang riêng, chạy phiên bản cũ (chưa có video, điểm giải thích, phễu mới). Hai bản lệch nhau sau mỗi lần sửa.
- **Thay đổi:** Thêm nút chọn ngôn ngữ dạng viên thuốc "VI | EN" ở góc phải thanh trên cùng, có trên mọi màn hình, kể cả màn chào trước khi nhập mã tester. Bấm là toàn bộ giao diện đổi ngay: nút, tiêu đề, hướng dẫn, nhiệm vụ, tình huống, lựa chọn, giải thích, thư từ chối, thẻ thuật ngữ, thẻ chỉ chỗ, báo cáo cuối ngày (6 tab), phần cách tính điểm, câu hỏi trước và sau, thông báo lỗi, chữ trên khung video, aria-label và alt. Đổi giữa chừng giữ nguyên câu trả lời, điểm, bước và đồng hồ. Mặc định tiếng Việt; lựa chọn được nhớ trên máy (localStorage). Đường dẫn `?lang=en` hoặc `?lang=vi` được ưu tiên hơn lựa chọn đã nhớ. `<html lang>` và tiêu đề tab đổi theo. Bản tiếng Anh dùng thuật ngữ HR trong doanh nghiệp FDI (Talent Acquisition, sourcing, screening, Boolean search, JD, ATS, shortlist, Hiring Manager, offer, candidate pipeline); "Sếp Cặp" là "Boss Briefcase". Hai video dùng chung cho cả hai ngôn ngữ, không phụ đề; chỉ chữ trên khung phát video được dịch. Trang Cách tính điểm và Change log có bản tiếng Anh (docs/SCORING.en.md, CHANGELOG.en.md).
- **Thanh trên cùng:** để có chỗ cho nút VI | EN, 2 nút bật tắt nhạc và âm thanh chuyển vào bảng âm lượng (nút thanh trượt cạnh đó, vẫn đủ các công tắc), chữ "Thuật ngữ" trên nút thuật ngữ chỉ còn biểu tượng và số (trình đọc màn hình vẫn đọc tên), nút Hộp thư ẩn dưới 1280 px (tin nhắn vẫn hiện thành thông báo). Thanh vừa khung từ 360 đến 1366 px trở lên ở cả hai ngôn ngữ.
- **Cách làm:** Mọi chữ hiển thị nằm trong file từ điển: chữ giao diện ở src/i18n/ui/*.ts (`vi` và `en`), nội dung ở src/content/*.ts (tiếng Việt) và src/content/en/*.ts (tiếng Anh). Nội dung giữ nguyên mã (id), điểm và thứ tự; chỉ chữ khác nhau. Tính điểm chỉ đọc id và số. `npm run build` chạy thêm 2 kiểm tra và báo lỗi nếu: thiếu hoặc thừa key giữa `vi` và `en`, id hay số khác nhau, chữ tiếng Anh rỗng hoặc còn tiếng Việt (scripts/check-i18n.mjs); còn chữ tiếng Việt viết cứng trong component (scripts/scan-vi.mjs, kết quả phải là 0). Thuật ngữ và quy ước: docs/i18n-glossary.md.
- **Lý do:** Một bản duy nhất để sửa và triển khai; người chơi tự chọn ngôn ngữ.

Không đổi: cách tính điểm, mã lựa chọn và mã câu hỏi, số câu và thứ tự câu hỏi trước và sau, dữ liệu gửi về Sheet (vẫn đúng 14 trường, không thêm trường ngôn ngữ; câu trả lời gửi bằng mã như "b", "a,c"; ô góp ý gửi đúng chữ người chơi gõ), cách đo thời gian, thứ tự màn hình, video, giao diện. Bản tiếng Anh cũ (repo `kdoe441-group10-ta-day-en` và trang GitHub Pages của nó) không còn dùng; repo này không có đường dẫn nào tới nó. Kiểm tra tự động mới: tests/lang.mjs (đường dẫn `?lang=`, tải lại trang, đổi ngôn ngữ giữa nhiệm vụ 2, dữ liệu gửi đi), tests/lang-compare.mjs, và chế độ `LANGCHECK=1` của tests/playthrough.mjs (ở mỗi điểm kiểm tra: chuyển sang EN, không còn tiếng Việt, không tràn chữ, chuyển lại VI không đổi gì).

## v1.9: video mở đầu và video kết, 2026-12-16

- **Vấn đề:** Game vào thẳng 5 câu khởi động và kết thúc bằng bài kiểm tra, chưa có phần dẫn chuyện cho cốt truyện "sinh viên FTU nhập vào cơ thể một TA".
- **Thay đổi:** Thêm 2 video nhóm làm (1280×720, có chữ sẵn trong hình). Video mở đầu (14 giây) phát ngay sau khi bấm "Chấp nhận nhiệm vụ" hợp lệ, trên màn 5 câu khởi động. Video kết (10 giây) phát khi bấm "Tiếp tục: Kiểm tra cuối" ở bước Suy ngẫm, trước bài kiểm tra cuối. Cả hai dùng chung lớp phủ `CutscenePlayer` (src/components/cutscene.tsx): nền tối, thẻ video 16:9 viền mực, Sếp Cặp và chip "Đoạn mở đầu" hoặc "Nhiệm vụ hoàn thành", nút loa, thanh tiến trình cam (chỉ hiển thị). "Bỏ qua" hiện sau 2 giây. "Tiếp tục" chỉ sáng khi video hết, nhấp nháy 2 lần rồi đứng yên. Phím Space tạm dừng, M tắt tiếng, Esc bỏ qua, Enter tiếp tục; Tab không ra khỏi lớp phủ. Video lỗi thì hiện ảnh poster, dòng "Không phát được video" và "Tiếp tục" bấm được ngay. Mỗi lượt chơi chỉ xem mỗi video một lần (tải lại trang, quay lại, "Chơi tiếp" không phát lại); tester mới xem lại từ đầu. Nhạc nền nhỏ lại trong lúc video phát. Video mở đầu tải trước ở màn chào, video kết tải trước từ bước Báo cáo.
- **Lý do:** Mở và kết câu chuyện cho người chơi, nhưng không bao giờ chặn đường: bỏ qua được, và lỗi video không làm kẹt game.

Không đổi: cách tính điểm, mã lựa chọn, câu hỏi trước và sau, dữ liệu gửi về Sheet (không thêm trường nào; kiểm tra tự động so đúng 14 trường như v1.8.3), cách đo thời gian. Thời gian xem video **có** tính vào thời lượng phiên (`durationMin`): đồng hồ bắt đầu lúc bấm "Chấp nhận nhiệm vụ" (trước video mở đầu) và dừng lúc nộp bài kiểm tra cuối (sau video kết), nên một lượt xem hết cả hai video dài thêm khoảng 24 giây. Trong file CSV của trang quản trị, thời gian video mở đầu nằm trong bước khởi động (`pretest`), video kết nằm trong bước Suy ngẫm (`reflection`). Bản tiếng Anh (repo riêng) chưa có video. Kiểm tra tự động mới: tests/cutscene.mjs (chạy bằng Edge vì Chromium của Playwright không có H.264) ở 1280 và 390 px.

## v1.8.3: điểm giải thích ở cuối ngày, thẻ chỉ đúng chỗ, phễu cộng khớp, báo cáo gọn, 2026-12-16

### 1. Giải thích cách tính điểm ngay từ đầu làm rối
- **Vấn đề:** Màn chào có thẻ "Cách tính điểm", và khi vào Intake các thẻ thước đo (điểm, KPI) tự mở liên tiếp. Người chơi chưa làm gì đã phải đọc luật.
- **Thay đổi:** Bỏ thẻ "Cách tính điểm" ở màn chào. Không thẻ thước đo nào tự mở lúc đầu. Thay bằng một gợi ý nhỏ cạnh thanh điểm: "⭐ Điểm của bạn hiện ở đây", tự tắt sau quyết định có điểm đầu tiên. Thước đo vẫn mở thẻ khi rê chuột, chạm hoặc Tab. Dòng điểm nổi giữ như v1.8.2. Giải thích đầy đủ chuyển vào tab "Cách tính điểm" của báo cáo cuối ngày. Thẻ tự mở chỉ còn cho ATS, đồng hồ cuộc gọi và đồng hồ sự cố, đúng lúc chúng xuất hiện.
- **Lý do:** Học luật sau khi đã chơi dễ hơn: người chơi thấy điểm thay đổi theo quyết định của mình, rồi cuối ngày mới đọc vì sao.

### 2. Thẻ giải thích không chỉ vào thứ nó giải thích
- **Vấn đề:** Mỗi loại thẻ (thuật ngữ, thước đo, tooltip, cài đặt âm thanh) tự đặt vị trí riêng. Có thẻ nằm giữa khung LÀM TIẾP, xa thuật ngữ; mũi tên không chỉ vào đâu; ở 390 px có thẻ tràn ra ngoài màn.
- **Thay đổi:** Một component chung `AnchoredCard` (Radix Popover). Đầu mũi tên nằm dưới tâm ngang của thứ được giải thích (lệch tối đa 8 px). Thẻ tự lật và trượt để luôn nằm trong màn hình ở 1366×768 và 390 px, tính lại khi cuộn và đổi cỡ. Thứ được giải thích có viền cam 2 px khi thẻ mở. Mỗi lúc chỉ một thẻ mở; thẻ tự mở xếp hàng, mỗi thẻ gắn vào đúng thuật ngữ của nó. Thẻ không che nút chính của khung LÀM TIẾP; nếu sẽ che thì chuyển sang phía bên kia.
  Các thẻ đã chuyển sang `AnchoredCard`:
  - thẻ thuật ngữ khi rê hoặc chạm (`Term`);
  - thẻ thuật ngữ tự mở lần đầu ("Đã hiểu ✓");
  - thẻ giới thiệu thước đo tự mở: ATS, cuộc gọi, đồng hồ sự cố (cả trong hộp thoại sự cố);
  - thẻ thước đo: ⭐ Điểm năng lực (thanh trên cùng và bản thu gọn), Pipeline, Shortlist, CX, Lead time, chip Điểm bước này, thanh ATS, 3 thanh cuộc gọi, đồng hồ sự cố;
  - tooltip tên bước trên thanh tiến độ;
  - bảng cài đặt âm thanh;
  - mới: gợi ý "Điểm của bạn hiện ở đây", thẻ từng quyết định và thẻ "Cách mở" huy hiệu trong báo cáo.
  Không chuyển: các thuộc tính `title` của trình duyệt chỉ lặp lại chữ đã hiện, và các mục "ℹ Chi tiết" (mở ngay trong trang, không phải thẻ nổi).
- **Lý do:** Thẻ phải chỉ rõ nó nói về chữ nào, và không bao giờ che nút người chơi cần bấm.

### 3. Phễu tuyển dụng không cộng khớp
- **Vấn đề:** Cùng một ngày có 3 con số khác nhau. Thanh Pipeline cộng tất cả ứng viên các kênh, thẻ kết quả Sourcing cộng ứng viên đạt, màn Lọc CV luôn có 6 CV mà không nói lấy từ bao nhiêu. Chuỗi Boolean khớp bao nhiêu hồ sơ cũng không ảnh hưởng gì đến phễu. Ví dụ kế hoạch LinkedIn 2, TopCV 1, Trường 4, Referral 3: thanh ghi 38, thẻ ghi 15, chuỗi khớp 7 nhưng không hiện ở đâu.
- **Thay đổi:** Số hồ sơ chuỗi Boolean khớp nay **là** hàng LinkedIn của phễu: LinkedIn = min(số hồ sơ khớp, số người ngân sách LinkedIn cho phép liên hệ). Kênh khác giữ số ứng viên đạt như trước. Tổng là "N ứng viên phù hợp sau 1 tuần", và đúng số đó hiện ở thanh Pipeline, thẻ kết quả, màn Lọc CV ("Đọc kỹ 6 trong N CV, theo điểm ATS") và tab Phễu của báo cáo. Thẻ kết quả thành "cầu phễu": mỗi kênh một hàng (biểu tượng, tên, số, thanh ngang), hàng LinkedIn ghi "chuỗi Boolean của bạn", rồi tổng và dòng "ATS đã xếp hạng. Trước 14:00 bạn chỉ kịp đọc kỹ 6 CV điểm cao nhất." Nếu chuỗi khớp nhiều hơn số liên hệ được, hàng LinkedIn ghi rõ vì sao bị giới hạn. Tiêu chí "Chuỗi Boolean cân bằng ✗" nói lý do trong một dòng và đưa ví dụ chuỗi cân bằng. Ví dụ trên nay: LinkedIn 7, TopCV 3, Trường 6, Referral 3, tổng 19 ở mọi chỗ. Công thức cũ và mới: [docs/SCORING.md](docs/SCORING.md), mục "Phễu tuyển dụng".
- **Lý do:** Một phễu tuyển dụng phải cộng được từ trên xuống, và người chơi nên thấy chuỗi Boolean của mình thật sự mang về bao nhiêu ứng viên.

Không đổi điểm: điểm Sourcing vẫn chấm theo kế hoạch ngân sách và luật Boolean như v1.8.2, nên hai tiêu chí về số lượng nay ghi là "Kế hoạch đủ 12 người phù hợp" và "Theo ngân sách của bạn". Rủi ro nghỉ sớm và hạng không đổi.

### 4. Báo cáo cuối ngày quá dài
- **Vấn đề:** Báo cáo là một trang dài: hạng, nhận xét, KPI, phễu, 11 thanh năng lực, huy hiệu, ngộ nhận, điểm từng bước, lịch sử điểm. Nhiều thông tin lặp lại ở 2 đến 3 chỗ; người chơi phải cuộn nhiều màn mới tới nút "Suy ngẫm".
- **Thay đổi:** Phần đầu vừa một màn 1366×768: dấu hạng, một dòng kết quả ("Tuyển được 3/4 vị trí trong 16 ngày") và 4 vòng KPI có vạch mục tiêu (Fulfillment, Time-to-fill, CX, Rủi ro nghỉ thử việc), mỗi vòng ✓ Đạt hoặc ⚠ Chưa đạt. Dưới đó là dòng lưu ý nhỏ (chỉ một lần) và 6 tab, mỗi tab tối đa khoảng 40 chữ: Quyết định (7 chấm, bấm để so với TA có kinh nghiệm), Phễu (biểu đồ, % giữa các bậc), Năng lực (cao nhất màu xanh, 2 thấp nhất màu vàng, xem cả 11 khi bấm), Huy hiệu (🔒 kèm cách mở), Tưởng rằng và thực tế (thẻ lật), Cách tính điểm (điểm từng bước trên tối đa, mốc S/A/B, 2 quyết định mất nhiều điểm nhất). Mỗi thông tin chỉ xuất hiện một lần. Khối nổi bật duy nhất là nút sang bước Suy ngẫm.
- **Lý do:** Người chơi nắm kết quả trong vài giây, rồi tự chọn phần muốn xem kỹ.

  Trước và sau (cùng một lượt chơi điểm thấp): [1366 trước](docs/screens/v1.8.3-report-before-1366.png), [1366 sau](docs/screens/v1.8.3-report-after-1366.png), [390 trước](docs/screens/v1.8.3-report-before-390.png), [390 sau](docs/screens/v1.8.3-report-after-390.png).

Không đổi: luật chấm điểm, mã lựa chọn, câu hỏi trước và sau, dữ liệu gửi về Sheet (chỉ `appVersion` thành 1.8.3; Pipeline không nằm trong dữ liệu gửi). Kiểm tra tự động mới (tests/playthrough.mjs): với mọi thẻ nổi, đầu mũi tên nằm trong khung thứ được giải thích và cách tâm tối đa 8 px, thẻ nằm trọn trong màn hình và không che nút chính, ở 1366×768 và 390 px; màn đầu không có thẻ thước đo tự mở; tổng cầu phễu = Pipeline trên thanh = tab Phễu, hàng LinkedIn = số hồ sơ khớp (hoặc có dòng lý do giới hạn), màn Lọc CV ghi đúng "6 trong N"; mỗi tab báo cáo dưới 42 chữ và phần đầu báo cáo không cần cuộn ở 1366×768.

## v1.8.2: lựa chọn có ngữ cảnh, cách tính điểm rõ ràng, 2026-12-16

### 1. Lựa chọn quá ngắn, không đủ ngữ cảnh
- **Vấn đề:** Sau khi rút chữ ở v1.8, nhiều lựa chọn chỉ còn 1 đến 4 chữ ("Hybrid", "Lưu mãi", "Hỏi lại", nút thử việc chỉ ghi "30"). Người chơi không biết mình đang chọn gì nếu không mở "Chi tiết", và lựa chọn đúng dễ đoán vì nó thường dài hơn.
- **Thay đổi:** Mỗi quyết định có một dòng tình huống (tối đa 20 chữ, viền cam bên trái) ngay trên các lựa chọn. Mỗi lựa chọn là một câu 8 đến 20 chữ, có sẵn con số cần biết (hạn 30 ngày, khung 12 đến 15 triệu, 48 giờ…). Kênh sourcing ghi tên kênh và một dòng số liệu: số hồ sơ mỗi điểm, tỷ lệ đạt. Thẻ câu hỏi intake và phone screen hiện chính câu hỏi thay vì tên loại câu. Độ dài các lựa chọn trong cùng một quyết định gần bằng nhau; lựa chọn đúng không còn là câu dài nhất (kiểm tra ở Intake, Sự cố, lý do loại CV, xử lý dữ liệu). Nhãn, nút, chip và tên bước vẫn 1 đến 4 chữ.
- **Lý do:** Lựa chọn phải tự đứng được: đọc là hiểu hậu quả, không cần mở thêm gì, và không đoán được đáp án qua độ dài.

Giới hạn 60 chữ nay chỉ áp dụng cho chữ hướng dẫn và lời kể. Dòng tình huống, lựa chọn, thẻ thuật ngữ và thẻ thước đo không tính vào 60 chữ, nhưng cả màn quyết định nên dưới khoảng 150 chữ.

| | v1.8.1 | v1.8.2 |
|---|---|---|
| Lựa chọn dưới 6 chữ | 50 | 0 |
| Số chữ của một lựa chọn | 0 đến 7 | 10 đến 19 |
| Quyết định có dòng tình huống | 0/15 | 15/15 |

Số chữ trên màn quyết định (1366×768, chữ hướng dẫn / cả màn gồm tình huống và lựa chọn, không tính CV, thư, JD): Intake 44/154, Sourcing 42/142, Lọc CV 37/56, Phone screen 40/153, Offer soạn thư 45/182, Báo cáo 26/130. Offer vượt 150 vì một màn có 3 quyết định (lương, ưu đãi, thử việc).

### 2. Không biết điểm tính thế nào
- **Vấn đề:** Thanh điểm trên cùng không có tên, không có số; người chơi không biết vì sao điểm tăng hay giảm, và hạng S/A/B/C dựa vào đâu.
- **Thay đổi:** Mọi luật chấm điểm được viết lại bằng tiếng Việt dễ hiểu trong [docs/SCORING.md](docs/SCORING.md), đọc được ngay trong game ở trang "Cách tính điểm". Thanh trên cùng có tên "⭐ Điểm năng lực", con số (ví dụ 120/1030) và vạch mốc hạng B. Mọi thước đo (điểm, điểm bước, Pipeline, Shortlist, CX, Lead time, ATS, 3 thanh cuộc gọi, đồng hồ sự cố) đều có tên; rê chuột, chạm hoặc Tab vào là mở thẻ giải thích: đo gì, tăng giảm bao nhiêu, thế nào là "Đạt". Lần đầu một thước đo xuất hiện, thẻ của nó tự mở một lần trong khung LÀM TIẾP ("Đã hiểu ✓"). Mỗi lần điểm đổi, một dòng ngắn hiện dưới thanh khoảng 3 giây, ví dụ "+50 Điểm năng lực: hỏi hạn nhận việc, lộ yêu cầu 30 ngày"; mọi dòng nằm trong "Lịch sử điểm" và cộng lại đúng bằng số trên thanh. Màn chào có thẻ "Cách tính điểm" 3 dòng. Báo cáo cuối ngày có điểm từng bước (09:00 đến 17:45) trên tối đa, 2 quyết định mất nhiều điểm nhất, và các mốc S ≥85%, A ≥70%, B ≥50% cạnh hạng.
- **Lý do:** Người chơi học được nghề khi thấy ngay mỗi quyết định được bao nhiêu điểm và vì sao.

Không đổi: luật chấm điểm, mã lựa chọn, đáp án đúng, câu hỏi trước và sau, dữ liệu gửi về Sheet. Số trên thanh bây giờ có thể âm (trước đây thanh dừng ở 0) để luôn khớp với tổng Lịch sử điểm; hạng vẫn tính như cũ. Kiểm tra tự động mới (tests/playthrough.mjs): không lựa chọn nào dưới 6 chữ, quyết định nào cũng có dòng tình huống, thước đo nào cũng có tên và mở thẻ bằng chuột lẫn bàn phím, tổng các dòng điểm đã hiện bằng số cuối trên thanh.

## v1.8.1: thư từ chối khớp với lựa chọn dữ liệu, 2026-12-15

- **Vấn đề:** thư từ chối ghi "hồ sơ sẽ được lưu lại" dù người chơi chọn xóa dữ liệu. Dòng "Dữ liệu ứng viên: …" còn nằm trong thân thư như một phần của email.
- **Thay đổi:** câu về dữ liệu lấy theo lựa chọn, bỏ dòng ghi chú khỏi thân thư. Mỗi cách xử lý dữ liệu có đúng một câu, viết ở một chỗ duy nhất trong mã (src/content/offer.ts). Mẫu thư chỉ còn phần mở và phần kết, không tự ghi câu về dữ liệu. Lựa chọn hiện thành nhãn nhỏ "🗂 Xóa khi kết thúc" phía trên tờ thư. Chưa chọn thì thư không có câu về dữ liệu và nút gửi khóa với lý do "Còn thiếu: cách xử lý dữ liệu". Thư đã gửi xem lại được trong "Chi tiết" ở phần kết quả, giống hệt bản xem trước. Chọn lưu mãi hoặc gửi đối tác thì thư cũng ghi đúng như vậy, để người chơi thấy hậu quả trong chính lá thư của mình.
- **Lý do:** thư phải khớp với quyết định của người chơi, và đúng tinh thần luật bảo vệ dữ liệu cá nhân.

Không đổi: cách tính điểm, mã lựa chọn, dữ liệu gửi về Sheet. Chỉ nhãn và câu nhận xét của hai mẫu thư bỏ phần nói về lưu hồ sơ, vì câu đó nay thuộc về lựa chọn dữ liệu. Kiểm tra tự động mới (tests/letters.mjs): với từng cách xử lý dữ liệu, thư xem trước có đúng câu của lựa chọn đó, không có câu của lựa chọn khác, và thư đã gửi giống hệt; email offer đổi theo lương, ưu đãi và số ngày thử việc.

## v1.8: sau khi test với người dùng, 2026-12-15

Giao diện mới "Startup Mission": bạn là sinh viên FTU nhập vào cơ thể một TA, có 1 ngày thử việc để đạt KPI. Mọi màn, mọi quyết định, cách tính điểm, câu hỏi trước và sau, dữ liệu gửi về Sheet đều giữ nguyên.

### 1. Quá nhiều chữ
- **Vấn đề:** Sau đợt test 12/12, góp ý nội bộ của nhóm: mỗi màn quá nhiều chữ, người chơi phải đọc lâu mới biết cần làm gì. Màn Intake có 485 chữ, Kiểm tra cuối có 508 chữ.
- **Thay đổi:** Mỗi màn tối đa 60 chữ. Mỗi bước chia thành các phần nhỏ, chỉ phần đang làm được mở trong khung "LÀM TIẾP" với đúng một nút chính. Lời thoại dài được rút gọn, bấm ▶ để xem hết. Giải thích và số liệu chi tiết nằm sau "ℹ Chi tiết". Thông báo ngắn hiện ở góc màn hình.
- **Lý do:** Người chơi nhìn một chỗ, làm một việc, nên đi nhanh hơn và không bỏ sót bước.

Số chữ nhìn thấy trên màn hình (1366×768, chỉ tính từ có chữ cái, không tính CV, thư và tài liệu trong game):

| Màn hình | v1.6d | v1.8 |
|---|---|---|
| Chào mừng | 69 | 62 |
| Khởi động (1 câu) | 58 | 63 |
| Intake | 485 | 51 |
| Sourcing | 329 | 55 |
| Lọc CV, mở CV | 131 | 60 |
| Lọc CV, kết quả | 122 | 59 |
| Phone screen, kết quả | 436 | 53 |
| Sự cố | 255 | 53 |
| Offer, soạn thư | 164 | 58 |
| Offer, phản hồi | 202 | 58 |
| Offer, thư từ chối | 160 | 58 |
| Offer, kết quả | 375 | 60 |
| Báo cáo cuối ngày | 131 | 59 |
| Suy ngẫm | 243 | 57 |
| Kiểm tra cuối (5 câu, giữ nguyên) | 420 | 335 |
| Kiểm tra cuối, kết quả | 508 | 54 |
| Cảm ơn | 50 | 60 |
| **Tổng** | **4138** | **1255** |

Màn mới tách ra trong v1.8: Intake đang hỏi 44, Phone screen đang gọi 92, Suy ngẫm kế hoạch 53. Còn vượt 60 chữ: câu hỏi khởi động và kiểm tra cuối (giữ nguyên nội dung), và lúc ứng viên trả lời dài trong cuộc gọi phone screen.

### 2. Giao diện nhạt
- **Vấn đề:** T07: "hơi thiếu màu… element quan trọng có màu background nổi thì dễ nhìn hơn" và "hơi thiếu màu".
- **Thay đổi:** Bảng màu cam, bơ, hồng, bạc hà trên nền kem, viền đậm và bóng kiểu sticker. Linh vật Sếp Cặp giao nhiệm vụ. Thanh trên cùng có đồng hồ, các bước, XP và KPI. Khung đang làm có nền trắng, viền đen và bóng cam để nổi nhất màn. Font Baloo 2, Be Vietnam Pro, JetBrains Mono đóng gói sẵn trong trò chơi. Có huy hiệu và dấu S, A, B, C ở báo cáo cuối ngày. Thêm nút "Giảm chuyển động".
- **Lý do:** Phần quan trọng có màu nền nổi để mắt tìm thấy ngay, đúng như T07 góp ý.

### 3. Không để ý thuật ngữ
- **Vấn đề:** T04: "không hiểu mấy thuật ngữ là gì nên không hiểu một số câu hỏi". Bảng thuật ngữ có sẵn nhưng người chơi không nhận ra.
- **Thay đổi:** Lần đầu gặp một thuật ngữ, thẻ "MỚI" tự mở ngay cạnh, có định nghĩa và ví dụ. Bấm "Đã hiểu ✓" để nhặt thẻ, thẻ bay lên ô "📖 x/20" trên thanh trên cùng. Báo cáo cuối ghi số thẻ đã nhặt, nhặt đủ được huy hiệu "Từ điển sống". Có thể tắt "Tự mở giải thích thuật ngữ" trong cài đặt.
- **Lý do:** Giải thích hiện đúng lúc cần, người chơi không phải tự đi tìm.

### Khác
- Âm thanh hệ thống mới được tạo bằng Web Audio ngay trong trò chơi (không tải được bộ âm thanh Kenney). Nhạc nền và cài đặt âm thanh giữ nguyên.
- Trang Ghi công và public/SOURCES.md liệt kê font, linh vật, hình minh hoạ và âm thanh mới.
- Kiểm tra tự động: mỗi màn đúng 1 khung "LÀM TIẾP" và 1 nút chính, đếm chữ, axe, ảnh làm mờ để thấy chỗ nổi nhất, chơi bằng bàn phím, giảm chuyển động, 1366, 1440 và 390.

## v1.6d – gửi kết quả trước–sau về Google Sheet, 2026-12-12

### Kiểm tra cuối
- Sau 5 câu hỏi, trước nút "Nộp bài": 2 câu đánh giá (mỗi câu 5 nút 1–5) "Trải nghiệm này hữu ích với bạn ở mức nào?" và "Bạn muốn tìm hiểu thêm về nghề TA ở mức nào?", cùng ô "Góp ý ngắn (không bắt buộc, đừng ghi tên)", tối đa 300 ký tự. Hai câu này chuyển từ màn Suy ngẫm về đây.
- "Nộp bài" bấm được khi đủ 5 câu và 2 câu đánh giá; dòng chữ đậm bên cạnh ghi phần còn thiếu, ví dụ "Còn thiếu câu 4, 5 và 2 câu đánh giá".

### Gửi kết quả về Google Sheet
- Khi bấm "Nộp bài", trò chơi tạo một dòng kết quả: mã phiên ngẫu nhiên, mã tester (T01…, hoặc TEAM01… cho lượt nhóm chạy thử), phiên bản, giờ bắt đầu và nộp bài, số phút, đúng/sai từng câu trước và sau (câu 4 chỉ đúng khi chọn đúng 2 nhận định đúng), đáp án đã chọn, 2 điểm đánh giá, góp ý, loại thiết bị (desktop hoặc mobile). Không gửi tên, email hay số điện thoại.
- Dòng kết quả luôn được lưu trên máy trước ("hàng chờ kết quả"), rồi gửi ngầm. Mất mạng thì giữ lại và tự gửi lại khi mở lại trò chơi hoặc khi có mạng trở lại. Trang cảm ơn hiện ngay, không chờ mạng.
- Địa chỉ gửi nằm trong src/config.js (RESULTS_ENDPOINT). Phần gửi Google Form cũ vẫn còn trong mã nhưng đã tắt (FORM_ENABLED = false).
- Màn chào mừng nhận mã TEAM01… cho nhóm chạy thử.

### Trang quản trị (#admin)
- Mỗi phiên có trạng thái Đã gửi, Chưa gửi hoặc Chưa xong; nút "Gửi lại tất cả" gửi lại mọi lượt đã xong (Sheet bỏ qua mã phiên đã có).
- CSV có thêm các cột giống dòng gửi đi: session_uuid, app_version, duration_min, pre_correct, post_correct, device, sheet_status.

### Kiểm tra tự động
- Bài chơi thử bắt mọi yêu cầu gửi tới Google Sheet và kiểm tra dòng gửi đi: đúng các trường, mã phiên dạng UUID, đúng/sai từng câu, đánh giá, thiết bị theo bề rộng màn hình, đúng một lần gửi. Mặc định không gửi thật; SHEET=live mới gửi vào Sheet.
- Chạy thật: TEAM01 (chỉ bàn phím, 1366, nộp bài khi mất mạng rồi có mạng lại: gửi đúng 1 lần) và T99 (390). Sheet xác nhận đã có dòng TEAM01.

## v1.6c – kiểm tra cuối và trang cảm ơn, 2026-12-12

### Cuối game, đúng thứ tự này
- Báo cáo cuối ngày → Suy ngẫm → Kiểm tra cuối → Cảm ơn. Bỏ màn "Kết quả" riêng. Nhãn nút lấy từ danh sách bước: "Tiếp tục: Suy ngẫm", "Tiếp tục: Kiểm tra cuối".
- Hai câu chấm điểm và góp ý cho nhóm (không bắt buộc) chuyển sang màn Suy ngẫm, vẫn lưu vào CSV như trước.

### Kiểm tra cuối: một trang
- Cả 5 câu trên cùng một trang, đánh số, mỗi đáp án là một ô rộng hết khung; ô đã chọn có viền teal, nền teal nhạt và dấu tích. Câu hỏi, đáp án và đáp án đúng giữ nguyên như bài khởi động.
- "Đã trả lời 3/5" ở thẻ nhiệm vụ. "Nộp bài" (góc dưới bên phải) chỉ bấm được khi đủ 5 câu; nếu chưa đủ, dòng chữ đậm bên cạnh ghi "Còn thiếu câu 4, 5", bấm vào sẽ cuộn tới câu thiếu đầu tiên.
- Sau khi nộp, ngay trên trang: "Trước: X/5" và "Sau: Y/5" cạnh nhau, các câu đúng hơn lúc đầu, các câu còn sai kèm đáp án đúng trong một dòng. Kết quả lưu ngay (máy này, CSV, Google Form nếu có). Rồi một nút "Hoàn thành".

### Trang cảm ơn
- "Cảm ơn bạn đã trải nghiệm một ngày làm Talent Acquisition Executive.", một dòng việc nên làm trong 30 ngày tới, nút "Về màn hình chính" (chính) và "Tải kết quả" (CSV). Nhạc vẫn chạy.
- Địa chỉ riêng #/thank-you. Tải lại trang vẫn ở trang cảm ơn.

### Lỗi: chơi xong lại quay về đầu
- Nguyên nhân 1: các nút chính ở cuối game nằm cùng một chỗ (góc dưới bên phải). Bấm đúp vào nút "Nộp bài" hoặc "Tiếp tục" thì lần bấm thứ hai rơi vào nút của màn sau; ở trang cảm ơn nút đó là "Về màn hình chính", nên người chơi bị đưa về màn đầu mà không thấy trang cảm ơn. Nay ở các màn cuối, lần bấm thứ hai của một cú bấm đúp bị bỏ qua, nên không thể "lỡ tay" qua trang cảm ơn. Bấm một lần hoặc dùng bàn phím vẫn chạy ngay.
- Nguyên nhân 2: hàm sang bước sau tính "vị trí hiện tại + 1". Với một bước không còn trong danh sách (lượt chơi lưu từ bản cũ), vị trí là −1 nên bước sau là bước đầu tiên: trò chơi tự chạy lại từ bài khởi động. Nay hàm chỉ đi tới, ở bước cuối thì không làm gì, và bước cũ được chuyển sang bước mới tương ứng khi mở lại.
- Nguyên nhân 3: tải lại trang cảm ơn trong một thẻ mới đưa về màn chào mừng. Nay #/thank-you luôn mở lại lượt đã xong.
- Sửa thêm: ngay sau mỗi nút "Tiếp tục", trong một khoảnh khắc trò chơi hiện lại bước vừa xong ở chế độ xem lại và ẩn bước mới, nên người dùng bàn phím có thể mất con trỏ (gõ phím không vào ô trả lời). Nay bước mới hiện ngay.
- "Về màn hình chính" chỉ bỏ lượt đang chơi; mọi lượt đã lưu vẫn còn cho trang quản trị xuất CSV. Lượt mới chỉ bắt đầu khi người chơi sau bấm "Bắt đầu". Lượt đã xong không còn hiện thẻ "Xem kết quả" cho người chơi sau.

### Sourcing trên điện thoại
- Số "ứng viên, phù hợp" của mỗi kênh có lúc chồng lên tên kênh ở màn hình 390. Nay luôn nằm ở cột bên phải.

### Kiểm tra tự động
- Chơi từ màn chào mừng tới trang cảm ơn hai lần trên cùng một "máy" (một lần chỉ dùng bàn phím ở 1366, một lần ở 390 có bấm đúp "Hoàn thành"), tải lại ở trang cảm ơn, về màn hình chính, bắt đầu lượt mới, rồi xuất CSV ở trang quản trị: có cả hai lượt đã xong.

## v1.6b – sửa lỗi, 2026-12-12

### Phần v1.5 còn thiếu, nay đã làm
- Nhạc nền chạy trên mọi màn hình (bài khởi động, suy ngẫm, bài kiểm tra cuối, kết quả), bắt đầu khi bấm "Bắt đầu". Trước đây chỉ có trong 7 bước làm việc.
- Bước Offer làm lại: thẻ nhiệm vụ "Bước 1/2" và "Bước 2/2", các mục đánh số 1–3, thanh lương dạng trục số (band, offer bên khác 15,5, ứng viên mong muốn 16,5), email xem trước cập nhật ngay khi chọn, nút gửi ở góc dưới bên phải email.
- Cuối game: Suy ngẫm → "Xem bạn đã hiểu thêm bao nhiêu" (bài kiểm tra cuối) → Kết quả → Lời cảm ơn → "Về màn hình chính".

### Offer: không còn chữ bị che
- Nguyên nhân: cột trái ("Thông tin cần dùng" và "Kiểm tra trước khi gửi") dính cố định khi cuộn (sticky), nên đè lên thư trả lời của ứng viên. Bỏ sticky, bỏ thẻ kiểm tra; nút "Đã gửi" giờ nằm đúng chỗ nút gửi trong email.
- Sau khi gửi, thư trả lời của ứng viên (ảnh đại diện, giờ trong game, trích dẫn) thay cho thẻ nhiệm vụ ở trên cùng, kèm một câu hậu quả: teal khi kết quả tốt, amber khi ứng viên từ chối hoặc cần xem lại. Trang tự cuộn lên để thấy thư.

### Báo cáo cuối ngày gọn hơn
- Trên cùng: "2/4 vị trí, 25 ngày" chữ lớn và một dòng "Cần luyện: …". Bỏ câu dài và thẻ hướng dẫn.
- 4 thẻ chỉ số chỉ còn tên, con số lớn và Đạt/Chưa đạt. Mục tiêu và giải thích chuyển vào tooltip; bỏ thanh tiến độ.
- "Cần xem lại" chỉ hiện các quyết định cần xem lại (tối đa 3 thẻ), mỗi thẻ có giờ, tên bước, một câu và "Xem cách TA có kinh nghiệm làm" (đóng sẵn). Các quyết định tốt gom vào một dòng "N quyết định tốt".
- "Năng lực" chỉ hiện 3 ô: mạnh nhất (teal) và 2 yếu nhất (amber), có "Xem tất cả năng lực". Ghi chú về điểm nằm trong tooltip cạnh tiêu đề.

### Nhãn nút "Tiếp tục"
- Mọi nút sang bước sau lấy tên từ một nơi duy nhất (danh sách bước): "Tiếp tục: {tên bước sau}". Sau báo cáo là "Tiếp tục: Suy ngẫm". Khi thêm bước mới, nhãn tự đúng.
- Khi xem lại một bước cũ, nút "Tiếp tục" đi tới bước kế tiếp (giống "Quay lại" đi lùi), không còn nhãn "Tiếp tục: Kiểm tra sau".
- Bài kiểm tra cuối chỉ vào được từ màn Suy ngẫm qua nút "Xem bạn đã hiểu thêm bao nhiêu".

### Kiểm tra tự động
- Ở mỗi màn hình và trạng thái (1440×900, 1366×768, 390), bài chơi thử kiểm tra không có hai khối chữ nào đè nhau và không có chữ bị cắt trong khung ẩn phần thừa, ở vị trí hiện tại và khi cuộn xuống cuối.
- Chơi tới màn cảm ơn rồi về màn hình chính.

## v1.6 – báo cáo cuối ngày, 2026-12-12

### Một câu kết quả ở trên cùng
- Câu kết quả chữ to, tạo từ chính lượt chơi: "Bạn tuyển được 3/4 vị trí trong 14 ngày. Mạnh nhất: sàng lọc. Cần luyện: giao tiếp." Bên cạnh vẫn có nhãn "Số liệu giả định".
- Bỏ câu phụ "Báo cáo đúng trọng tâm…"; hướng dẫn còn một dòng ngắn: "Xem kết quả và mở dòng cần xem lại."

### 4 chỉ số gọn hơn
- Mỗi thẻ có giá trị (đếm lên một lần), mục tiêu, thanh nhỏ so giá trị với mục tiêu (vạch đen là mốc mục tiêu) và trạng thái có biểu tượng kèm chữ Đạt hoặc Chưa đạt.
- Chỉ thẻ chưa đạt có nền amber; thẻ đạt giữ nền trắng với dấu check teal. Số thập phân dùng dấu phẩy (4,5/5).

### "Quyết định của bạn" thay cho dòng thời gian
- 6 dòng từ 09:00 đến 17:00, mỗi dòng có đánh giá đúng với lựa chọn thật: Tốt (check teal), Tạm được (gạch ngang), Cần xem lại (cảnh báo amber), kèm một câu hậu quả, ví dụ "Chưa hỏi band, đến bước offer mới biết khung lương".
- Dòng "Cần xem lại" lên đầu, xếp theo mức tốn kém (offer và intake trước). 2 dòng quan trọng nhất mở sẵn với "TA có kinh nghiệm sẽ…"; các dòng khác đóng, bấm hoặc dùng bàn phím để mở.

### Năng lực dạng thanh ngang
- Thay biểu đồ radar 11 trục tiếng Anh bằng danh sách thanh ngang tên tiếng Việt ngắn (Tìm nguồn ứng viên, Sàng lọc, …, Kỷ luật & thời gian), có số %. Mạnh nhất màu teal, 1–2 năng lực yếu nhất màu amber. Tên tiếng Anh đầy đủ hiện khi rê chuột hoặc focus.

### Khác
- Phễu tuyển dụng và "Tưởng rằng và thực tế" gom vào mục "Xem thêm", đóng sẵn; mở ra thì cuộn tới và hiện đủ, không bị thanh dưới che.
- Nút chính đổi thành "Tiếp tục: Suy ngẫm", đúng với bước tiếp theo. Câu hướng dẫn không còn nhắc tên bước sau, nên khi xem lại thì nút "Tiếp tục" chỉ đúng nơi bạn đang chơi dở.
- Cả màn hình vừa 1366×768 không cần cuộn (cả lượt chơi tốt nhất lẫn kém nhất).
- Bài chơi thử tự động kiểm tra: có câu kết quả, 4 thẻ chỉ số, dòng cần xem lại đứng đầu và mở sẵn, mọi dòng mở và đóng được bằng bàn phím, "Xem thêm" không bị che.

## v1.4 – góp ý nội bộ của nhóm, 2026-12-12

### Sửa lỗi nút "Làm bài kiểm tra sau"
- Màn Suy ngẫm: nút giờ nói rõ vì sao chưa bấm được ("Viết ít nhất 1 câu trả lời để tiếp tục", bấm vào thì nhảy tới ô trả lời), ô cần viết có viền teal. Không tái hiện được lỗi trên máy nhóm (chuột và cảm ứng, 1366 và 390); nguyên nhân có thể là điều kiện tối thiểu 3 ký tự bị ẩn và bàn phím điện thoại đóng làm trang dịch chuyển.
- Quy tắc mới cho mọi màn hình: nút bị khóa luôn có một dòng chữ đậm bên cạnh nói còn thiếu gì, và không bao giờ bị lớp vô hình che. Bài chơi thử tự động kiểm tra điều này ở mỗi nút chính và chơi tới hết bài kiểm tra sau.

### Màu dẫn mắt
- Mỗi màn hình có đúng một thẻ nhiệm vụ teal ở trên cùng bên trái (viền trái 3 px, số bước, chữ đậm). Việc cần làm tiếp có viền teal và nền teal nhạt; phần đã xong có dấu check teal.
- Amber chỉ dùng cho thời gian, cảnh báo và thay đổi: đồng hồ, hạn 17:30 ở Offer, thanh giờ ở Sự cố, offer bên khác, KPI chưa đạt.
- Số quan trọng to hơn, đậm 600; tiêu đề mục rõ hơn. Không gradient, không phát sáng. Các cặp màu mới đều từ 5,7:1 trở lên.

### Nhạc và âm thanh
- Nhạc nền lo-fi chỉ phát trong 7 bước chơi (không phát ở 2 bài kiểm tra và Suy ngẫm), âm lượng nhỏ, vào và ra từ từ, nhỏ hẳn khi đang gọi điện và khi có tiếng gõ phím.
- Âm thanh khi gõ, nhận tin, gửi tin, thả thẻ CV, chuông điện thoại, nối máy, thông báo, hoàn thành bước và lỗi nhẹ.
- Bật sẵn sau khi bấm "Bắt đầu". Thanh trên có 2 nút Nhạc và Âm thanh, cùng bảng chỉnh âm lượng; lựa chọn được lưu lại. Âm thanh không bao giờ là tín hiệu duy nhất.
- Tất cả file là CC0 (Kenney, Unicae Games, qubodup); chuông điện thoại tự tạo bằng Web Audio API. Danh sách ở trang Ghi công và `public/SOURCES.md`. Thiếu file thì game tự tạo âm thanh thay thế, không lỗi.

### Bài kiểm tra: mỗi màn hình một câu
- "Câu 2/5" kèm thanh tiến độ, câu hỏi chữ lớn, đáp án là thẻ rộng có dấu check khi chọn. "Tiếp" bấm được sau khi trả lời, "Quay lại" về câu trước, câu cuối là "Nộp bài". Chuyển câu trượt nhẹ (chỉ mờ dần khi bật giảm chuyển động). Câu hỏi, đáp án và cách chấm giữ nguyên.

### Tin nhắn và cuộc gọi có nhịp thật
- Chat: "{Tên} đang nhập…" dưới avatar kèm tiếng gõ, thời gian chờ theo độ dài tin (0,9–2,5 giây), tin hiện ra với tiếng "đã nhận" và giờ trong game. Vẫn có "Bỏ qua chờ" và cài đặt "Hiện tin nhắn ngay".
- Cuộc gọi: chuông, tiếng nối máy, câu của bạn hiện trước ("Bạn: …"), rồi "{Tên} đang trả lời…" với sóng âm và phụ đề từng câu.

### Sourcing: 3 bước đánh số
- Bước 1 chia điểm (có "Còn lại"), bước 2 ghép chuỗi Boolean, bước 3 bấm "Tìm hồ sơ". Chỉ bước đang làm được làm nổi; bước sau mờ đi và ghi "Làm bước n trước".
- Bộ ghép chuỗi: nút từ khóa trong JD ("xuất nhập khẩu", "import export", IELTS, Excel, senior) và toán tử AND, OR, NOT, ( ), " " chèn vào đúng chỗ con trỏ; vẫn gõ tay được; "Dùng chuỗi mẫu"; đếm hồ sơ khớp ngay khi gõ; báo lỗi dễ hiểu. Lần đầu có gợi ý "Bắt đầu từ đây" (đóng được).

### Thứ bậc trên từng màn hình
- Offer làm lại: cột trái "Thông tin cần dùng" (band, mong muốn, offer bên khác, ngày có thể bắt đầu) và "Kiểm tra trước khi gửi"; cột phải soạn thư theo 5 khối đánh số. "Gửi email" chỉ bấm được khi đủ, nếu chưa thì ghi rõ còn thiếu gì. Thư từ chối cũng có thẻ nhiệm vụ riêng.
- Intake, Lọc CV, Phone screen, Sự cố, Tổng kết theo cùng cách: thẻ nhiệm vụ có số đếm, việc tiếp theo viền teal, nút có lý do khi bị khóa.
- Ghi chú rà soát (mỗi màn hình một câu, kiểm tra 5 giây, nguyên tắc Nielsen) ở `screenshots/v1.4/UX-AUDIT.md`.

### Khác
- Link "Bỏ qua đến nội dung chính", nút cao tối thiểu 44 px trên màn hình cảm ứng, ô đang nhập không bị thanh trên và thanh dưới che.
- Bài chơi thử tự động: bàn phím, giảm chuyển động, tắt âm thanh (kiểm tra cài đặt còn sau khi tải lại), quay lại giữa chừng, và chạy khi thiếu file âm thanh. Ảnh chụp ở `screenshots/v1.4`.
- Thời gian chơi: ở tốc độ thật, tổng thời gian chờ theo kịch bản (gõ, nối máy, phụ đề) khoảng 1 phút cho cả lượt; số chữ trên màn hình gần như không đổi so với v1.3 (khoảng 3.200 chữ, không tính 2 bài kiểm tra), nên ước tính vẫn 15–20 phút. Cần đo lại với người chơi thật.

## v1.3 – góp ý nội bộ của nhóm (trước khi test với người dùng), 2026-12-12

### Đọc ít hơn, nhìn rõ hơn
- Mỗi bước còn khoảng 15 chữ hướng dẫn, phản hồi tối đa 2 câu. Chữ trên các màn hình chơi giảm khoảng một nửa (đo bằng Playwright: khoảng 5.600 xuống khoảng 3.000 chữ, không tính 2 bài kiểm tra).
- Mỗi bước vừa một màn hình laptop 1366×768 và 1440×900; trên điện thoại nút chính luôn ở thanh dưới.
- Chữ phụ đổi sang gần đen (tương phản từ 7:1), bỏ chữ xám nhạt, bỏ dấu chấm giữa dùng làm dấu phân cách, bỏ dấu chấm than; nút bắt đầu bằng động từ.
- “Nhóm 10” chỉ còn ở chân trang Welcome và trang Ghi công.
- Font: Inter Variable cho giao diện, JetBrains Mono cho chuỗi Boolean, Source Serif 4 cho CV; bỏ Be Vietnam Pro. Chữ thân 15–16px, số dạng bảng.

### Thanh trên cùng và điều hướng
- Một hàng cao 56px: đồng hồ bên trái, 7 chấm bước ở giữa, KPI, Thuật ngữ, hộp thư và âm thanh bên phải. Điện thoại: menu “Bước n/7”.
- Đồng hồ nhảy theo mốc 09:00, 10:30, 13:00, 14:00, 15:45, 17:00 (có hiệu ứng số chạy). KPI có chip +/− khi thay đổi.
- Nút “Quay lại” góc dưới bên trái; xem lại bước cũ ở chế độ chỉ đọc. Tải lại trang giữa chừng không mất lựa chọn đang làm dở.

### Thuật ngữ
- Bảng thuật ngữ dạng side sheet, mỗi mục dưới 30 chữ. Thuật ngữ mới có số đếm trên nút, thông báo 4 giây và nhãn “Mới”; từ có gạch chân chấm mở giải thích, dùng được bằng bàn phím.

### Các bước chơi
- Intake: avatar, dấu “đang gõ”, nút “Bỏ qua chờ”, hồ sơ vị trí tự điền khi hỏi đúng.
- Sourcing: thanh trượt với số ứng viên cập nhật ngay; ô Boolean chạy thật trên 80 hồ sơ mẫu (AND, OR, NOT, ngoặc kép, ngoặc đơn), báo “N hồ sơ khớp”, 5 kết quả đầu, lỗi cú pháp dễ hiểu.
- Lọc CV: CV tiếng Anh kiểu Harvard trên trang A4; bảng kanban Mới, Sàng lọc, Phone screen, Shortlist, Loại kéo thả được bằng chuột, bàn phím hoặc menu “Chuyển”; CV mở bên cạnh với “Đối chiếu JD” và phiếu chấm. Bẫy và đáp án giữ nguyên.
- Phone screen: màn hình cuộc gọi (“Đang gọi…”, “Đã kết nối” và đồng hồ), 3 thước đo Trải nghiệm ứng viên, Thông tin thu được, Thời gian.
- 3–5 tin nhắn chen ngang trong ngày, lưu lại trong hộp thư.
- Sự cố: hộp thoại có đồng hồ 90 giây (xin thêm thời gian, hoặc tắt ở cài đặt); hết giờ chỉ trừ nhẹ trải nghiệm ứng viên.
- Offer: soạn email từ các khối, checklist tự đánh dấu, Gửi → Đang gửi… → Đã gửi, ứng viên trả lời.
- Tổng kết: thêm “Dòng thời gian quyết định”, mỗi bước mở ra “So với TA có kinh nghiệm”.
- Âm thanh tắt sẵn; tôn trọng cài đặt giảm chuyển động của máy.

### Khác
- Mở link (tab mới) luôn vào trang Welcome; nếu máy còn lượt chơi đang dở thì có nút “Chơi tiếp”, người chơi mới nhập mã mới. Tải lại trang trong cùng tab vẫn chơi tiếp ngay. Lý do: trên laptop dùng chung, người sau không bị đưa thẳng vào giữa lượt của người trước.
- Trang “Ghi công” liệt kê font, hình, thư viện và âm thanh.
- 3 bài chơi thử tự động: chỉ dùng bàn phím, giảm chuyển động, quay lại và tải lại giữa chừng. Script chụp màn hình kiểm tra thanh trên một hàng, vừa màn hình, không chữ xám.

## v1.1 – góp ý nội bộ của nhóm (team review, before user testing), 2026-12-12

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

## v1 – 2026-12-11, bản thử nghiệm đầu tiên (prototype)

- Kịch bản 7 bước “Một ngày làm TA Executive”: Intake (chat với Hiring Manager), Sourcing (phân bổ 10 điểm cho 5 kênh + chuỗi Boolean), Sàng lọc 6 CV trên ATS giả lập, Phone screen, Xử lý sự cố, Offer & thư từ chối, Dashboard cuối ngày.
- 6 CV được tạo ngẫu nhiên theo mã tester từ bộ dữ liệu giả định, có 3 “bẫy”: CV đẹp nhưng thiếu must-have, CV nhiều buzzword, CV đơn giản nhưng đạt mọi must-have.
- Dashboard KPI (fulfillment rate, time-to-fill so với 15–20 ngày, trải nghiệm ứng viên, stage conversion), bảng 11 năng lực (radar), Myth vs Reality.
- Suy ngẫm (3 câu hỏi) và “30 ngày tới”, luôn bắt đầu bằng việc nhắn cho một TA đang đi làm.
- Pre-test và post-test cùng 5 câu hỏi, 2 câu đánh giá và 1 góp ý mở; so sánh điểm trước/sau.
- Lưu kết quả trên thiết bị, tải CSV, trang quản trị ẩn `#admin`, gửi Google Form (tùy chọn, cấu hình trong `config.js`).
- Trang Hướng dẫn, Change log, Giới thiệu & Ghi công. Giao diện tiếng Việt, chạy offline, tương thích điện thoại.

<!-- Các phiên bản sau (v2, v3…) sẽ được thêm sau mỗi vòng thử nghiệm với người dùng. -->
