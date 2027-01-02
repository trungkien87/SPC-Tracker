# Checklist kiểm tra sau mỗi lần sửa

## 1. Cách dùng

1. Chạy test tự động. Kết quả mong đợi: dòng cuối ghi `failed 0`.

```bash
npm test
```

2. Làm các mục thủ công ở phần 3 theo phạm vi sửa (phần 4).
3. Ghi kết quả vào pull request hoặc phần 5. Có mục LỖI ở nhóm A, I1–I3 hoặc I5 thì không phát hành.

`tests/baseline.json` giữ kết quả chuẩn của từng loại đồ thị. Xem khác biệt so với baseline:

```bash
DIFF=20 npm test
```

Khi đang sửa, chạy riêng một nhóm (kết quả cuối vẫn phải chạy toàn bộ):

```bash
ONLY=G node tests/run.js dist/spc-tracker.html
```

Nhóm A dùng dữ liệu cố định ở `tests/fixtures/data`, nên đổi ví dụ trong app không làm đổi baseline. Chỉ tạo lại baseline khi thêm đồ thị, hoặc khi cố ý đổi công thức hay nội dung kết quả và đã xác nhận từng khác biệt:

```bash
npm run baseline
```

`tests/options-baseline.json` giữ mã băm kết quả của từng tuỳ chọn. Tạo lại theo cùng quy tắc, sau khi đã giải thích được từng mục khác biệt mà O1 liệt kê:

```bash
npm run baseline:options
```

`tests/reference.json` giữ kết quả do SciPy và statsmodels tính. Chỉ cần tạo lại khi thêm phép đối chiếu:

```bash
pip install scipy statsmodels && python scripts/reference.py
```

Đo chất lượng của test sau khi thêm công thức mới (khoảng 10 phút, in ra các lỗi cố ý không bị phát hiện):

```bash
npm run mutation
```

## 2. Kiểm tra tự động

| ID     | Điểm kiểm tra                                                                                | Kết quả mong đợi                                                                                        |
| ------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **A**  | **Tính toán**                                                                                |                                                                                                         |
| A1     | Mở lần lượt 181 loại với dữ liệu mẫu                                                         | Loại nào cũng có đồ thị hoặc bảng kết quả                                                               |
| A2     | So kết quả, ghi chú, tiêu đề, dữ liệu vẽ, mã Python, nguồn tham khảo với baseline            | Trùng 181/181                                                                                           |
| A3     | I-MR so với công thức tính độc lập                                                           | Trung bình, UCL, LCL, UCL của MR lệch < 0,1%                                                            |
| A4     | Cpk so với công thức tính độc lập                                                            | Lệch < 0,002                                                                                            |
| **B**  | **Nạp dữ liệu**                                                                              |                                                                                                         |
| B1     | Mở CSV 40 dòng                                                                               | Vẽ được, ô nhập thu gọn, chuyển sang tab Thiết lập                                                      |
| B2     | Excel 2 sheet                                                                                | Hiện ô chọn sheet, đổi sheet thì đổi đồ thị                                                             |
| B3     | Dán bảng từ Excel                                                                            | Đọc đủ số dòng                                                                                          |
| B4     | Số kiểu 10.123 (mơ hồ)                                                                       | Hỏi dấu thập phân; chọn xong mới vẽ, giá trị đúng                                                       |
| B5     | Tạo cột `c2*2`                                                                               | Cột mới đúng giá trị                                                                                    |
| B6     | Lọc `STT > 20`                                                                               | Còn 20/40 dòng                                                                                          |
| **C**  | **Thanh menu**                                                                               |                                                                                                         |
| C1     | Danh sách đồ thị ở 7 tab phân tích                                                           | 181 loại, không thiếu, không trùng                                                                      |
| C2     | Mở từng tab                                                                                  | Nút nào cũng có nhãn và biểu tượng                                                                      |
| C3     | Mũi tên ở góc nhóm                                                                           | Mở thư viện đồ thị, chọn được; không tự nạp ví dụ                                                       |
| C4     | Tìm không dấu, Enter                                                                         | Mở đúng đồ thị, menu sang đúng tab                                                                      |
| C5     | Tìm từ không có                                                                              | Báo không tìm thấy                                                                                      |
| C6     | Phím mũi tên                                                                                 | Chuyển tab                                                                                              |
| C8     | Vị trí nút mở rộng                                                                           | Nhóm nào cũng mở thư viện bằng nút ở góc phải                                                           |
| C9     | Căn lề                                                                                       | Logo, lệnh đầu tiên và khung trái thẳng một đường; tên nhóm cùng hàng                                   |
| C10    | Bấm biểu tượng SPC Tracker                                                                   | Về Trang chủ                                                                                            |
| C11    | Mở tìm kiếm                                                                                  | Giãn trên hàng tab, không che dải lệnh; Esc đóng                                                        |
| C12    | Bấm nút thư viện lần hai                                                                     | Thư viện đóng                                                                                           |
| C13    | So từng cặp icon đồ thị ở cỡ 24 × 18 px                                                      | Không thiếu icon; cặp giống nhau nhất vẫn khác ít nhất 30% điểm ảnh có nét                              |
| **D**  | **Thiết lập, trình bày**                                                                     |                                                                                                         |
| D1     | Đổi số điểm tính giới hạn                                                                    | Kết quả cập nhật ngay                                                                                   |
| D2     | Thứ tự các ô                                                                                 | Cột → giới hạn → quy tắc                                                                                |
| D3     | Đổi tiêu đề, tắt lưới                                                                        | Đồ thị đổi theo                                                                                         |
| D4     | Màu UCL/LCL/CL                                                                               | Xám `#404040`, không dùng đỏ                                                                            |
| D5     | Trục phải của Pareto                                                                         | 0, 20, 40, 60, 80, 100%                                                                                 |
| D6     | Đồ thị toạ độ song song                                                                      | Trục nào cũng có tên, kể cả hai trục ngoài cùng                                                         |
| **E**  | **Ngôn ngữ**                                                                                 |                                                                                                         |
| E1     | Tiếng Việt, English, song ngữ                                                                | Menu, khung, tiêu đề đổi theo; bản English không còn chữ Việt                                           |
| E2     | Mở lại trang                                                                                 | Giữ ngôn ngữ đã chọn                                                                                    |
| E3     | English và song ngữ ở 1366 px                                                                | Menu không bị cắt                                                                                       |
| **F**  | **Báo cáo, xuất**                                                                            |                                                                                                         |
| F1–F2  | Thêm, đổi thứ tự, xoá một mục                                                                | Danh sách và số đếm đúng                                                                                |
| F3     | Tải báo cáo HTML                                                                             | Có ảnh và bảng                                                                                          |
| F11    | Mở file nhị phân đặt đuôi .csv, .xlsx, .xls, .txt                                            | Từ chối, dữ liệu cũ còn nguyên; UTF-16 và .xls dạng chữ vẫn mở được                                     |
| F4–F5  | PNG, SVG                                                                                     | Tải được, đúng định dạng                                                                                |
| F6–F8  | Excel, Word, PowerPoint                                                                      | Tải được, đúng cấu trúc, có ảnh (nội dung: M3)                                                          |
| F9–F10 | Mã Python; xoá toàn bộ báo cáo                                                               | Mã hiện ra; số đếm về trống                                                                             |
| **G**  | **Trợ giúp**                                                                                 |                                                                                                         |
| G1     | Mọi mục × 3 ngôn ngữ                                                                         | Mục nào cũng có nội dung                                                                                |
| G2     | F1 ở 3 tab và nút ? của đồ thị                                                               | Mở đúng mục                                                                                             |
| G3     | Hướng dẫn theo đồ thị                                                                        | Có nội dung cho 181 loại                                                                                |
| G4     | Tìm trong Trợ giúp                                                                           | Ra đúng mục                                                                                             |
| G5     | Giới thiệu                                                                                   | Phiên bản khớp `package.json`; có bảng thư viện và toàn văn giấy phép                                   |
| G6     | AI, Công việc, Dự án, Ví dụ theo công đoạn                                                   | Mở được, chọn xong về màn chính                                                                         |
| G7     | Mục lục, liên kết, nguồn, hai ngôn ngữ của bài                                               | Không có liên kết hỏng; bản English cùng cấu trúc, không còn chữ Việt                                   |
| G8     | Nút Tải ví dụ trong từng bài phương pháp                                                     | Mở đúng đồ thị; số trong bài khớp số trên màn hình                                                      |
| G9     | Tên nút, tên ô viết trong Trợ giúp (Việt, English)                                           | Đều có trên màn hình                                                                                    |
| **H**  | **Màn hình**                                                                                 |                                                                                                         |
| H1     | 1280×720, 1366×768, 1920×1080, 2560×1440, 3840×2160, 1280×800, 800×1280, 390×844             | Không tràn ngang, đồ thị vừa khung, rê chuột đúng điểm                                                  |
| H2     | Màn hình cảm ứng                                                                             | Vùng chạm ≥ 44 px                                                                                       |
| H3     | 800 px và 390 px                                                                             | Khung thiết lập mở, đóng được                                                                           |
| H4     | Trình chiếu ở 1920×1080 và 3840×2160                                                         | Chỉ còn đồ thị và kết quả, chữ ≥ 20 px, thoát được                                                      |
| H5     | 181 loại ở 1440 px                                                                           | Trang không tràn ngang                                                                                  |
| **I**  | **Phát hành**                                                                                |                                                                                                         |
| I1     | Cấu trúc file                                                                                | Một file HTML, không gọi file ngoài                                                                     |
| I2     | Thông tin liên hệ, link GitHub cá nhân                                                       | Không còn (trừ tên tác giả trong giấy phép thư viện, bắt buộc giữ)                                      |
| I3     | Đặt ngày máy là năm 2040                                                                     | Dùng được mọi chức năng, không có thông báo dùng thử                                                    |
| I4     | Thiết lập đã lưu từ bản 0.0.1                                                                | Giữ nguyên sau khi đổi tên khoá lưu                                                                     |
| I5     | Lỗi JavaScript                                                                               | 0 trong toàn bộ lần chạy                                                                                |
| I6     | Kết nối mạng                                                                                 | Không gọi mạng khi dùng thường                                                                          |
| I7     | Cột tên `__proto__`; thư viện đồ thị gặp lỗi giữa chừng                                      | Đồ thị sau vẫn vẽ được, không phải tải lại trang                                                        |
| **J**  | **Hình thức đồ thị**                                                                         |                                                                                                         |
| J1     | 181 loại                                                                                     | Một font, chữ ≥ 12 px, màu trong bảng màu, đường giới hạn không dùng đỏ, nhãn không bị khung gạch ngang |
| J2     | Pareto                                                                                       | Mốc 100% ngang với tổng số lỗi                                                                          |
| **K**  | **Lệnh trên đồ thị**                                                                         |                                                                                                         |
| K1     | Tab khung trái và đầu khung đồ thị                                                           | Hai đường ngang thẳng hàng                                                                              |
| K2–K3  | Loại điểm, khôi phục                                                                         | Bắt buộc có lý do, tính lại, điểm vẫn hiện, báo cáo có ghi; khôi phục thì về kết quả đầu                |
| K4–K5  | Đường tham chiếu, khoảng trục                                                                | Từ chối số sai, lưu một chỗ, xoá được                                                                   |
| K6     | Bàn phím                                                                                     | Mũi tên chọn điểm, Shift+F10 mở menu, Esc quay lại                                                      |
| K7     | Tab Đồ thị                                                                                   | Nút ghi vào đúng ô ở khung trái; Định dạng mở đúng phần; bật tắt từng quy tắc                           |
| K8     | Menu của 181 loại                                                                            | ≤ 12 lệnh, ≤ 28 ký tự, chỉ lệnh dùng được                                                               |
| K9     | Đồ thị 3D                                                                                    | Kéo xoay không mở menu, bấm thì mở                                                                      |
| K10    | Thêm ghi chú từ chuột phải                                                                   | Chỉ cần gõ nội dung; vị trí là chỗ đã bấm                                                               |
| K11    | Tab Định dạng                                                                                | Hiện đúng giá trị đồ thị đang dùng                                                                      |
| K12    | Chỉ nhập Max của trục                                                                        | Max áp dụng, Min vẫn tự động                                                                            |
| K13    | Menu nền đồ thị, menu Xuất                                                                   | Hai lớp, lớp đầu ít lệnh                                                                                |
| **L**  | **Ví dụ sản xuất mạch in**                                                                   |                                                                                                         |
| L1     | Ví dụ của từng đồ thị, Việt và English                                                       | Vẽ được, tiêu đề ≤ 50 ký tự, số trong lời giải khớp kết quả                                             |
| **S**  | **Lưu thay đổi**                                                                             |                                                                                                         |
| S1     | 181 loại với ví dụ, chưa sửa gì                                                              | Không loại nào bị coi là đã thay đổi                                                                    |
| S2     | Đổi đồ thị khi chưa lưu, chọn Huỷ                                                            | Hỏi, nêu đúng phần đã đổi; ở lại, giữ nguyên                                                            |
| S3     | Lưu, sang đồ thị khác, quay lại                                                              | Trục, tên, ghi chú, chuỗi còn đủ; không lan sang đồ thị khác                                            |
| S4     | Loại bỏ                                                                                      | Về đúng lần lưu gần nhất                                                                                |
| S5     | Đóng rồi mở lại trang                                                                        | Còn thay đổi đã lưu                                                                                     |
| S6     | Kéo ghi chú, Ctrl + S                                                                        | Giữ vị trí mới                                                                                          |
| S7     | Phóng to rồi Lưu                                                                             | Giữ khoảng đang xem; chỉ phóng to thì không hỏi                                                         |
| S8     | Sửa bảng ví dụ                                                                               | Giữ cách trình bày; bảng đã sửa được lưu                                                                |
| S9     | Mở file khi chưa lưu                                                                         | Hỏi trước; dữ liệu mới bắt đầu sạch                                                                     |
| S10    | Đóng trang khi chưa lưu                                                                      | Trình duyệt cảnh báo                                                                                    |
| S11    | Áp dụng mẫu sang đồ thị khác                                                                 | Được tính là thay đổi chưa lưu                                                                          |
| S12    | Mở app ở hai cửa sổ, lưu đồ thị khác nhau rồi cùng một đồ thị                                | Không mất phần đã lưu; cùng đồ thị thì theo bản mới hoặc hỏi giữ bản nào                                |
| S13    | Trang Tệp > Xoá dữ liệu trên máy này; lưu đồ thị thứ 201                                     | Hỏi trước; không còn gì trong trình duyệt; việc đang mở còn nguyên; có báo khi bỏ đồ thị cũ nhất        |
| S14    | Nhật ký thay đổi: mở bảng, lọc, loại điểm, lưu giới hạn; dữ liệu ví dụ; chỉ xem đồ thị       | Ghi đúng giá trị trước và sau; không ghi ví dụ và việc xem                                              |
| S15    | Nhật ký trong file dự án, CSV, báo cáo HTML, Word; file cũ; nhật ký hỏng                     | Mở lại và ghi tiếp được; báo cáo chỉ có khi chọn; CSV không chứa công thức; nhật ký hỏng bị từ chối     |
| **U**  | **Unicode**                                                                                  |                                                                                                         |
| U1     | Gõ ghi chú tiếng Việt bằng bộ gõ; kết thúc bằng Enter, nút Lưu, Ctrl + S                     | Cả ba cách đều giữ nội dung, mở lại vẫn còn                                                             |
| U2     | Đang gõ ghi chú thì cửa sổ thấp lại (bàn phím ảo)                                            | Hộp ghi chú không đóng                                                                                  |
| U3     | Ghi chú trên trục Y là tên nhóm                                                              | Được nhận                                                                                               |
| U4     | File UTF-8, UTF-16; chữ dựng sẵn và tổ hợp                                                   | Cùng tên là một nhóm                                                                                    |
| U5     | Đồ thị vẽ lại trong lúc đang gõ ở tab Định dạng                                              | Chữ đang gõ không bị xoá                                                                                |
| U6     | Đang gõ tìm kiếm thì đồ thị vẽ xong hoặc bàn phím ảo mở                                      | Ô tìm kiếm không đóng                                                                                   |
| U7     | Giãn chữ, từ, dòng theo WCAG 1.4.12                                                          | Không chữ nào bị cắt hoặc tràn khỏi nút; đủ các tab                                                     |
| **V**  | **Xem, hoàn tác, thành phần**                                                                |                                                                                                         |
| V1     | Kéo khi chưa chọn công cụ; Esc khi đang kéo                                                  | Đồ thị không đổi; thoát công cụ                                                                         |
| V2     | Phóng vùng, Esc, khung nhìn sau, phóng to, khung nhìn trước, xem toàn bộ                     | Đúng từng khung nhìn                                                                                    |
| V3     | Đổi tiêu đề; hoàn tác, làm lại, nút trả về                                                   | Đúng chữ ở từng bước                                                                                    |
| V4     | Ctrl + Z hai lần                                                                             | Bỏ ghi chú rồi tới giới hạn trục                                                                        |
| V5     | Bấm vào điểm, vào ghi chú; phím Delete                                                       | Hiện lệnh; sửa và xoá được ghi chú                                                                      |
| V6     | Thành phần: ẩn 4 phần, lưu, quay lại, hiện lại                                               | Đúng trạng thái; kết quả tính không đổi                                                                 |
| V7     | Ẩn chuỗi bằng ký hiệu trong chú giải, rồi đổi lưới                                           | Chuỗi vẫn ẩn                                                                                            |
| **R**  | **Đối chiếu phần mềm độc lập**                                                               |                                                                                                         |
| R1     | 797 giá trị của các hàm phân bố và ước lượng tham số so với SciPy                            | Trùng 10 chữ số (ước lượng tham số: log-likelihood trùng 8 chữ số; Weibull: lệch < 10⁻⁵)                |
| R2     | 103 màn phân tích so với SciPy, statsmodels, ví dụ in trong AIAG MSA                         | Trùng tới chữ số hiển thị cuối                                                                          |
| R3     | I-MR với số đo quanh 125000, dao động 0,44                                                   | Trung bình, UCL, LCL đúng tới 0,01 trên màn hình và trong Excel; trục ghi đủ số                         |
| R4     | 27 bộ dữ liệu chuẩn NIST StRD: hồi quy, ANOVA, trung bình, độ lệch chuẩn                     | Trùng ≥ 9 chữ số; bộ khó có mức riêng ghi trong `src/app/validation.js`                                 |
| T1     | Trợ giúp > Kiểm tra độ chính xác: chạy, tải báo cáo                                          | Mọi mục khớp; báo cáo có phiên bản, nguồn; đồ thị đang mở không đổi                                     |
| T2     | Cố ý làm sai hai công thức rồi chạy lại                                                      | Báo không khớp                                                                                          |
| T3     | Báo cáo có `p < 0.05`; tên cột chứa thẻ HTML                                                 | Dấu < > hiện đúng; thẻ không thành HTML                                                                 |
| P1     | Lưu file dự án rồi mở ở trình duyệt khác                                                     | Dữ liệu, cột tính, ô đã sửa, bộ lọc, điểm loại, đồ thị, báo cáo giống hệt; lưu lại ra cùng nội dung     |
| P2     | Mở file thiếu đuôi, file lạ, phiên bản mới hơn, cấu trúc hỏng, chứa mã HTML, kết quả cũ khác | Từ chối hoặc cảnh báo đúng lý do; không chạy mã; nêu số nào khác                                        |
| P3     | Đóng trình duyệt khi chưa lưu, mở lại                                                        | Bản nháp trả lại mọi thứ; tắt bản nháp thì không còn gì trong trình duyệt                               |
| P4     | Lưu dự án lần hai                                                                            | Ghi đúng file cũ, không hỏi lại                                                                         |
| P5     | Dự án với bảng có dòng phía trên, không tên cột, dấu phẩy thập phân, dòng lệch, file ghép    | Mở lại giống hệt                                                                                        |
| X1     | Mọi đồ thị tính trong Web Worker                                                             | Kết quả và hình giống khi tính trong trang                                                              |
| X2     | Bảng 30.000 dòng                                                                             | Vẽ ít điểm hơn, giữ điểm cao nhất và thấp nhất; phóng to đủ điểm; dừng được                             |
| B1     | `npm run test:browsers` (Firefox, WebKit; chạy trong CI)                                     | Mọi đồ thị cho kết quả giống Chromium; P1–P3, X2 đạt; không lỗi JavaScript                              |
| O1     | Từng giá trị của từng ô tuỳ chọn, 10 kiểu dữ liệu, 8 tổ hợp, kịch bản riêng cho từng đồ thị  | Kết quả và hình trùng `tests/options-baseline.json`                                                     |
| O2     | Như trên                                                                                     | Không có lỗi ngoài dự kiến, không hiện NaN, undefined, Infinity; mỗi kịch bản riêng phải làm đồ thị đổi |
| **Y**  | **Trợ năng**                                                                                 |                                                                                                         |
| Y1     | axe-core, WCAG 2.2 A và AA: 11 màn, máy tính và điện thoại, Việt và English                  | Không có lỗi                                                                                            |
| Y2     | I-MR có điểm ngoài giới hạn; xuất HTML, Word, PowerPoint                                     | Khác hình dạng; có chữ cho trình đọc màn hình; ảnh có mô tả; HTML có CSP                                |
| Y3     | Ba câu hỏi lúc chưa có dữ liệu; đi bằng Tab và phím mũi tên; thứ tự tiêu đề                  | Mở đúng đồ thị, nói dữ liệu cần có; mỗi nhóm ribbon một điểm dừng; không nhảy cấp tiêu đề               |
| **Q**  | **Tìm kiếm**                                                                                 |                                                                                                         |
| Q1     | Tìm 12 lệnh, ô nhập, mục menu                                                                | Mở đúng tab; nơi cần tìm được đánh dấu, không tự bật tắt                                                |
| Q2     | Tìm đồ thị                                                                                   | Mở đồ thị, đúng tab, nút được đánh dấu                                                                  |
| Q3     | Tìm mục trong Trợ giúp                                                                       | Mở đúng bài, cuộn tới đúng mục                                                                          |
| Q4     | Từ "ghi chu", "màu"; tìm lệnh khi chưa có đồ thị                                             | Không có kết quả lạc; báo cần mở đồ thị                                                                 |
| **W**  | **Định dạng**                                                                                |                                                                                                         |
| W1     | Ghi chú và đường tham chiếu có định dạng                                                     | Đúng cỡ, màu, kiểu chữ, nền, đường                                                                      |
| W2     | Chữ, trục, giới hạn, chú giải, một chuỗi, tất cả chuỗi                                       | Đúng giá trị; điểm vi phạm vẫn đỏ; kết quả tính không đổi                                               |
| W3     | Hoàn tác, làm lại, lưu, mở lại trang                                                         | Định dạng còn nguyên                                                                                    |
| W4     | Bước chia quá nhỏ; về tự động; danh sách ghi chú                                             | Không treo; sửa, xoá được                                                                               |
| W5     | Một kiểu định dạng trên 181 đồ thị                                                           | Đồ thị nào cũng vẽ; kết quả không đổi                                                                   |
| **N**  | **Tên**                                                                                      |                                                                                                         |
| N1     | Tên tab, nhóm, đồ thị                                                                        | Không dấu phẩy, dấu hai chấm; tối đa 42 ký tự                                                           |
| N2     | Tiêu đề trên đồ thị; tìm bằng từ của tên cũ                                                  | Theo ngôn ngữ giao diện; vẫn tìm được                                                                   |
| **Z**  | **Ngôn ngữ thêm và trang File**                                                              |                                                                                                         |
| Z1     | Mọi đồ thị với ví dụ, tiếng Nhật, Trung, Hàn                                                 | Không còn chữ chưa dịch, không lẫn tiếng Việt, trang không tràn                                         |
| Z2     | Như trên                                                                                     | Các con số và hình giống bản English                                                                    |
| Z3     | Bảng có tên nhóm trùng từ trong từ điển (Mean, Total, Left)                                  | Tên của người dùng giữ nguyên                                                                           |
| Z4     | Tìm bằng chữ Nhật, Trung, Hàn                                                                | Ra đúng đồ thị                                                                                          |
| Z5     | Lưu dự án có báo cáo tiếng Nhật, mở ở trình duyệt khác; xuất PowerPoint                      | Báo cáo còn nguyên; file tạo được                                                                       |
| Z6     | Nút File, Ctrl + O, tìm "mở dự án", Esc                                                      | Mở và đóng đúng; hiện số dòng; lưu được file                                                            |

## 3. Kiểm tra thủ công

| ID  | Thao tác                                                                            | Kết quả mong đợi                                            |
| --- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| M1  | Mở bằng Firefox và Safari: nạp file, vẽ I-MR, xuất PNG                              | Giống Chrome/Edge                                           |
| M2  | Tải báo cáo 3 đồ thị, in ra PDF khổ A4                                              | Không cắt đồ thị hoặc bảng, đọc được khi in đen trắng       |
| M3  | Mở file Excel, Word, PowerPoint bằng Microsoft Office                               | Không báo lỗi; ảnh, bảng, tiếng Việt đúng                   |
| M4  | Máy tính bảng thật, xoay ngang và dọc                                               | Chạm chính xác, không phải phóng to                         |
| M5  | TV thật, bấm Trình chiếu                                                            | Đọc được từ vị trí người xem                                |
| M6  | Windows đặt Scale 125% và 150%                                                      | Không cắt chữ, không che nút                                |
| M7  | Trợ lý AI với API key của bạn                                                       | Đề xuất được áp dụng; nội dung gửi đúng như khung xem trước |
| M8  | Đọc lại chữ đã sửa ở 3 ngôn ngữ                                                     | Đúng thuật ngữ, ngắn gọn, không viết tắt lạ                 |
| M9  | Dùng toàn bộ bằng bàn phím (Tab, Enter, Esc)                                        | Luôn thấy vị trí con trỏ, thoát được mọi cửa sổ             |
| M10 | Kiểm một bộ dữ liệu thật với Minitab hoặc phần mềm đã thẩm định                     | Trùng trong phạm vi làm tròn                                |
| M11 | File thật lớn nhất đang dùng                                                        | Vẽ được, thao tác không bị treo                             |
| M12 | Chuột phải, nhấn giữ trên máy tính bảng, mở từng lệnh                               | Menu đúng phần đã bấm, không che điểm                       |
| M13 | Lưu, đóng hẳn trình duyệt, mở lại file HTML từ ổ đĩa                                | Thay đổi đã lưu còn nguyên (Edge, Chrome trên máy công ty)  |
| M14 | Gõ ghi chú bằng UniKey, EVKey hoặc bộ gõ của Windows, kiểu Telex                    | Chữ đúng dấu, lưu và mở lại được                            |
| M15 | Giao diện Nhật, Trung, Hàn trên máy Windows; nhờ người biết tiếng đọc lại thuật ngữ | Chữ hiện đúng phông, đúng thuật ngữ chất lượng của nước đó  |

## 4. Phạm vi kiểm tra theo loại sửa

Test tự động luôn chạy toàn bộ.

| Sửa phần                   | Mục thủ công                                |
| -------------------------- | ------------------------------------------- |
| Công thức, thêm đồ thị     | M8, M10, M11                                |
| Giao diện, CSS             | M1, M4, M5, M6, M9, M12, M13, M14           |
| Chữ, bản dịch, Trợ giúp    | M8                                          |
| Xuất, báo cáo              | M1, M2, M3                                  |
| Trợ lý AI                  | M7                                          |
| Thư viện (Plotly, SheetJS) | Tất cả; cập nhật bảng thư viện và giấy phép |
| Bản phát hành              | Tất cả                                      |

## 5. Biên bản kiểm tra

| Phiên bản | Ngày       | Người kiểm | Tự động (đạt/tổng) | Mục thủ công đã làm | Mục lỗi | Kết luận          |
| --------- | ---------- | ---------- | ------------------ | ------------------- | ------- | ----------------- |
| 0.0.1     | 2027-01-01 | Claude     | 65/65              | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.0.2     | 2027-01-01 | Claude     | 65/65              | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.1.0     | 2027-01-01 | Claude     | 80/80              | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.2.0     | 2027-01-01 | Claude     | 100/100            | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.3.0     | 2027-01-01 | Claude     | 113/113            | Chưa làm            | U5, U6  | Đã sửa ở 0.3.1    |
| 0.3.1     | 2027-01-01 | Claude     | 115/115            | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.4.0     | 2027-01-01 | Claude     | 126/126            | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.4.1     | 2027-01-01 | Claude     | 127/127            | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.4.2     | 2027-01-01 | Claude     | 129/129            | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.5.0     | 2027-01-02 | Claude     | 134/134            | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.6.0     | 2027-01-02 | Claude     | 141/141            | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.7.1     | 2027-01-02 | Claude     | 155/155            | Chưa làm            | Không   | Chờ kiểm thủ công |
| 0.8.0     | 2027-01-02 | Claude     | 159/159            | Chưa làm            | Không   | Chờ kiểm thủ công |

## 6. Quy tắc duy trì

- Sửa một lỗi thì thêm một điểm kiểm tra cho lỗi đó.
- Đổi chữ có chủ ý trong kết quả: khai báo ở hàm `norm` của `tests/run.js`, không tạo lại baseline. `options-baseline.json` chỉ có mã băm nên `norm` không áp dụng được cho bản cũ: trước khi tạo lại, chạy với cách ghi cũ và chứng minh O1 đạt.
- Không xoá hoặc nới điểm kiểm tra để có kết quả đạt.
