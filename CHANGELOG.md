# Changelog

Phiên bản theo [Semantic Versioning](https://semver.org/lang/vi/). Số phiên bản nằm ở `package.json`.

## 0.8.0 – 2027-01-02

**Kết quả tính thay đổi.** Nếu báo cáo cũ dùng các số dưới đây, hãy tính lại.

- **Khoảng tin cậy của Cpk rộng hơn trước.** Độ tự do nay theo đúng cách ước lượng σ trong nhóm (gộp, R̄/d₂, MR̄) thay vì n − 1. Với 50 nhóm 2 giá trị, khoảng "95%" cũ chỉ đạt khoảng 82%; nay khoảng 95% (mô phỏng). Cpk không đổi, nhưng cận dưới thấp hơn, nên kết luận "đạt chắc chắn" có thể đổi.
- **So sánh hai tỷ lệ** dùng khoảng Newcombe thay cho khoảng xấp xỉ chuẩn. Ví dụ 0/100 so với 4/100: khoảng cũ không chứa 0 dù mẫu có 0 lỗi, khoảng mới là −9,8% … 0,4%.
- **Wilcoxon và Mann-Whitney** dùng p chính xác khi không có giá trị trùng và mỗi mẫu tối đa 50 giá trị; nhãn ghi rõ "chính xác" hoặc "xấp xỉ chuẩn". Wilcoxon thêm tâm của chênh lệch (Hodges-Lehmann).
- **Giới hạn của biểu đồ R dùng một bảng d₂, d₃ duy nhất.** Giới hạn của R đổi tối đa 0,17%, D₃ và D₄ trùng bảng in.

Mới:

- **Nhật ký thay đổi** trong file dự án: lúc nào, mục nào, giá trị trước và sau, lý do, người sửa (chỉ khi bạn gõ tên). Xem ở trang Tệp, tải CSV, hoặc đưa vào báo cáo HTML, Word. Nhật ký không thay cho chữ ký điện tử. Bản 0.6.0–0.7.1 mở được file này nhưng bỏ nhật ký khi lưu lại.
- **Màn hình mở đầu hỏi ba câu:** hệ thống đo có tin được không, quá trình có ổn định không, có đạt giới hạn kỹ thuật không. Mỗi câu mở đúng đồ thị và nói dữ liệu cần có.
- **Bàn phím:** nút "Tới đồ thị" ở đầu trang; trong ribbon, Tab đi từng nhóm, phím mũi tên đi trong nhóm. Thứ tự tiêu đề đúng cấp cho trình đọc màn hình.
- Nút trong ribbon giãn theo chữ khi người dùng đặt khoảng cách chữ rộng hơn (WCAG 1.4.12).
- Thêm [LICENSE.md](LICENSE.md).

Cho người phát triển:

- 797 giá trị hàm so với SciPy và statsmodels (trước là 552), gồm mọi kiểm định chính, 8 quy tắc Nelson, phương pháp Lenth của DOE không lặp và mô hình thử gia tốc có mẫu chưa hỏng. Script tham chiếu cũ dùng cùng giả định n − 1 cho Cpk nên không phát hiện lỗi; đã sửa.
- Test O1 chạy thêm ba bộ dữ liệu cho mỗi đồ thị và so cả vị trí ghi chú trên đồ thị. O2 báo kịch bản không làm đồ thị đổi: có 11 kịch bản cũ như vậy hoặc chỉ ra thông báo lỗi, đã sửa.
- `npm run mutation`: test phát hiện 87,8% của 1.200 lỗi cố ý. Mục tiêu 90% chưa đạt; phần lớn lỗi còn lọt là vị trí vẽ, ngưỡng lệch 1% và điểm bắt đầu của phép lặp.
- Lệnh tạo lại baseline (`--baseline`) hỏng từ 0.7.1, đã sửa.

## 0.7.1 – 2027-01-02

- **Sửa lỗi mất thiết lập khi mở app ở hai cửa sổ:** trước đây lưu ở cửa sổ này xoá phần đã lưu ở cửa sổ kia. Nay cả hai được giữ. Nếu cùng một đồ thị được lưu ở hai nơi, app hỏi giữ bản nào.
- **Điểm ngoài giới hạn là hình thoi lớn hơn**, không chỉ khác màu, nên in đen trắng vẫn thấy.
- **Xoá dữ liệu trên máy này:** lệnh mới ở trang Tệp, dùng cho máy chung. App báo khi bỏ bớt đồ thị cũ nhất vì quá 200 đồ thị.
- File không phải bảng số liệu (ảnh, file hỏng) bị từ chối, dữ liệu đang mở được giữ.
- Khi thư viện đồ thị gặp lỗi, app dựng lại khung và vẽ tiếp; trước đây phải tải lại trang.
- Báo cáo hiện đúng `p < 0.05`; trước đây là `p ‹ 0.05`.
- Trình đọc màn hình đọc được các điểm ngoài giới hạn; ảnh trong báo cáo HTML, Word, PowerPoint có mô tả. Icon thấy rõ khi Windows bật tương phản cao.
- Tên nguồn "Dữ liệu mẫu" đổi theo khi đổi ngôn ngữ.
- Báo cáo HTML có Content Security Policy, không chạy mã nào.
- Cho người phát triển: test file dự án trên WebKit đôi khi lỗi trong CI vì không chờ đọc xong file; nay chờ đúng sự kiện.

## 0.7.0 – 2027-01-02

- **Ba ngôn ngữ mới:** 日本語, 简体中文, 한국어 cho toàn bộ giao diện, kết quả, báo cáo và file xuất. Bài Trợ giúp, công thức và dữ liệu ví dụ vẫn là tiếng Anh khi chọn ba ngôn ngữ này. Bản dịch chưa được người bản ngữ đọc lại.
- **Nút Tệp ở đầu ribbon**, như Microsoft Office: mở bảng số đo, mở và lưu dự án, xem dự án đang mở, bật tắt bản nháp. Phím tắt Ctrl + O. Menu File dự án cũ được bỏ.
- File dự án có báo cáo tiếng Nhật, Trung hoặc Hàn không mở được bằng bản 0.6.0. File cũ vẫn mở được bằng bản này.
- **plotly.js 4.4.0** thay cho 2.35.2. Đã so ảnh 180 đồ thị giữa hai bản: kết quả tính không đổi, vài màu chữ trên nền màu dễ đọc hơn.
- Sửa lỗi: tìm kiếm không ra các lệnh của file dự án; danh sách phân bố ở giao diện English lẫn chữ tiếng Việt.
- Cho người phát triển: ESLint, kiểm tra kiểu của `src/core/`, kiểm tra từ điển; CI kiểm tra lỗ hổng của thư viện nhúng mỗi tuần. Hàm vẽ 1.555 dòng được tách theo loại đồ thị. Mọi phiên bản được lưu ở `releases/`.

## 0.6.0 – 2027-01-02

- **File dự án (.spct):** lưu số đo, các bước chuẩn bị dữ liệu, mọi đồ thị và báo cáo vào một file; mở lại trên máy khác còn nguyên. Nếu phiên bản mới tính ra số khác lúc lưu, app ghi rõ số nào khác. Định dạng ở [docs/PROJECT-FILE.md](docs/PROJECT-FILE.md).
- **Bản nháp tự lưu:** lỡ đóng trình duyệt thì mở lại được phần đang làm. Bản nháp chứa số đo và nằm trên máy này tối đa 7 ngày; tắt ở menu File dự án.
- **Bảng lớn:** tính và đọc file chạy nền, có nút Dừng. Với 100.000 dòng, hồi quy từ 13,5 giây còn khoảng 0,4 giây. Trên 10.000 điểm thì chỉ vẽ các điểm nhìn thấy được, phóng to hiện đủ; kết quả vẫn tính trên mọi dòng.
- **Sửa lỗi:** cảnh báo ô gộp còn hiện sau khi nạp file khác.
- Nhóm test chính chạy thêm trên Firefox và WebKit (Safari).

## 0.5.0 – 2027-01-02

- **Kiểm tra độ chính xác:** mục mới trong Trợ giúp. Ứng dụng tính lại các bộ dữ liệu mẫu ngay trên máy của bạn, so với SciPy, statsmodels, ví dụ in trong AIAG MSA và giá trị chứng nhận của NIST, rồi tải được báo cáo thẩm định theo phiên bản có ô ký duyệt.
- **Sửa lỗi Wilcoxon:** hai chênh lệch bằng nhau (ví dụ 1,02 − 0,75 và 0,77 − 0,5) bị coi là khác nhau do cách lưu số thập phân, nên hạng và p lệch nhẹ. Một trường hợp trong test đổi từ p = 0,151 thành 0,156.
- **Sửa phân bố Rice:** khi tín hiệu lớn hơn 30 lần nhiễu, xác suất tích luỹ sai tới 0,3% ở phần đuôi; nay trùng SciPy 10 chữ số.
- **Hồi quy** tính bằng phân rã QR. Bộ khó của NIST (đa thức bậc 10 Filip) trước đây không giải được, nay đúng 8 chữ số. Trung bình, độ lệch chuẩn, ANOVA chính xác hơn khi số đo lớn mà dao động ít.
- Khoảng tin cậy của Cpk, kappa và odds ratio dùng hệ số 1,959964 thay cho 1,96; chữ số thứ tư hoặc thứ năm có thể đổi.
- Đối chiếu độc lập tăng từ 13 lên 103 màn phân tích. Mọi lựa chọn trong các ô chọn và vài giá trị của từng ô số được kiểm ở mỗi lần sửa.

## 0.4.2 – 2027-01-01

- **Sửa lỗi số liệu:** kết quả bị cắt còn 5 chữ số có nghĩa, nên khi số đo lớn mà dao động ít (ví dụ 125000,00 tới 125000,44) thì trung bình, UCL và LCL hiện cùng một số, cả trên màn hình lẫn trong file xuất. Nay app thêm chữ số theo độ phân tán của dữ liệu. Số nguyên và giới hạn bạn nhập được giữ nguyên. Trục đồ thị ghi 125000.5 thay vì 125.0005k.
- ANOVA một yếu tố nhanh hơn khoảng 5 lần; kết quả so sánh Tukey khớp SciPy.
- Trợ năng: nút Trợ giúp, ô chọn vai trò và đồ thị có tên cho trình đọc màn hình; cuộn bài Trợ giúp bằng bàn phím; ô tìm kiếm khi mở không còn đè lên tab bên dưới.

## 0.4.1 – 2027-01-01

- **Icon đồ thị vẽ lại:** mỗi đồ thị một hình riêng (trước đây 60 đồ thị trong thư viện dùng chung icon đường). Mỗi icon có một hình chính lớn; cả bộ chung độ dày nét, đầu nét tròn và năm vai trò màu.

## 0.4.0 – 2027-01-01

- **Tìm kiếm tới đúng nơi:** chọn một kết quả là mở đúng tab và đánh dấu nút lệnh, ô nhập, lệnh trong menu Xuất, Báo cáo, hoặc mở Trợ giúp tại đúng mục. Khi chưa có đồ thị, lệnh vẫn tìm thấy kèm lời báo cần mở đồ thị. Hết các kết quả không liên quan do khớp giữa từ.
- **Ghi chú:** cỡ, màu, phông, đậm, nghiêng, gạch chân, nền, viền, mũi tên. **Đường tham chiếu:** màu, độ dày, kiểu đường riêng cho từng đường. Cả hai có danh sách để sửa, xoá ở tab Định dạng.
- **Định dạng đồ thị:** chữ của tiêu đề, trục, chú giải; bước chia, số lẻ, góc xoay, nét trục, lưới; đường giới hạn, đường tâm; chuỗi dữ liệu thêm cách nối, màu nền, viền, độ đậm; sửa một lần cho tất cả chuỗi; bảng màu dễ phân biệt và thang xám.
- **Độ chính xác:** hàm phân bố chuẩn, hàm ngược và hàm gamma tính lại theo công thức chính xác hơn (trước đây lệch tới 1,5 × 10⁻⁷). Thêm bộ đối chiếu với SciPy, statsmodels và dữ liệu Longley của NIST.

## 0.3.1 – 2027-01-01

- Sửa lỗi: trên máy chậm, chữ đang gõ cho chuỗi dữ liệu ở tab Định dạng bị xoá khi đồ thị vẽ lại.
- Sửa lỗi: ô tìm kiếm tự đóng khi đang gõ nếu đồ thị vừa vẽ xong hoặc bàn phím ảo mở ra.

## 0.3.0 – 2027-01-01

- **Sửa lỗi mất ghi chú:** đang gõ ghi chú mà bấm Lưu, Ctrl + S hoặc bấm ra ngoài thì nội dung bị bỏ. Nay được giữ. Ghi chú trên trục là tên nhóm (ví dụ Chiều, Đêm) cũng được nhận; bàn phím ảo không còn làm đóng hộp ghi chú.
- **Unicode:** chữ tiếng Việt dựng sẵn và tổ hợp được coi là một tên khi nhóm dữ liệu; phím Enter, Esc của bộ gõ không kích hoạt lệnh của phần mềm.
- **Xem đồ thị:** hàng nút Phóng vùng, Di chuyển, Phóng to, Thu nhỏ, khung nhìn trước và sau, Xem toàn bộ. Kéo chuột chỉ phóng khi đã chọn công cụ; Esc huỷ thao tác đang kéo, thoát công cụ, về khung nhìn trước.
- **Hoàn tác, làm lại** (Ctrl + Z, Ctrl + Y); nút trả tiêu đề và tên trục về ban đầu ngay cạnh chữ.
- **Bấm thẳng vào thành phần** để xem, sửa, ẩn, xoá; danh sách Thành phần bật tắt từng phần. Ẩn chuỗi bằng chú giải nay được giữ và lưu.
- Menu chuột phải có lại: thang log, vị trí chú giải, sửa đường tham chiếu.
- **Tên ngắn gọn** cho tab, nhóm và đồ thị (Việt, Anh), không dấu phẩy và phần giải thích dài; từ của tên cũ vẫn tìm được. Tiêu đề trên đồ thị theo ngôn ngữ giao diện.
- Công thức và kết quả tính không đổi (baseline trùng 181/181).

## 0.2.0 – 2027-01-01

- **Lưu thay đổi:** nút Lưu và Ctrl + S giữ thiết lập, trục, tên, màu, đường tham chiếu, ghi chú và bảng ví dụ đã sửa, riêng cho từng đồ thị với từng bảng dữ liệu. Mở đồ thị hoặc file khác khi chưa lưu thì hỏi Lưu, Loại bỏ hay Huỷ.
- **Giao diện gọn hơn:** biểu tượng về Trang chủ, tìm kiếm giãn ngang trên hàng tab (Ctrl + K), dải lệnh thu gọn được (Ctrl + F1), tab Đồ thị có màu riêng.
- **Mỗi tuỳ chọn một nơi:** bỏ thanh công cụ nổi trên đồ thị; tab Trình bày thành tab Định dạng, hiện giá trị đang dùng; menu chuột phải và menu Xuất có hai lớp.
- **Ví dụ sửa được:** bảng mẫu hiện ở tab Dữ liệu, các ô đã điền sẵn.
- **Trợ giúp** theo giao diện mới, thêm bài Lưu thay đổi; F1 mở bài của khung đang dùng.
- Sửa lỗi: giới hạn trục, tên trục, màu chuỗi mất khi đổi đồ thị; ghi chú hiện sang đồ thị khác; không thêm được ghi chú từ chuột phải; chỉ nhập Min hoặc Max thì trục không đổi.
- Công thức và kết quả tính không đổi (baseline trùng 181/181).

## 0.1.0 – 2027-01-01

- **Trợ giúp viết lại:** 6 phần theo trình tự học, 20 bài phương pháp cùng cấu trúc 9 mục (câu hỏi, khi nào dùng, lý thuyết, điều kiện, ví dụ, các bước, đọc kết quả, sai lầm, nguồn), tiếng Việt và English.
- **Ribbon:** 10 tab phân tích gộp còn 7; mỗi nhóm có nút mở thư viện đồ thị ở góc; thêm tab Đồ thị khi có dữ liệu.
- **Menu chuột phải trên đồ thị:** lệnh theo đúng phần đã bấm (điểm, đường, trục, giới hạn, chú giải, nền). Loại điểm khỏi tính toán phải có lý do và được ghi trong báo cáo.
- **Ví dụ từ sản xuất FPC, PCB** cho mọi đồ thị cần dữ liệu và 16 tình huống theo công đoạn. Mặc định không hiện gì; bấm nút để tải.
- **Một kiểu trình bày cho mọi đồ thị:** font, cỡ chữ, màu, khung báo cáo. Đỏ chỉ dùng cho vi phạm.
- Tên hàm, biến và tham số rút gọn được thay bằng tên tiếng Anh có nghĩa; `npm run lint` chặn comment tiếng Việt và tên hàm quá ngắn.
- Công thức và kết quả tính không đổi.

## 0.0.2 – 2027-01-01

- Bỏ hoàn toàn giới hạn dùng thử và key gia hạn.
- Tên đối tượng, ID, khoá lưu, comment và kết quả test trong mã nguồn thống nhất bằng tiếng Anh. Thiết lập đã lưu từ bản 0.0.1 được chuyển sang tên mới.

## 0.0.1 – 2027-01-01

Phiên bản đầu tiên có mã nguồn chia theo module.

- 181 loại đồ thị và phân tích, chia vào 10 tab theo mục đích, có ô tìm kiếm.
- Giao diện tiếng Việt, English và song ngữ.
- Trợ giúp dạng pop-up, mở đúng mục từ từng khung và từng đồ thị.
- Báo cáo nhiều đồ thị; xuất PNG, SVG, Excel, Word, PowerPoint, mã Python.
- Hỗ trợ màn hình từ điện thoại đến 4K; chế độ trình chiếu cho TV.
- Build thành một file HTML chạy không cần mạng; bộ kiểm tra tự động và checklist.
