/* SPC Tracker. Text of the Help window: basics, one article per family of methods, how-to pages.
   Small markup: "- " list, "1. " steps, "| a | b |" table with a header row, "= " formula, "! " remark,
   **bold**, ‹name› the exact name of a button or field (checked by test G9), [[type|text]] opens a chart, {{tool|text}} opens a tool. Numbers are written 1.5 and shown as
   1,5 in Vietnamese text, except in the example, which repeats the numbers of the chart. */
(function () {
  "use strict";

  /* id, title, vi, en */
  const PAGES = [
    [
      "start",
      ["Bài học 10 phút", "Ten-minute lesson"],
      `Kiểm tra bề rộng mạch FPC sau ăn mòn: quá trình có ổn định không, có đạt giới hạn không.
1. **Tải ví dụ.** Bấm nút cuối bài. Bảng có 25 tấm theo thứ tự sản xuất, mỗi tấm một số đo.
2. **Xem độ ổn định.** Đồ thị [[imr|I-MR]] đánh dấu đỏ tấm 14, 24, 25. Tấm 14 là sự cố riêng lẻ; 24 và 25 nằm cuối một chuỗi 8 tấm cùng phía, nghĩa là trung bình đã dịch.
3. **Tìm nguyên nhân.** Nhiệt độ dung dịch ở tấm 14 là 46.9 °C, trong khi các tấm khác khoảng 50 °C. Cột bên cạnh số đo thường chứa câu trả lời.
4. **Chưa tính Cpk.** Quá trình chưa ổn định nên Cpk chưa dự đoán được gì. Xử lý nguyên nhân trước, rồi thu dữ liệu mới.
5. **Ghi lại.** ‹Lưu› giữ thay đổi bạn đã làm trên đồ thị. ‹Báo cáo› → ‹Thêm đồ thị này› gom vào báo cáo. ‹Xuất› tạo ảnh, Excel, Word, PowerPoint.
Với dữ liệu của bạn: tab ‹Dữ liệu› → ‹Mở file›, hoặc dán bảng từ Excel. Dòng đầu là tên cột.`,
      `Check the line width of an FPC after etching: is the process stable, and does it meet the limits?
1. **Load the example.** Press the button at the end. The table holds 25 panels in production order, one value each.
2. **Look at stability.** The [[imr|I-MR]] chart marks panels 14, 24 and 25 in red. Panel 14 is a single event; 24 and 25 end a run of 8 panels on one side, so the mean has moved.
3. **Find the cause.** The etchant was 46.9 °C at panel 14 and about 50 °C at the others. The column next to the measurement often holds the answer.
4. **No Cpk yet.** The process is not stable, so Cpk predicts nothing. Remove the cause first, then collect new data.
5. **Keep it.** ‹Save› keeps what you changed on the chart. ‹Report› → ‹Add this chart› collects it. ‹Export› makes an image, Excel, Word or PowerPoint.
With your own data: ‹Data› tab → ‹Open file›, or paste a table from Excel. The first row holds the column names.`,
      "imr",
    ],
    [
      "screen",
      ["Màn hình chính", "Main screen"],
      `| Vùng | Dùng để |
| Biểu tượng SPC Tracker | Về Trang chủ |
| Kính lúp, hoặc Ctrl + K | Tìm đồ thị, nút lệnh, ô nhập, mục trợ giúp. Chọn kết quả là tới đúng nơi đó. Gõ không dấu cũng được |
| Dải lệnh phía trên | Chọn đồ thị theo mục đích. Mũi tên ở góc nhóm mở mọi đồ thị của nhóm; bấm lần nữa để đóng |
| Tab ‹Đồ thị›, màu xanh cổ vịt | Hiện khi đã có đồ thị: ẩn hiện thành phần, thêm ghi chú, trình bày |
| Hàng nút trên đồ thị | Phóng vùng, di chuyển, phóng to, thu nhỏ, khung nhìn trước và sau, xem toàn bộ |
| Khung bên trái | ‹Dữ liệu›, ‹Thiết lập›, ‹Định dạng› |
| Khung đồ thị | Đồ thị, kết luận, bảng kết quả, công thức và nguồn |
| ‹Hoàn tác (Ctrl+Z)›, ‹Làm lại (Ctrl+Y)› | Bỏ hoặc lấy lại từng thay đổi của đồ thị |
| Nút ‹Lưu› | Sáng lên khi có thay đổi chưa lưu |
**Cần thêm chỗ**
- Thu gọn dải lệnh: bấm đúp vào một tab, hoặc Ctrl + F1. Làm lại để mở ra.
- Màn hình hẹp: nút ít dùng chuyển vào thư viện ở góc nhóm.
**Màn hình lớn**
- Chữ, khung và đồ thị tự tăng theo màn hình 2K, 4K. Chỉnh thêm bằng Ctrl và phím + hoặc −.
- TV, máy chiếu: nút ‹Trình chiếu toàn màn hình› chỉ giữ đồ thị và kết quả. Esc để thoát.
**Máy tính bảng, điện thoại**
- Khung bên trái mở bằng nút ‹Dữ liệu và thiết lập›.
- Nhấn giữ trên đồ thị để mở lệnh.`,
      `| Area | Use |
| SPC Tracker icon | Back to Home |
| Magnifier, or Ctrl + K | Finds charts, buttons, inputs and sections of Help. Choosing a result goes to that place |
| Ribbon | Choose a chart by purpose. The arrow in the corner of a group opens all its charts; press again to close |
| ‹Chart› tab, teal | Shown once there is a chart: show and hide elements, add notes, appearance |
| Buttons above the chart | Zoom to a region, pan, zoom in, zoom out, previous and next view, full view |
| Left panel | ‹Data›, ‹Setup›, ‹Format› |
| Chart panel | Chart, conclusion, results, formula and sources |
| ‹Undo (Ctrl+Z)›, ‹Redo (Ctrl+Y)› | Take back or repeat each change of the chart |
| ‹Save› button | Lights up when there are unsaved changes |
**More room**
- Fold the ribbon: double-click a tab, or Ctrl + F1. Repeat to open it.
- Narrow screen: less used buttons move into the gallery in the corner of the group.
**Large screens**
- Text, panels and charts grow on 2K and 4K screens. Fine-tune with Ctrl and + or −.
- TV, projector: ‹Full-screen presentation› keeps only the chart and the result. Esc leaves it.
**Tablet, phone**
- The left panel opens with ‹Data and setup›.
- Press and hold on the chart to open its commands.`,
    ],
    [
      "limits",
      ["Giới hạn kiểm soát và giới hạn kỹ thuật", "Control limits and specification limits"],
      `Hai loại giới hạn trả lời hai câu hỏi khác nhau, không dùng thay cho nhau.
| Nội dung | Giới hạn kiểm soát | Giới hạn kỹ thuật |
| Ký hiệu | UCL, LCL | USL, LSL |
| Lấy từ | Dữ liệu: trung bình ± 3σ | Bản vẽ hoặc khách hàng |
| Câu hỏi | Quá trình có ổn định không? | Sản phẩm có đạt không? |
| Khi vượt | Tìm nguyên nhân đặc biệt | Xử lý sản phẩm không đạt |
**Ví dụ**
Bề rộng mạch có UCL 53.8 µm và USL 58 µm. Tấm 14 đo được 55.6 µm: vẫn đạt bản vẽ, nhưng quá trình đã có bất thường. Chờ đến khi vượt USL mới xử lý là quá muộn.
! Không vẽ LSL, USL lên biểu đồ Xbar để kết luận đạt hay không đạt: trung bình của nhóm luôn dao động ít hơn từng sản phẩm.`,
      `The two kinds of limits answer two different questions. One cannot replace the other.
| | Control limits | Specification limits |
| Symbol | UCL, LCL | USL, LSL |
| Come from | The data: mean ± 3σ | The drawing or the customer |
| Question | Is the process stable? | Does the product conform? |
| When exceeded | Look for a special cause | Handle the nonconforming product |
**Example**
Line width has a UCL of 53.8 µm and a USL of 58 µm. Panel 14 measures 55.6 µm: it still meets the drawing, but the process has already changed. Waiting until USL is exceeded is too late.
! Do not judge conformity by drawing LSL and USL on an Xbar chart: subgroup means always vary less than single products.`,
      "imr",
    ],
    [
      "variation",
      ["Biến động và phân bố", "Variation and distribution"],
      `Mọi quá trình đều dao động. Việc cần làm phụ thuộc vào loại nguyên nhân.
| Loại | Đặc điểm | Ví dụ ở xưởng FPC | Việc cần làm |
| Nguyên nhân chung | Luôn có, mức dao động đoán trước được | Dao động nhỏ của áp lực phun, độ dày đồng nền | Cải tiến cả hệ thống |
| Nguyên nhân đặc biệt | Chỉ có ở một số thời điểm | Vòi phun tắc, sai nhiệt độ dung dịch | Tìm và loại bỏ ngay |
**Ba con số mô tả phân bố**
- **Trung bình x̄:** vị trí.
- **Độ lệch chuẩn σ:** độ phân tán. Với phân bố chuẩn, khoảng ± 3σ chứa 99.73% giá trị.
- **Hình dạng:** lệch một phía thường gặp ở chiều dày mạ mỏng, độ nhám, số đo không thể âm.
**Hai cách tính σ**
- **Trong nhóm:** chỉ gồm dao động ngắn hạn. Dùng cho giới hạn kiểm soát, Cp, Cpk.
- **Toàn bộ:** gồm cả thay đổi giữa các ca, các lô. Dùng cho Pp, Ppk.
Hai giá trị cách xa nhau cho thấy quá trình thay đổi theo thời gian.`,
      `Every process varies. What to do depends on the kind of cause.
| Kind | Sign | Example in an FPC shop | Action |
| Common cause | Always there, within a predictable range | Small changes in spray pressure or base copper | Improve the whole system |
| Special cause | Present only at some times | Blocked nozzle, wrong etchant temperature | Find and remove it now |
**Three figures describe a distribution**
- **Mean x̄:** location.
- **Standard deviation σ:** spread. In a normal distribution ± 3σ holds 99.73% of the values.
- **Shape:** skew is common for thin plating, roughness and other values that cannot be negative.
**Two ways to calculate σ**
- **Within subgroups:** short-term variation only. Used for control limits, Cp and Cpk.
- **Overall:** includes changes between shifts and lots. Used for Pp and Ppk.
A large gap between the two shows that the process changes over time.`,
      "describe",
    ],
    [
      "order",
      ["Trình tự phân tích", "Order of analysis"],
      `Làm đúng thứ tự. Mỗi bước chỉ có ý nghĩa khi bước trước đã đạt.
| Bước | Câu hỏi | Công cụ | Đạt khi |
| 1 | Số đo có tin được không? | [[gagetype1|Cg, Cgk]], [[gage|Gage R&R]] | Cgk ≥ 1.33; %GRR ≤ 10% |
| 2 | Quá trình có ổn định không? | [[imr|I-MR]], [[xbar|Xbar-R]], [[attr|p, np, c, u]] | Không còn tín hiệu chưa giải thích |
| 3 | Dữ liệu có gần chuẩn không? | [[qq|Q-Q]] | p ≥ 0.05, điểm gần đường thẳng |
| 4 | Quá trình có đáp ứng yêu cầu không? | [[capreport|Báo cáo Cpk]] | Cpk đạt mức khách hàng yêu cầu |
| 5 | Yếu tố nào cần đổi? | [[anova1|ANOVA]], [[regress|Hồi quy]], [[doe|DOE]] | Xác nhận lại bằng mẻ thử |
| 6 | Cải tiến có giữ được không? | Quay lại bước 2 | Biểu đồ ổn định ở mức mới |
Các mức trên là thông lệ. Yêu cầu của khách hàng hoặc công ty được ưu tiên.`,
      `Keep this order. Each step has meaning only when the one before it has passed.
| Step | Question | Tool | Passed when |
| 1 | Can the measurement be trusted? | [[gagetype1|Cg, Cgk]], [[gage|Gage R&R]] | Cgk ≥ 1.33; %GRR ≤ 10% |
| 2 | Is the process stable? | [[imr|I-MR]], [[xbar|Xbar-R]], [[attr|p, np, c, u]] | No unexplained signal is left |
| 3 | Is the data roughly normal? | [[qq|Q-Q]] | p ≥ 0.05, points near the line |
| 4 | Does the process meet the requirement? | [[capreport|Cpk report]] | Cpk reaches the customer's level |
| 5 | Which factor should change? | [[anova1|ANOVA]], [[regress|Regression]], [[doe|DOE]] | Confirmed by a trial lot |
| 6 | Does the improvement last? | Back to step 2 | The chart is stable at the new level |
These levels are common practice. Customer or company requirements take priority.`,
    ],
    [
      "size",
      ["Cỡ mẫu và nhóm con", "Sample size and subgroups"],
      `**Nhóm con**
Các mẫu trong một nhóm lấy gần nhau về thời gian, cùng máy, cùng cuộn, để chỉ chứa dao động ngắn hạn. Các nhóm cách nhau đủ xa để thấy thay đổi của quá trình.
! Không gộp nhiều máy, nhiều khuôn hoặc nhiều vị trí trên tấm vào một nhóm. Chênh lệch giữa chúng làm giới hạn rộng ra và che tín hiệu.
**Cỡ mẫu thường dùng**
| Việc | Số lượng | Lý do |
| Lập giới hạn kiểm soát | 20–25 nhóm | Giới hạn đủ ổn định |
| Cp, Cpk | Từ 100 giá trị, 25 nhóm | Khoảng tin cậy không quá rộng |
| Cm, Cmk | 50 chi tiết liên tiếp | Chỉ xét riêng máy |
| Gage R&R | 10 mẫu × 3 người × 2–3 lần | Mẫu phải trải hết khoảng biến động |
| So sánh hai nhóm | Tính bằng [[power|Cỡ mẫu]] | Tùy mức chênh cần phát hiện |
**Ví dụ**
Muốn phát hiện mức chênh bằng đúng 1σ giữa hai nguồn mạ, với α 5% và công suất 90%, cần 23 mẫu mỗi nhóm.`,
      `**Subgroups**
Parts in one subgroup are taken close together in time, from the same machine and roll, so they hold short-term variation only. Subgroups are far enough apart to show changes of the process.
! Do not mix machines, tools or panel positions in one subgroup. The differences between them widen the limits and hide signals.
**Usual sample sizes**
| Task | Amount | Reason |
| Set control limits | 20–25 subgroups | Limits are steady enough |
| Cp, Cpk | 100 values or more in 25 subgroups | The confidence interval is not too wide |
| Cm, Cmk | 50 parts in a row | Judges the machine alone |
| Gage R&R | 10 parts × 3 people × 2–3 trials | Parts must cover the whole range |
| Compare two groups | Calculate with [[power|Sample size]] | Depends on the difference to detect |
**Example**
To detect a difference of exactly 1σ between two plating rectifiers with α 5% and power 90%, take 23 samples per group.`,
      "power",
    ],
    [
      "data",
      ["Nạp và làm sạch dữ liệu", "Loading and cleaning data"],
      `**Định dạng hỗ trợ**
.xlsx, .xls, .csv, .txt, .tsv, hoặc bảng sao chép từ Excel. File nhiều sheet: chọn ở ô Chọn sheet.
**Bảng nên có dạng**
- Mỗi cột một đại lượng, mỗi dòng một lần đo. Dòng đầu là tên cột, kèm đơn vị trong ngoặc.
- Giữ đúng thứ tự thời gian khi dùng biểu đồ kiểm soát hoặc Cp, Cpk.
- Bỏ dòng tổng, ô gộp và đơn vị trong ô số.
| Lô | Người đo | Bề rộng mạch (µm) |
| L01 | NV1 | 50.2 |
| L01 | NV1 | 49.5 |
| L02 | NV2 | 50.9 |
**Dấu thập phân**
Phần mềm tự nhận dấu chấm hoặc dấu phẩy. Với số như ’12.005’, phần mềm hỏi lại vì có hai cách đọc. Thay đổi ở mục Định dạng dữ liệu.
**Ghép, tính cột mới, lọc**
- Ghép file thứ hai theo cột đầu tiên.
- Tạo cột bằng công thức: ’c2*1.8+32’, với c2 là cột thứ hai.
- Lọc theo điều kiện. File gốc không bị thay đổi.
**Học từ ví dụ**
1. Mở một đồ thị rồi bấm ‹Tải ví dụ›. Bảng mẫu hiện ở tab ‹Dữ liệu›, các ô ở tab ‹Thiết lập› đã điền sẵn. Chữ mờ như "ví dụ: 40" chỉ là gợi ý, chưa được dùng để tính.
2. Sửa một số trong bảng để xem đồ thị đổi theo. Bảng trên 200 dòng chỉ xem.
3. Dán bảng của bạn vào cùng ô đó khi đã quen.
Dữ liệu của bạn được giữ khi xem ví dụ. Nút ‹Quay lại dữ liệu của tôi› nằm trên đồ thị.`,
      `**Supported formats**
.xlsx, .xls, .csv, .txt, .tsv, or a table copied from Excel. For a file with several sheets, choose one under Sheet.
**Recommended layout**
- One quantity per column, one measurement per row. The first row holds names, with the unit in brackets.
- Keep the time order for control charts and Cp, Cpk.
- Remove total rows, merged cells and units inside number cells.
| Lot | Operator | Line width (µm) |
| L01 | OP1 | 50.2 |
| L01 | OP1 | 49.5 |
| L02 | OP2 | 50.9 |
**Decimal separator**
Dots and commas are detected automatically. For a value such as ’12.005’ the software asks, because it can be read in two ways. Change it under Data format.
**Join, add a column, filter**
- Join a second file on the first column.
- Create a column from a formula: ’c2*1.8+32’, where c2 is the second column.
- Filter by a condition. The source file is never changed.
**Learning from the example**
1. Open a chart and press ‹Load example›. The sample table appears on the ‹Data› tab and the inputs on the ‹Setup› tab are filled in. Grey text such as "e.g. 40" is a hint and is not used in the calculation.
2. Change a number in the table and watch the chart follow. Tables over 200 rows are read-only.
3. Paste your own table into the same box when you are ready.
Your data is kept while you look at an example. ‹Back to my data› stands above the chart.`,
    ],
    [
      "setup",
      ["Thiết lập phân tích", "Setting up an analysis"],
      `Tab Thiết lập chỉ hiện các ô cần cho đồ thị đang mở, theo thứ tự:
- **Cột dữ liệu:** cột đo, cột nhóm, cột thời gian.
- **Giới hạn và yêu cầu:** LSL, USL, giá trị đích, chỉ số yêu cầu. Dung sai một phía: để trống phía không có.
- **Quy tắc:** cách phát hiện bất thường, số điểm đầu dùng để tính giới hạn.
- **Tuỳ chọn:** các thông số ít thay đổi.
Kết quả cập nhật ngay sau mỗi thay đổi.
**Chọn bộ quy tắc**
| Bộ | Báo khi | Dùng khi |
| Cơ bản | Ngoài 3σ; 8 điểm cùng phía | Theo dõi hằng ngày |
| 7 điểm | Ngoài 3σ; 7 điểm cùng phía; 7 điểm tăng hoặc giảm | Khách hàng yêu cầu luật 7 điểm |
| Western Electric | 4 luật theo vùng σ | Cần bắt dịch chuyển nhỏ |
| Nelson | 8 luật | Phân tích sâu, chấp nhận báo động giả nhiều hơn |
! Chọn bộ quy tắc trước khi xem dữ liệu. Bật càng nhiều luật, báo động giả càng nhiều.`,
      `The Setup tab shows only the inputs the open chart needs, in this order:
- **Data columns:** measurement, group and time columns.
- **Limits and requirements:** LSL, USL, target, required index. For a one-sided tolerance leave the other side empty.
- **Rules:** tests for abnormal points, number of first points used for the limits.
- **Options:** settings that rarely change.
Results update after every change.
**Choosing a rule set**
| Set | Signals when | Use for |
| Basic | Outside 3σ; 8 points on one side | Daily monitoring |
| 7 points | Outside 3σ; 7 points on one side; 7 points rising or falling | Customers who ask for the 7-point rule |
| Western Electric | 4 zone rules | Smaller shifts |
| Nelson | 8 rules | Deep analysis, more false alarms accepted |
! Choose the rules before looking at the data. The more rules are on, the more false alarms.`,
    ],
    [
      "look",
      ["Tùy chỉnh đồ thị", "Customising a chart"],
      `**Chọn thẳng trên đồ thị**
| Thao tác | Kết quả |
| Bấm vào điểm, đường, cột, ghi chú | Hiện lệnh ngay cạnh: xem, sửa, ẩn, định dạng. Phím Delete để ẩn hoặc xoá |
| Bấm vào tiêu đề, tên trục, chữ trong chú giải | Sửa chữ tại chỗ |
| Bấm vào ký hiệu trong chú giải | Ẩn, hiện chuỗi |
| Tab ‹Đồ thị› → ‹Thành phần› | Bật tắt từng phần: tiêu đề, tên trục, lưới, đường giới hạn, từng chuỗi |
Phần đã ẩn luôn lấy lại được ở ‹Thành phần›. Ẩn không làm đổi kết quả tính.
**Đổi tên rồi muốn quay lại**
- Nút mũi tên vòng cạnh tiêu đề hoặc tên trục đưa chữ về ban đầu.
- ‹Hoàn tác (Ctrl+Z)› bỏ từng bước, kể cả trục, màu, ghi chú. Loại điểm khỏi tính toán không nằm trong hoàn tác: dùng lệnh Khôi phục điểm.
**Phóng to một vùng**
1. Bấm ‹Phóng vùng› trên đồ thị, kéo chọn vùng. Mỗi lần bấm phóng một vùng.
2. Đang kéo mà đổi ý: bấm Esc. Đã phóng xong: Esc đưa về khung nhìn trước.
3. ‹Xem toàn bộ› đưa về ban đầu. Khi chưa chọn công cụ, kéo chuột không làm đổi đồ thị.
**Các nơi khác, mỗi nơi một việc**
| Nơi | Dùng để |
| Chuột phải trên đồ thị | Làm việc với đúng phần đã bấm. Nhấn giữ trên màn hình chạm; Shift + F10 trên bàn phím |
| Tab ‹Đồ thị› | Bật tắt nhanh, thêm đường và ghi chú |
| Tab ‹Định dạng› | Nhập số, tên, màu chính xác |
| Nơi bấm chuột phải | Lệnh |
| Điểm dữ liệu | Xem dòng, ghi chú, loại khỏi tính toán, khôi phục |
| Đường nối | Ẩn chuỗi, định dạng chuỗi |
| Trục | Khoảng tự động, thang log, thêm đường tham chiếu, định dạng trục |
| Tiêu đề, tên trục | Sửa chữ, trở về tên ban đầu, ẩn |
| Đường giới hạn | Mở ô tương ứng ở tab Thiết lập, ẩn |
| Chú giải | Vị trí, ẩn, định dạng |
| Nền đồ thị | ‹Thêm›, ‹Định dạng›, ‹Sao chép ảnh› |
**Sửa trục, màu, tên cho chính xác**
1. Mở tab ‹Định dạng›, chọn phần cần sửa ở ô ‹Phần cần định dạng›.
2. Mỗi ô hiện giá trị đồ thị đang dùng. Chữ "Tự động" nghĩa là phần mềm tự tính.
3. Nhập giá trị mới. Có thể chỉ nhập Min hoặc chỉ nhập Max; đầu còn lại vẫn tự động.
4. Bấm "↺ Tự động" ở cạnh ô để trả về ban đầu.
| Phần | Định dạng được |
| ‹Toàn đồ thị› | Phông và màu chữ, màu nền, bảng màu |
| ‹Tiêu đề› | Cỡ, màu, kiểu chữ, phông, căn lề |
| ‹Trục X›, ‹Trục Y› | Khoảng, bước chia, số lẻ, góc xoay, cỡ và màu chữ, nét trục, lưới |
| ‹Đường giới hạn›, ‹Đường tâm› | Màu, độ dày, kiểu đường |
| Từng chuỗi hoặc ‹Tất cả chuỗi› | Màu, độ dày, kiểu đường, cách nối, kiểu và cỡ điểm, màu nền, viền, độ đậm |
| ‹Chú giải› | Vị trí, cỡ và màu chữ, nền, viền |
Điểm vi phạm có màu đỏ và hình thoi lớn hơn, nên in đen trắng vẫn thấy; đổi màu chuỗi thì điểm đó vẫn đỏ. Định dạng không làm đổi kết quả tính.
**Thêm ghi chú**
1. Bấm chuột phải vào chỗ cần ghi → ‹Thêm› → ‹Ghi chú…›.
2. Gõ nội dung, Enter. Vị trí đã điền sẵn theo chỗ vừa bấm.
3. Cùng hộp đó có cỡ, màu, phông, đậm, nghiêng, gạch chân, nền, viền, mũi tên.
4. Kéo mũi tên hoặc chữ để dời. Sửa, xoá: bấm vào ghi chú, hoặc dùng danh sách ở tab ‹Định dạng› → ‹Ghi chú›.
Bấm ra ngoài hoặc bấm ‹Lưu› khi đang gõ vẫn giữ nội dung; Esc là bỏ.
Đường tham chiếu làm tương tự: có màu, độ dày, kiểu đường riêng cho từng đường.
**Loại điểm khỏi tính toán**
1. Bấm chuột phải vào điểm → Loại khỏi tính toán.
2. Nhập lý do, ví dụ: đo nhầm tấm, đã đo lại. Bắt buộc có lý do.
3. Điểm vẫn hiện ở dạng rỗng. Kết quả và báo cáo ghi số điểm đã loại.
! Chỉ loại khi đã xác minh nguyên nhân. Loại điểm xấu để tăng Cpk là làm sai kết quả.
**Dùng lại kiểu trình bày**
- Tab ‹Đồ thị› → ‹Mẫu› lưu một kiểu để áp dụng cho dữ liệu khác. ‹Đặt lại› trả định dạng về ban đầu.
Chỉnh sửa trên đồ thị không đi kèm mã Python.`,
      `**Click on the chart itself**
| Action | Result |
| Click a point, line, bar or note | Its commands appear beside it: view, edit, hide, format. Delete hides or removes it |
| Click the title, an axis name, a text in the legend | Edit the text in place |
| Click a symbol in the legend | Hide or show the series |
| ‹Chart› tab → ‹Elements› | Switch each part: title, axis names, grid, limit lines, each series |
What is hidden can always be found again under ‹Elements›. Hiding does not change the results.
**Going back after a new name**
- The round arrow beside the title or an axis name brings the first text back.
- ‹Undo (Ctrl+Z)› takes back one step at a time, also axes, colours and notes. Leaving a point out is not part of undo: use Restore this point.
**Zooming to a region**
1. Press ‹Zoom to a region› above the chart and drag. One press zooms one region.
2. Changed your mind while dragging: press Esc. After zooming, Esc goes to the previous view.
3. ‹Full view› shows everything. Without a tool, dragging does not change the chart.
**Other places, one job each**
| Place | Use |
| Right-click on the chart | Work with the part you clicked. Press and hold on a touch screen; Shift + F10 on the keyboard |
| ‹Chart› tab | Quick switches, add lines and notes |
| ‹Format› tab | Exact numbers, names and colours |
| Right-click on | Commands |
| Data point | View the row, note, leave out of calculation, restore |
| Line | Hide the series, format the series |
| Axis | Automatic range, log scale, add a reference line, format the axis |
| Title, axis name | Edit the text, back to the first name, hide |
| Limit line | Opens its input on the Setup tab, hide |
| Legend | Position, hide, format |
| Chart background | ‹Add›, ‹Format›, ‹Copy the image› |
**Exact axes, colours and names**
1. Open the ‹Format› tab and choose the part under ‹Part to format›.
2. Each field shows the value the chart uses now. "Automatic" means the software works it out.
3. Enter a new value. Min or Max alone is enough; the other end stays automatic.
4. Press "↺ Automatic" next to the field to go back.
| Part | What can be set |
| ‹Whole chart› | Font and text colour, background, palette |
| ‹Title› | Size, colour, style, font, alignment |
| ‹X axis›, ‹Y axis› | Range, step, decimals, angle, text size and colour, axis line, grid |
| ‹Limit lines›, ‹Centre line› | Colour, width, style |
| One series or ‹All series› | Colour, width, line style, connection, marker and size, fill, border, opacity |
| ‹Legend› | Position, text size and colour, fill, border |
Points out of limits are red and larger diamonds, so they also show in black and white; they stay red when the colour of a series changes. Formatting does not change the results.
**Adding a note**
1. Right-click the place → ‹Add› → ‹Note…›.
2. Type the text and press Enter. The position is already the place you clicked.
3. The same box has size, colour, font, bold, italic, underline, fill, border and arrow.
4. Drag the arrow or the text to move it. To edit or delete: click the note, or use the list on the ‹Format› tab → ‹Notes›.
Pressing elsewhere or ‹Save› while typing keeps the text; Esc drops it.
Reference lines work the same way: each line has its own colour, width and style.
**Leaving a point out of the calculation**
1. Right-click the point → Leave out of calculation.
2. Enter a reason, for example: wrong panel measured, measured again. A reason is required.
3. The point stays on the chart as an open marker. Results and reports state how many points were left out.
! Leave a point out only when the cause is verified. Removing bad points to raise Cpk falsifies the result.
**Using a style again**
- ‹Chart› tab → ‹Style› saves a style to apply to other data. ‹Reset› puts the format back to the start.
Edits made on the chart are not included in the Python code.`,
    ],
    [
      "save",
      ["Lưu thay đổi", "Saving changes"],
      `Thay đổi trên đồ thị chỉ được giữ khi bạn bấm ‹Lưu› hoặc Ctrl + S. Nút sáng lên khi có thay đổi chưa lưu.
**Khi quên lưu**
Mở đồ thị khác, file khác hoặc ví dụ khác, phần mềm hỏi và nêu những gì đã đổi:
| Nút | Kết quả |
| ‹Lưu› | Giữ thay đổi, rồi đi tiếp |
| ‹Loại bỏ› | Trả đồ thị về lần lưu gần nhất, rồi đi tiếp |
| ‹Huỷ› | Ở lại, chưa đổi gì |
Khi đóng trang, trình duyệt hiện câu hỏi riêng của nó. Trình duyệt không cho thêm nút Lưu ở đó: chọn ở lại, rồi bấm ‹Lưu›.
**Những gì được lưu**
- Các ô ở tab ‹Thiết lập›: cột, LSL, USL, quy tắc.
- Các ô ở tab ‹Định dạng›: tiêu đề, trục, màu, đường tham chiếu, ghi chú và vị trí đã kéo.
- Khoảng đang phóng to. Chỉ phóng to thì phần mềm không hỏi; muốn giữ thì bấm ‹Lưu›.
- Bảng ví dụ đã sửa. Nút ‹Về dữ liệu mẫu gốc› trả bảng về ban đầu.
**Những gì không được lưu**
- File và bảng số đo của bạn, điểm đã loại, cột tính thêm, bộ lọc và danh sách báo cáo. Muốn giữ tất cả, lưu dự án ở ‹Tệp›.
**Lưu theo đồ thị và dữ liệu**
Mỗi bản lưu thuộc về một loại đồ thị với đúng một bảng dữ liệu, nên ghi chú của lô này không hiện trên lô khác. Muốn dùng lại kiểu trình bày cho dữ liệu mới, dùng ‹Mẫu› ở tab ‹Đồ thị›.
! Bản lưu nằm trong trình duyệt của máy này. Xoá dữ liệu trình duyệt hoặc đổi máy thì không còn. Kết quả cần giữ lâu dài: lưu file dự án hoặc xuất báo cáo.`,
      `Changes on a chart are kept only when you press ‹Save› or Ctrl + S. The button lights up when there are unsaved changes.
**When you forget to save**
Opening another chart, file or example asks first and names what was changed:
| Button | Result |
| ‹Save› | Keeps the changes, then goes on |
| ‹Discard› | Puts the chart back to the last save, then goes on |
| ‹Cancel› | Stays, nothing changes |
When the page is closed, the browser shows its own question. A Save button cannot be added there: choose to stay, then press ‹Save›.
**What is saved**
- The inputs on the ‹Setup› tab: columns, LSL, USL, rules.
- The inputs on the ‹Format› tab: title, axes, colours, reference lines, notes and where you moved them.
- The zoomed range. Zooming alone does not ask; press ‹Save› to keep it.
- An edited sample table. ‹Back to the original sample› restores the table.
**What is not saved**
- Your file and your measurements, points left out, added columns, filters and the report list. To keep all of them, save the project under ‹File›.
**Saved per chart and data**
Each save belongs to one type of chart with exactly one table, so a note on this lot does not appear on another lot. To use a style with new data, take ‹Style› on the ‹Chart› tab.
! Saves stay in the browser of this computer. They are gone when the browser data is cleared or on another computer. Save a project file or export a report for results you must keep.`,
    ],
    [
      "projectfile",
      ["File dự án và bản nháp", "Project file and draft"],
      `File dự án (đuôi .spct) giữ toàn bộ phần đang làm để mở lại sau này hoặc trên máy khác.
**Lưu và mở**
1. Bấm ‹Tệp› ở đầu ribbon → ‹Lưu dự án (.spct)›.
2. Lần sau bấm ‹Mở dự án (.spct)›, hoặc mở bằng nút ‹Mở file›.
Trên Edge và Chrome, lần lưu sau ghi đè đúng file đó. Trên Firefox và Safari, mỗi lần lưu tải về một file mới.
**Trong file có gì**
- Bảng số đo như lúc nạp, cùng dấu thập phân, cột tính thêm, ô đã sửa, bộ lọc, điểm đã loại và lý do.
- Thiết lập, định dạng, ghi chú của mọi đồ thị đã lưu với bảng này.
- Danh sách báo cáo.
- Kết quả lúc lưu, để so lại. Nếu phiên bản mới tính ra số khác, phần mềm ghi rõ số nào khác.
Khi ghép hai file, dự án giữ bảng đã ghép.
**Nhật ký thay đổi**
Khi bạn đổi số liệu (mở bảng, lọc, loại điểm, sửa ô, thêm cột) hoặc lưu đồ thị, phần mềm ghi lại thời điểm, mục đã đổi, giá trị trước và sau. Xem ở ‹Tệp› → ‹Xem nhật ký›; tại đó gõ thêm lý do hoặc tải CSV. Gõ tên vào ô ‹Người sửa (không bắt buộc)› nếu muốn ghi ai đổi. Nhật ký nằm trong file dự án và đưa được vào báo cáo HTML, Word. Thay đổi trên dữ liệu ví dụ không được ghi.
! Ai sửa được file cũng sửa được nhật ký. Nó giúp tìm lại thay đổi, không thay cho chữ ký hoặc hệ thống có kiểm soát truy cập.
**Bản nháp**
Phần mềm tự giữ bản nháp trong trình duyệt sau mỗi thay đổi. Lỡ đóng trang, mở lại phần mềm rồi bấm “Mở lại” ở giữa màn hình. Bản nháp cũ hơn 7 ngày tự xoá, và chỉ giữ 3 bản gần nhất. Bản nháp không thay cho file dự án.
**Dữ liệu trong trình duyệt**
Thiết lập bạn lưu bằng nút ‹Lưu› nằm trong trình duyệt của máy này, tối đa 200 đồ thị gần nhất. Mở phần mềm ở nhiều cửa sổ thì các cửa sổ dùng chung phần đã lưu; khi cùng một đồ thị được lưu ở hai nơi, phần mềm hỏi giữ bản nào.
! File dự án chứa toàn bộ số đo: gửi file là gửi dữ liệu. Trên máy dùng chung, bấm ‹Tệp› → ‹Xoá dữ liệu trên máy này› khi làm xong: thiết lập đã lưu và bản nháp bị xoá.`,
      `A project file (.spct) keeps all of your work, to open it later or on another computer.
**Saving and opening**
1. Choose ‹File› at the start of the ribbon → ‹Save the project (.spct)›.
2. Next time choose ‹Open a project (.spct)›, or open it with ‹Open file›.
In Edge and Chrome the next save writes to the same file. In Firefox and Safari each save downloads a new file.
**What is in the file**
- The measurements as they were loaded, with the decimal sign, added columns, corrected cells, the filter, and the points left out with their reasons.
- Setup, format and notes of every chart saved with this table.
- The report list.
- The results at that time, for comparison. If a newer version calculates another number, the app names it.
After two files were merged, the project keeps the merged table.
**Change log**
When you change the data (open a table, filter, leave out a point, correct a cell, add a column) or save a chart, the app writes down the time, the item and the value before and after. See it under ‹File› → ‹Show the log›; there you can add a reason or download a CSV file. Type a name into ‹Changed by (optional)› if the log should tell who made a change. The log is part of the project file and can be added to the HTML and Word report. Changes of example data are not logged.
! Who can edit the file can edit the log. It helps to find a change; it does not replace a signature or a system with access control.
**Draft**
The app keeps a draft in the browser after each change. If the page was closed by mistake, open the app again and press “Open again” in the middle of the screen. Drafts older than 7 days are deleted, and only the 3 newest are kept. A draft does not replace a project file.
**Data in the browser**
What you save with ‹Save› stays in the browser of this computer, for the 200 most recent charts. Several windows of the app share what was saved; when the same chart was saved in two places, the app asks which version to keep.
! The project file holds all measurements: sending it is sending the data. On a shared computer, choose ‹File› → ‹Delete the data on this computer› when you finish: the saved setups and the drafts are deleted.`,
    ],
    [
      "export",
      ["Báo cáo và xuất file", "Report and export"],
      `**Báo cáo**
Gom tối đa 30 đồ thị vào một file HTML, mở bằng trình duyệt và in ra PDF. Mục Xem và sắp xếp dùng để đổi thứ tự hoặc xoá. Danh sách được giữ trong file dự án.
**Xuất**
| Loại | Dùng khi |
| PNG | Chèn vào văn bản |
| SVG | Cần phóng to, in khổ lớn |
| Excel, Word, PowerPoint | Gửi cả bảng kết quả. Có báo cáo thì xuất toàn bộ báo cáo, không thì xuất đồ thị đang mở. |
| Bảng kết quả | Dán vào Word hoặc email |
| Mã Python | Tính lại bằng matplotlib, numpy |
Đồ thị trong file Office là ảnh.`,
      `**Report**
Collects up to 30 charts in one HTML file that opens in a browser and prints to PDF. Use View and reorder to change the order or remove items. The list is kept in the project file.
**Export**
| Kind | Use |
| PNG | Insert in a document |
| SVG | Enlarge or print large |
| Excel, Word, PowerPoint | Send the results too. With a report the whole report is exported, otherwise the open chart. |
| Result table | Paste into Word or an email |
| Python code | Recalculate with matplotlib, numpy |
Charts in Office files are images.`,
    ],
    [
      "project",
      ["Dự án máy mới", "New machine project"],
      `Dành cho nhóm quy trình, chất lượng, bảo trì và sản phẩm khi mua máy mới. Mở ở {{project|Chất lượng & dự án → Dự án}}.
1. Nhập một lần thông tin máy, chi tiết, LSL, USL. Thông tin tự điền vào các báo cáo mở từ đây.
2. Chọn chặng, từ ý tưởng đến SOP, và đánh dấu việc đã xong. Dấu ● là bắt buộc.
3. Mở công cụ của chặng với dữ liệu của bạn hoặc dữ liệu mẫu.
4. Chuyển việc chưa xong thành danh sách tồn đọng để giao người và hạn.
| Chặng | Câu hỏi | Công cụ |
| Lập kế hoạch | Cần mấy máy, mua của ai? | [[machneed|Số máy]], [[vendorscore|Chấm nhà cung cấp]], [[tco|Chi phí vòng đời]] |
| Thiết kế | Rủi ro nào phải chặn trước? | [[fmeasheet|FMEA]], [[tolstack|Chuỗi dung sai]] |
| FAT, SAT | Máy có đạt yêu cầu không? | [[gaugesheet|Thiết bị đo]], [[relreport|Release máy]], [[runtest|Chạy thử]] |
| Release | Còn mục nào chưa đóng? | [[gatereport|Qua các chặng]], [[punchlist|Việc tồn]] |
| Sản xuất | Máy làm được bao nhiêu? | [[oee|OEE]], [[pminterval|Chu kỳ bảo trì]] |
Tiến độ chỉ lưu trong trình duyệt này.`,
      `For process, quality, maintenance and product engineers buying a new machine. Open it from {{project|Quality & projects → Project}}.
1. Enter the machine, part, LSL and USL once. They fill the reports opened from there.
2. Choose a stage, from idea to SOP, and tick finished work. ● marks mandatory items.
3. Open the tools of that stage with your own or sample data.
4. Turn unfinished items into a punch list with owners and due dates.
| Stage | Question | Tools |
| Planning | How many machines, from whom? | [[machneed|Machines needed]], [[vendorscore|Vendor score]], [[tco|Life-cycle cost]] |
| Design | Which risks must be blocked first? | [[fmeasheet|FMEA]], [[tolstack|Stack-up]] |
| FAT, SAT | Does the machine meet the requirement? | [[gaugesheet|Gauge]], [[relreport|Release]], [[runtest|Trial run]] |
| Release | What is still open? | [[gatereport|Stage gates]], [[punchlist|Punch list]] |
| Production | How much does it deliver? | [[oee|OEE]], [[pminterval|Maintenance interval]] |
Progress is stored only in this browser.`,
    ],
    [
      "ai",
      ["Trợ lý AI và riêng tư", "AI assistant and privacy"],
      `Dữ liệu được xử lý trong trình duyệt, không gửi đến máy chủ nào. Bản nháp của phần đang làm, gồm cả số đo, nằm trong trình duyệt của máy này tối đa 7 ngày; tắt ở ‹Tệp›. Trợ lý AI là tuỳ chọn, cần mạng và API key của bạn.
1. Nạp dữ liệu, mở {{ai|Trợ lý AI}}.
2. Chọn nhà cung cấp, dán API key. Key không được lưu.
3. Nhập yêu cầu, xem khung nội dung sẽ gửi, rồi bấm Gửi.
! Chỉ tên cột, kiểu dữ liệu, số dòng và yêu cầu được gửi; số đo không được gửi. Không đặt tên khách hàng hoặc thông tin mật trong tên cột. Với gói miễn phí của Google Gemini, Google có thể dùng nội dung gửi và người duyệt có thể đọc.`,
      `Data is processed in the browser and is not sent to any server. A draft of the open work, including the measurements, stays in the browser of this computer for up to 7 days; switch it off under ‹File›. The AI assistant is optional and needs an internet connection and your own API key.
1. Load data and open the {{ai|AI assistant}}.
2. Choose a provider and paste an API key. The key is not saved.
3. Enter a request, check the content to be sent, then press Send.
! Only column names, data types, the row count and your request are sent; measured values are not. Do not put customer names or confidential information in column names. On the free Google Gemini plan, Google may use the content and reviewers may read it.`,
    ],
    [
      "choose",
      ["Chọn đồ thị theo câu hỏi", "Choosing a chart by question"],
      `| Câu hỏi | Dùng |
| Quá trình có ổn định không? | [[imr|I-MR]], [[xbar|Xbar-R, Xbar-S]], [[attr|p, np, c, u]] |
| Quá trình có trôi chậm không? | [[ewma|EWMA]], [[cusum|CUSUM]] |
| Có đáp ứng dung sai không? | [[capreport|Báo cáo Cpk]], [[cmk|Cmk máy]] |
| Thiết bị đo có đủ tin cậy không? | [[gagetype1|Cg, Cgk]], [[gage|Gage R&R]] |
| Người kiểm ngoại quan có thống nhất không? | [[agreement|Đồng thuận]] |
| Hai nhóm có khác nhau không? | [[ttest2|Kiểm định t]], [[anova1|ANOVA]] (từ 3 nhóm) |
| Yếu tố nào ảnh hưởng đến kết quả? | [[regress|Hồi quy]], [[doe|DOE]] |
| Lỗi nào cần xử lý trước? | [[pareto|Pareto]] |
| Sản phẩm bền bao lâu? | [[weibullan|Weibull]] |
| Lấy bao nhiêu mẫu để nhận lô? | [[aql|AQL]] |
Cần gợi ý thêm: {{tasks|Chọn theo công việc}} · {{profile|Gợi ý theo CV}} · {{examples|Ví dụ theo công đoạn}}`,
      `| Question | Use |
| Is the process stable? | [[imr|I-MR]], [[xbar|Xbar-R, Xbar-S]], [[attr|p, np, c, u]] |
| Does it drift slowly? | [[ewma|EWMA]], [[cusum|CUSUM]] |
| Does it meet the tolerance? | [[capreport|Cpk report]], [[cmk|Machine Cmk]] |
| Can the gauge be trusted? | [[gagetype1|Cg, Cgk]], [[gage|Gage R&R]] |
| Do visual inspectors agree? | [[agreement|Agreement]] |
| Do two groups differ? | [[ttest2|t-test]], [[anova1|ANOVA]] (3 groups or more) |
| Which factors affect the result? | [[regress|Regression]], [[doe|DOE]] |
| Which defect comes first? | [[pareto|Pareto]] |
| How long does the product last? | [[weibullan|Weibull]] |
| How many samples to accept a lot? | [[aql|AQL]] |
More guidance: {{tasks|Choose by task}} · {{profile|Suggestions from a CV}} · {{examples|Examples by process}}`,
    ],
    [
      "result",
      ["Chỉ số và mức tham khảo", "Indices and common levels"],
      `| Chỉ số | Ý nghĩa | Mức thường gặp |
| Cp, Cpk | Năng lực ngắn hạn, theo độ phân tán trong nhóm | ≥ 1.33 |
| Pp, Ppk | Hiệu năng dài hạn, theo toàn bộ dữ liệu | Theo khách hàng |
| Cm, Cmk | Năng lực máy, khoảng 50 chi tiết liên tiếp | ≥ 1.67 |
| Cg, Cgk | Năng lực thiết bị đo trên mẫu chuẩn | ≥ 1.33 |
| %GRR | Phần biến động do hệ thống đo | ≤ 10%: tốt; 10–30%: có điều kiện |
| ndc | Số nhóm mà hệ thống đo phân biệt được | ≥ 5 |
| Kappa | Mức đồng thuận của người kiểm, đã trừ phần ngẫu nhiên | > 0.9: tốt; < 0.7: chưa đạt |
| p | Xác suất gặp kết quả như vậy (hoặc lệch hơn) khi thực tế không có khác biệt | < 0.05: có ý nghĩa thống kê |
Đây là thông lệ. Yêu cầu của khách hàng hoặc công ty luôn được ưu tiên.
! Với quyết định chất lượng quan trọng, hãy đối chiếu bằng phần mềm đã được thẩm định.`,
      `| Index | Meaning | Common level |
| Cp, Cpk | Short-term capability from the within-subgroup spread | ≥ 1.33 |
| Pp, Ppk | Long-term performance from all data | Set by the customer |
| Cm, Cmk | Machine capability, about 50 consecutive parts | ≥ 1.67 |
| Cg, Cgk | Gauge capability on a reference part | ≥ 1.33 |
| %GRR | Share of variation caused by the measurement system | ≤ 10%: good; 10–30%: conditional |
| ndc | Number of groups the measurement system can tell apart | ≥ 5 |
| Kappa | Agreement of inspectors beyond chance | > 0.9: good; < 0.7: not acceptable |
| p | Probability of a result at least this extreme when there is no real difference | < 0.05: statistically significant |
These are common practice. Customer or company requirements always take priority.
! For important quality decisions, confirm with validated software.`,
    ],
    [
      "terms",
      ["Thuật ngữ", "Terms"],
      `| Ký hiệu | Nghĩa |
| x̄, x̿ | Trung bình của mẫu; trung bình của các trung bình nhóm |
| σ, s | Độ lệch chuẩn của quá trình; ước lượng từ mẫu |
| R, MR | Khoảng biến thiên trong nhóm; chênh lệch giữa hai giá trị liền nhau |
| UCL, LCL, CL | Giới hạn kiểm soát trên, dưới; đường giữa |
| USL, LSL | Giới hạn kỹ thuật trên, dưới |
| ppm | Số phần trên một triệu |
| α, β | Rủi ro kết luận có khác biệt khi không có; rủi ro bỏ sót khác biệt có thật |
| Công suất | Xác suất phát hiện được khác biệt có thật, bằng 1 − β |
| Bậc tự do | Số thông tin độc lập dùng để ước lượng σ |
| B10 | Thời điểm 10% sản phẩm đã hỏng |
| FAT, SAT, SOP | Nghiệm thu tại hãng; nghiệm thu tại nhà máy; bắt đầu sản xuất hàng loạt |
| FPC, PCB | Mạch in mềm; mạch in |
| AOI | Kiểm tra quang học tự động |
| ENIG | Mạ nickel hoá học, phủ vàng nhúng |
| MD, TD | Hướng dọc cuộn; hướng ngang cuộn |`,
      `| Symbol | Meaning |
| x̄, x̿ | Mean of a sample; mean of the subgroup means |
| σ, s | Standard deviation of the process; estimate from a sample |
| R, MR | Range within a subgroup; difference between neighbouring values |
| UCL, LCL, CL | Upper and lower control limits; centre line |
| USL, LSL | Upper and lower specification limits |
| ppm | Parts per million |
| α, β | Risk of finding a difference that is not there; risk of missing a real one |
| Power | Probability of detecting a real difference, 1 − β |
| Degrees of freedom | Independent pieces of information behind an estimate of σ |
| B10 | Time at which 10% of the products have failed |
| FAT, SAT, SOP | Acceptance at the maker; acceptance at the plant; start of production |
| FPC, PCB | Flexible printed circuit; printed circuit board |
| AOI | Automated optical inspection |
| ENIG | Electroless nickel, immersion gold |
| MD, TD | Machine direction of the roll; transverse direction |`,
    ],
    [
      "moved",
      ["Vị trí mới của các lệnh", "New places of the commands"],
      `**Thay đổi ở bản 0.4.0**
| Trước | Bây giờ |
| Kết quả tìm kiếm chỉ mở đồ thị hoặc trang Trợ giúp | Tới đúng nút, ô nhập hoặc mục hướng dẫn và đánh dấu nơi đó |
| Gõ đường tham chiếu, ghi chú thành chữ | Danh sách ở tab ‹Định dạng›; cách gõ cũ nằm trong ‹Nhập dạng văn bản› |
**Thay đổi ở bản 0.3.0**
| Trước | Bây giờ |
| Kéo chuột là phóng to ngay | Bấm ‹Phóng vùng› rồi mới kéo |
| ‹Xem toàn bộ› ở tab Đồ thị | Hàng nút phía trên đồ thị |
| Tên tab và đồ thị có dấu phẩy, ngoặc dài | Tên ngắn. Gõ tên cũ vào ô tìm kiếm vẫn ra |
**Thay đổi ở bản 0.2.0**
| Trước | Bây giờ |
| Ô Tìm đồ thị luôn hiện | Kính lúp trên hàng tab, hoặc Ctrl + K |
| Tab Trình bày | Tab ‹Định dạng›, chọn từng phần |
| Thanh công cụ nổi trên đồ thị | Hàng nút phía trên đồ thị |
| LSL, USL, quy tắc ở tab Đồ thị | Chỉ còn ở tab ‹Thiết lập› |
| Đặt min, max ở menu chuột phải | Tab ‹Định dạng› → ‹Trục X›, ‹Trục Y› |
| Kích thước ảnh ở tab Trình bày | ‹Xuất› → ‹Ảnh khác, kích thước› |
| Nút ? ở khung bên trái | Phím F1 khi đang ở khung đó |
| Thay đổi tự mất khi đổi đồ thị | Nút ‹Lưu›, có hỏi khi quên |
**Thay đổi ở bản 0.1.0**
10 tab phân tích gộp còn 7. Tên đồ thị không đổi.
| Trước | Bây giờ |
| Kiểm định, hồi quy | Kiểm định & DOE |
| DOE | Kiểm định & DOE: các nhóm có chữ DOE |
| Độ tin cậy | Tuổi thọ & phân bố |
| Phân bố | Tuổi thọ & phân bố |
| Đồ thị 2D | Đồ thị 2D & 3D |
| Đồ thị 3D | Đồ thị 2D & 3D: các nhóm có chữ 3D |
Đồ thị ít dùng nằm trong mũi tên ở góc nhóm.`,
      `**Changed in 0.4.0**
| Before | Now |
| A search result only opened a chart or a Help page | Goes to the button, input or section of Help and marks it |
| Reference lines and notes typed as text | Lists on the ‹Format› tab; the old way is under ‹Type as text› |
**Changed in 0.3.0**
| Before | Now |
| Dragging zoomed at once | Press ‹Zoom to a region› first, then drag |
| ‹Full view› on the Chart tab | Row of buttons above the chart |
| Long names with commas and brackets | Short names. The old words still work in the search |
**Changed in 0.2.0**
| Before | Now |
| Search box always shown | Magnifier in the tab row, or Ctrl + K |
| Appearance tab | ‹Format› tab, one part at a time |
| Floating toolbar on the chart | Row of buttons above the chart |
| LSL, USL, rules on the Chart tab | Only on the ‹Setup› tab |
| Min, max in the right-click menu | ‹Format› tab → ‹X axis›, ‹Y axis› |
| Image size on the Appearance tab | ‹Export› → ‹Other images, size› |
| ? button in the left panel | F1 while you are in that panel |
| Changes lost when the chart changes | ‹Save› button, asks when you forget |
**Changed in 0.1.0**
The 10 analysis tabs are now 7. Chart names are unchanged.
| Before | Now |
| Tests, regression | Tests & DOE |
| DOE | Tests & DOE: groups with DOE in the name |
| Reliability | Life & distributions |
| Distributions | Life & distributions |
| 2D charts | 2D & 3D charts |
| 3D charts | 2D & 3D charts: groups with 3D in the name |
Less used charts are behind the arrow in the corner of a group.`,
    ],
    [
      "keys",
      ["Phím tắt", "Keyboard"],
      `| Phím | Tác dụng |
| Ctrl + S | Lưu thay đổi của đồ thị |
| Ctrl + Z, Ctrl + Y | Hoàn tác, làm lại |
| Delete | Ẩn hoặc xoá phần đang chọn trên đồ thị |
| Ctrl + K | Tìm đồ thị, lệnh, bài trợ giúp |
| Ctrl + F1 | Thu gọn, mở dải lệnh |
| F1 | Trợ giúp cho khung hoặc đồ thị đang dùng |
| Shift + F10 | Mở lệnh của đồ thị |
| ← → | Chuyển tab; chuyển điểm khi đang ở đồ thị |
| ↑ ↓ | Di chuyển trong menu |
| → ← | Mở, đóng menu con |
| Home, End | Lệnh đầu, lệnh cuối trong menu |
| Enter | Chọn |
| Esc | Đóng menu, cửa sổ, chế độ trình chiếu; thoát phóng vùng; về khung nhìn trước |
| Ctrl và + hoặc − | Phóng to, thu nhỏ toàn bộ màn hình |`,
      `| Key | Action |
| Ctrl + S | Save the changes of the chart |
| Ctrl + Z, Ctrl + Y | Undo, redo |
| Delete | Hide or remove the element chosen on the chart |
| Ctrl + K | Find a chart, a command or a help article |
| Ctrl + F1 | Fold or open the ribbon |
| F1 | Help for the panel or chart in use |
| Shift + F10 | Open the chart commands |
| ← → | Change tab; move between points when on the chart |
| ↑ ↓ | Move in a menu |
| → ← | Open or close a submenu |
| Home, End | First or last command in a menu |
| Enter | Choose |
| Esc | Close a menu, a window or the presentation; leave the zoom tool; previous view |
| Ctrl and + or − | Zoom the whole screen |`,
    ],
    [
      "faq",
      ["Câu hỏi thường gặp", "Questions"],
      `**Quá trình chưa ổn định thì có tính Cpk không?**
Tính được, nhưng không dùng để dự đoán. Tìm nguyên nhân của các tín hiệu trước.
**Kết quả tính đã được kiểm chứng thế nào?**
Các hàm phân bố được so với SciPy ở 552 giá trị, trùng 10 chữ số. Kết quả trên màn hình của biểu đồ kiểm soát, năng lực quá trình, MSA, lấy mẫu, hồi quy, ANOVA và các kiểm định được so với kết quả tính bằng SciPy, statsmodels và ví dụ in trong sổ tay AIAG MSA. Hồi quy, ANOVA, trung bình và độ lệch chuẩn được so thêm với 27 bộ dữ liệu chuẩn của NIST. Bạn chạy lại toàn bộ phần này ở mục **Kiểm tra độ chính xác** và tải được báo cáo. Đồ thị khác được so với công thức độc lập hoặc với kết quả của bản trước, chưa so với phần mềm khác. Trước khi dùng cho quyết định quan trọng, nên đối chiếu một bộ dữ liệu với phần mềm đang dùng ở nhà máy.
**Vì sao có nhiều giá trị Cpk?**
Độ phân tán ngắn hạn có nhiều cách ước lượng. Dùng cách khách hàng hoặc công ty quy định và ghi tên cách tính cạnh con số.
**Vì sao kết quả khác phần mềm khác?**
Thường do quy ước tứ phân vị, cách ước lượng σ hoặc quy tắc bỏ ô trống. So sánh theo mục Công thức và nguồn dưới đồ thị.
**p = 0.06 thì kết luận thế nào?**
Chưa đủ bằng chứng là có khác biệt, không phải chứng minh hai nhóm giống nhau. Xem khoảng tin cậy và cân nhắc lấy thêm mẫu.
**Mở lại file nhưng không thấy thiết lập đã lưu?**
Bản lưu đi theo đúng nội dung bảng. File đã thêm hoặc sửa dòng được xem là dữ liệu mới. Dùng ‹Mẫu› để mang kiểu trình bày sang.
**Dùng khi không có mạng được không?**
Được, trừ Trợ lý AI và các liên kết tài liệu.`,
      `**Can Cpk be calculated for an unstable process?**
Yes, but it predicts nothing. Find the cause of the signals first.
**How were the results checked?**
The distribution functions were compared with SciPy at 552 values and agree to 10 digits. The results on the screen of control charts, process capability, MSA, sampling, regression, ANOVA and the tests were compared with values calculated with SciPy and statsmodels and with the example printed in the AIAG MSA manual. Regression, ANOVA, mean and standard deviation were also compared with 27 reference data sets of NIST. You can run all of this again under **Accuracy check** and download a report. Other charts were compared with independent formulas or with the previous version, not with other software. Before an important decision, compare one data set with the software your plant already uses.
**Why are there several Cpk values?**
Short-term spread can be estimated in several ways. Use the method your customer or company requires and name it next to the number.
**Why do results differ from other software?**
Usually because of quartile conventions, the estimate of σ or the handling of empty cells. Compare using Formula & sources below the chart.
**What does p = 0.06 mean?**
There is not enough evidence of a difference. It does not prove the groups are equal. Look at the confidence interval and consider more samples.
**The same file is open but the saved settings are missing?**
A save belongs to the exact content of the table. A file with added or changed rows counts as new data. Use ‹Style› to carry the look over.
**Does it work offline?**
Yes, except for the AI assistant and links to references.`,
    ],
    [
      "errors",
      ["Lỗi khi nạp dữ liệu", "Problems with data"],
      `| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
| Không thấy cột số trong danh sách | Ô số lẫn đơn vị hoặc ghi chú | Bỏ đơn vị, đưa vào tên cột |
| Số lớn gấp 1000 lần | Đọc sai dấu thập phân | Định dạng dữ liệu → chọn dấu chấm hoặc dấu phẩy |
| Tên cột hiện thành dữ liệu | Có dòng tiêu đề phía trên bảng | Định dạng dữ liệu → Dòng tên cột |
| Không có đồ thị | Chọn cột chữ, hoặc thiếu dữ liệu | Đọc thông báo ở vùng đồ thị, đổi cột |
| Quá nhiều điểm đỏ | Gộp nhiều máy; hoặc độ phân giải đo quá thô | Tách theo máy; kiểm tra thiết bị đo |
| Đồ thị 3D không hiện | Trình duyệt tắt WebGL | Bật tăng tốc đồ hoạ trong cài đặt trình duyệt |`,
      `| Symptom | Common cause | Fix |
| A numeric column is missing in the list | Units or remarks inside number cells | Remove them, put the unit in the name |
| Numbers are 1000 times too large | Wrong decimal separator | Data format → choose dot or comma |
| Column names appear as data | A title row above the table | Data format → Header row |
| No chart | A text column, or too little data | Read the message in the chart area, change the column |
| Too many red points | Several machines mixed; or a gauge too coarse | Split by machine; check the gauge |
| A 3D chart stays empty | WebGL is off in the browser | Turn on graphics acceleration in the browser settings |`,
    ],
  ];

  /* One entry per family of methods. Every field is [vi, en]; rows of the example are
     [vi, en, value, how]; "how" is the calculation and needs no translation unless it is a pair. */
  const METHODS = [
    {
      id: "imr",
      title: ["Biểu đồ I-MR", "I-MR chart"],
      example: "imr",
      types: "imr runchart shortrun",
      ask: [
        "Quá trình có ổn định không? Bất thường bắt đầu từ tấm nào?",
        "Is the process stable? At which panel does the change start?",
      ],
      use: [
        `- **Dùng** khi mỗi thời điểm chỉ có một giá trị: một tấm, một mẻ mạ, một lần thử phá huỷ.
- **Không dùng** khi có 2–10 mẫu cùng thời điểm: chọn [[xbar|Xbar-R]]. Dữ liệu đếm lỗi: chọn [[attr|p, np, c, u]].
- Nhiều mã hàng, mỗi mã ít mẫu: [[shortrun|Loạt ngắn]]. Chưa muốn giả định phân bố: [[runchart|Run chart]].`,
        `- **Use** when each moment gives one value: a panel, a plating batch, a destructive test.
- **Do not use** with 2–10 parts per sample: choose [[xbar|Xbar-R]]. For defect counts choose [[attr|p, np, c, u]].
- Many part numbers with few parts each: [[shortrun|Short run]]. No assumption about the distribution: [[runchart|Run chart]].`,
      ],
      theory: [
        `Hai giá trị liền nhau gần như cùng điều kiện, nên chênh lệch giữa chúng chỉ chứa dao động ngắn hạn. Nhờ đó σ ít bị ảnh hưởng bởi xu hướng dài hạn.
= MRᵢ = |xᵢ − xᵢ₋₁|
= σ = MR̄ / 1.128
= UCL, LCL = x̄ ± 3σ
= UCL của MR = 3.267 × MR̄
1.128 là hệ số d₂, 3.267 là hệ số D₄ cho nhóm hai giá trị.`,
        `Two neighbouring values come from nearly the same conditions, so their difference holds short-term variation only. This keeps σ almost free of long-term trends.
= MRᵢ = |xᵢ − xᵢ₋₁|
= σ = MR̄ / 1.128
= UCL, LCL = x̄ ± 3σ
= UCL of MR = 3.267 × MR̄
1.128 is the factor d₂ and 3.267 the factor D₄ for groups of two.`,
      ],
      needs: [
        `- Dữ liệu đúng thứ tự thời gian.
- Nên có từ 20–25 giá trị.
- Phân bố lệch mạnh làm tăng báo động giả. Kiểm tra bằng [[qq|đồ thị Q-Q]].
- Thiết bị đo đã đạt Gage R&R.`,
        `- Data in time order.
- Preferably 20–25 values or more.
- Strong skew causes false alarms. Check with a [[qq|Q-Q plot]].
- The gauge has passed Gage R&R.`,
      ],
      story: [
        "Bề rộng mạch của 25 tấm sau ăn mòn, mỗi tấm một giá trị trung bình.",
        "Line width of 25 panels after etching, one mean value per panel.",
      ],
      rows: [
        ["Trung bình", "Mean", "50.748 µm", "Σx / 25"],
        ["MR̄", "MR̄", "1.15 µm", ["trung bình 24 chênh lệch", "mean of 24 differences"]],
        ["UCL", "UCL", "53.807 µm", "50.748 + 3 × 1.15 / 1.128"],
        ["LCL", "LCL", "47.689 µm", "50.748 − 3 × 1.15 / 1.128"],
        ["UCL của MR", "UCL of MR", "3.757 µm", "3.267 × 1.15"],
      ],
      lesson: [
        "Tấm 14 vượt UCL: sự cố riêng lẻ, nhiệt độ dung dịch thấp bất thường. Tấm 24, 25 báo chuỗi 8 điểm cùng phía: bề rộng đã tăng dần từ khoảng tấm 17.",
        "Panel 14 is above UCL: a single event with an unusually cold etchant. Panels 24 and 25 signal a run of 8 on one side: the width has been rising since about panel 17.",
      ],
      steps: [
        `1. Tab Kiểm soát → I-MR.
2. Mở file, chọn cột số đo.
3. Tab Đồ thị: chọn bộ quy tắc. Nhập LSL, USL nếu cần.
4. Đọc đồ thị MR trước, đồ thị I sau. MR mất ổn định thì giới hạn của I chưa tin được.`,
        `1. Control tab → I-MR.
2. Open a file and choose the measurement column.
3. Chart tab: choose the rules. Enter LSL and USL if needed.
4. Read the MR chart first, then the I chart. If MR is unstable, the limits of I cannot be trusted.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| 1 điểm ngoài 3σ | Sự kiện riêng lẻ | Đo lại tấm đó, xem nhật ký máy |
| 8 điểm cùng phía | Trung bình đã dịch | Tìm thay đổi về vật liệu, dung dịch, thiết lập |
| 6–7 điểm tăng hoặc giảm | Quá trình trôi dần | Kiểm tra nồng độ, mòn, nhiệt độ |
| Không có tín hiệu | Ổn định | Xem tiếp Cpk |`,
        `| You see | Meaning | Action |
| 1 point outside 3σ | A single event | Measure that panel again, read the machine log |
| 8 points on one side | The mean has moved | Look for changes of material, chemistry, settings |
| 6–7 points rising or falling | The process drifts | Check concentration, wear, temperature |
| No signal | Stable | Go on to Cpk |`,
      ],
      traps: [
        `- Lấy LSL, USL làm giới hạn kiểm soát.
- Loại điểm xấu để đường đẹp hơn mà không ghi nguyên nhân.
- Sắp xếp dữ liệu theo giá trị trước khi vẽ.
- Tính lại giới hạn mỗi ngày: giới hạn chạy theo sự trôi và không báo nữa.`,
        `- Using LSL and USL as control limits.
- Removing bad points without recording a cause.
- Sorting the data by value before plotting.
- Recalculating the limits every day: they follow the drift and stop signalling.`,
      ],
    },
    {
      id: "xbar",
      title: ["Biểu đồ Xbar-R, Xbar-S", "Xbar-R and Xbar-S charts"],
      example: "xbar",
      types: "xbar threeway acceptchart",
      ask: [
        "Trung bình và độ phân tán của quá trình có ổn định theo thời gian không?",
        "Do the mean and the spread of the process stay stable over time?",
      ],
      use: [
        `- **Dùng** khi mỗi lần lấy 2–10 mẫu liên tiếp. Từ 9 mẫu trở lên nên chọn S thay cho R.
- **Không dùng** khi các mẫu trong nhóm đến từ nhiều máy hoặc nhiều vị trí khác nhau: chọn [[threeway|Three-way]].
- Quá trình rất tốt, chỉ cần báo khi sắp ra hàng lỗi: [[acceptchart|Chấp nhận]].`,
        `- **Use** when 2–10 parts in a row are taken each time. From 9 parts up prefer S to R.
- **Do not use** when parts in a subgroup come from different machines or positions: choose [[threeway|Three-way]].
- Very capable process, alarm only when defects are near: [[acceptchart|Acceptance]].`,
      ],
      theory: [
        `Trung bình của n mẫu dao động ít hơn từng mẫu √n lần, nên đồ thị Xbar nhạy hơn I-MR. Đồ thị R theo dõi độ phân tán trong nhóm.
= UCL, LCL = x̿ ± A₂ × R̄
= UCL của R = D₄ × R̄
= σ trong nhóm = R̄ / d₂
Với n = 5: A₂ = 0.577, D₄ = 2.114, d₂ = 2.326.`,
        `The mean of n parts varies √n times less than single parts, so Xbar is more sensitive than I-MR. The R chart follows the spread within subgroups.
= UCL, LCL = x̿ ± A₂ × R̄
= UCL of R = D₄ × R̄
= σ within = R̄ / d₂
For n = 5: A₂ = 0.577, D₄ = 2.114, d₂ = 2.326.`,
      ],
      needs: [
        `- Mẫu trong nhóm lấy liền nhau, cùng máy, cùng cuộn.
- Khoảng cách giữa các nhóm đều và đủ dài để thấy thay đổi.
- 20–25 nhóm để lập giới hạn.`,
        `- Parts of a subgroup come one after another from the same machine and roll.
- Subgroups are evenly spaced, far enough apart to show changes.
- 20–25 subgroups to set the limits.`,
      ],
      story: [
        "Bề rộng mạch sau ăn mòn: 25 nhóm, mỗi nhóm 5 số đo.",
        "Line width after etching: 25 subgroups of 5 values.",
      ],
      rows: [
        ["Trung bình x̿", "Mean x̿", "50.517 µm", "Σx̄ / 25"],
        ["R̄", "R̄", "3.9208 µm", "ΣR / 25"],
        ["UCL của Xbar", "UCL of Xbar", "52.779 µm", "50.517 + 0.577 × 3.9208"],
        ["LCL của Xbar", "LCL of Xbar", "48.256 µm", "50.517 − 0.577 × 3.9208"],
        ["UCL của R", "UCL of R", "8.29 µm", "2.114 × 3.9208"],
        ["σ trong nhóm", "σ within", "1.6856 µm", "3.9208 / 2.326"],
      ],
      lesson: [
        "Không có tín hiệu ở cả hai đồ thị: quá trình ổn định, có thể tính Cpk từ σ trong nhóm.",
        "Neither chart signals: the process is stable and Cpk can be calculated from σ within.",
      ],
      steps: [
        `1. Tab Kiểm soát → Xbar-R.
2. Chọn cột số đo. Dữ liệu xếp liên tiếp theo nhóm trong một cột.
3. Nhập cỡ nhóm, ví dụ 5. Chọn R hoặc S.
4. Đọc đồ thị R trước, Xbar sau.`,
        `1. Control tab → Xbar-R.
2. Choose the measurement column. Values follow each other subgroup by subgroup.
3. Enter the subgroup size, for example 5. Choose R or S.
4. Read the R chart first, then Xbar.`,
      ],
      read: [
        `| Xbar | R | Ý nghĩa |
| Ổn định | Ổn định | Xem tiếp Cpk |
| Có tín hiệu | Ổn định | Trung bình dịch: thiết lập, vật liệu, nhiệt độ |
| Ổn định | Có tín hiệu | Độ phân tán đổi: đồ gá lỏng, vòi phun tắc, người đo |
| Gần như phẳng giữa hai giới hạn | Lớn | Nhóm đang gộp nhiều nguồn khác nhau: chia lại nhóm |`,
        `| Xbar | R | Meaning |
| Stable | Stable | Go on to Cpk |
| Signals | Stable | The mean moved: settings, material, temperature |
| Stable | Signals | The spread changed: loose fixture, blocked nozzle, operator |
| Almost flat between the limits | Large | Subgroups mix different sources: regroup |`,
      ],
      traps: [
        `- Lấy 5 vị trí trên một tấm làm một nhóm. Chênh lệch giữa các vị trí là cố định, không phải dao động ngắn hạn.
- So trung bình nhóm với LSL, USL.
- Nhập sai cỡ nhóm khi có nhóm thiếu mẫu.`,
        `- Using 5 positions on one panel as a subgroup. Differences between positions are fixed, not short-term variation.
- Comparing subgroup means with LSL and USL.
- Keeping the subgroup size when some subgroups miss a value.`,
      ],
    },
    {
      id: "small",
      title: ["EWMA, CUSUM: phát hiện trôi nhỏ", "EWMA and CUSUM: small shifts"],
      example: "ewma",
      types: "ewma cusum ma",
      ask: [
        "Quá trình có đang trôi chậm mà I-MR hoặc Xbar chưa báo không?",
        "Is the process drifting slowly while I-MR or Xbar stays silent?",
      ],
      use: [
        `- **Dùng** khi cần phát hiện dịch chuyển 0.5–2σ: nồng độ giảm dần, khuôn mòn, mũi khoan mòn.
- **Không dùng** để tìm sự cố đơn lẻ: I-MR nhanh hơn với dịch chuyển lớn.
- [[cusum|CUSUM]] cho thời điểm bắt đầu dịch rõ hơn; [[ewma|EWMA]] dễ giải thích hơn.`,
        `- **Use** to detect shifts of 0.5–2σ: falling concentration, punch wear, drill wear.
- **Do not use** to find single events: I-MR is faster for large shifts.
- [[cusum|CUSUM]] shows more clearly when a shift began; [[ewma|EWMA]] is easier to explain.`,
      ],
      theory: [
        `EWMA cộng dồn các giá trị trước với trọng số giảm dần, nên nhiều lệch nhỏ cùng phía sẽ tích lại thành tín hiệu.
= zᵢ = λxᵢ + (1 − λ)zᵢ₋₁
= UCL, LCL = T ± Lσ √[λ/(2 − λ) × (1 − (1 − λ)²ⁱ)]
λ nhỏ nhớ lâu hơn, bắt được trôi nhỏ hơn. Thường dùng λ = 0.2, L = 3.
Với dịch chuyển 1σ, biểu đồ giá trị đơn cần trung bình khoảng 44 điểm mới báo; EWMA cần khoảng 10 điểm.`,
        `EWMA adds up earlier values with falling weights, so many small deviations on one side build up to a signal.
= zᵢ = λxᵢ + (1 − λ)zᵢ₋₁
= UCL, LCL = T ± Lσ √[λ/(2 − λ) × (1 − (1 − λ)²ⁱ)]
A small λ remembers longer and detects smaller drifts. λ = 0.2 and L = 3 are common.
For a shift of 1σ a chart of single values needs about 44 points on average to signal; EWMA needs about 10.`,
      ],
      needs: [
        `- Dữ liệu đúng thứ tự thời gian.
- Có giá trị đích, hoặc một đoạn đầu ổn định để ước lượng tâm và σ.
- σ lấy từ giai đoạn ổn định, không lấy từ đoạn đang trôi.`,
        `- Data in time order.
- A target, or a stable first section to estimate the centre and σ.
- σ comes from the stable section, not from the drifting one.`,
      ],
      story: [
        "Bề rộng mạch trung bình của 60 tấm, đích 50 µm, σ ước lượng từ 30 tấm đầu. Quá trình bắt đầu trôi sau tấm 32.",
        "Mean line width of 60 panels, target 50 µm, σ estimated from the first 30 panels. The process starts to drift after panel 32.",
      ],
      rows: [
        ["Tâm", "Centre", "50 µm", ["giá trị đích", "target"]],
        ["σ", "σ", "1.1066 µm", "MR̄ / 1.128"],
        ["Tín hiệu đầu tiên", "First signal", "48", ["thứ tự tấm", "panel number"]],
      ],
      lesson: [
        "Từ tấm 48 mọi điểm đều vượt giới hạn: đây là trôi thật, không phải một tấm lạ. Kiểm tra dung dịch ăn mòn từ khoảng tấm 32.",
        "Every point from panel 48 on is outside: a real drift, not one odd panel. Check the etchant from about panel 32.",
      ],
      steps: [
        `1. Tab Kiểm soát → Độ lệch nhỏ → EWMA.
2. Chọn cột số đo, nhập giá trị đích.
3. Nhập số điểm đầu đã biết là ổn định, ví dụ 30.
4. Giữ λ = 0.2, L = 3 nếu chưa có yêu cầu riêng.`,
        `1. Control tab → Small shifts → EWMA.
2. Choose the measurement column and enter the target.
3. Enter the number of first points known to be stable, for example 30.
4. Keep λ = 0.2 and L = 3 unless told otherwise.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| Đường EWMA vượt giới hạn | Trung bình đã dịch | Tìm điểm đường bắt đầu rời tâm |
| Đường đi về một phía nhưng chưa vượt | Có thể đang trôi | Lấy mẫu dày hơn |
| Đường quanh tâm | Ổn định | Tiếp tục theo dõi |`,
        `| You see | Meaning | Action |
| EWMA crosses a limit | The mean has moved | Find where the line left the centre |
| The line moves to one side without crossing | Possible drift | Sample more often |
| The line stays around the centre | Stable | Keep monitoring |`,
      ],
      traps: [
        `- Áp dụng luật 8 điểm cùng phía cho EWMA. Các điểm liền nhau phụ thuộc nhau nên luật này không đúng.
- Coi điểm vượt giới hạn đầu tiên là lúc bắt đầu trôi. Trôi bắt đầu sớm hơn.
- Chỉnh máy theo từng điểm: làm tăng dao động.`,
        `- Applying the rule of 8 on one side to EWMA. Neighbouring points depend on each other, so the rule does not hold.
- Taking the first point outside as the start of the drift. It started earlier.
- Adjusting the machine after every point: this adds variation.`,
      ],
    },
    {
      id: "attr",
      title: ["Biểu đồ p, np, c, u", "p, np, c and u charts"],
      example: "attr",
      types: "attr",
      ask: [
        "Tỉ lệ lỗi hoặc số lỗi có ổn định giữa các lô không?",
        "Is the share of defectives or the number of defects stable between lots?",
      ],
      use: [
        `| Đếm gì | Cỡ mẫu không đổi | Cỡ mẫu thay đổi |
| Số pcs lỗi (đạt hoặc không đạt) | np | p |
| Số lỗi trên sản phẩm | c | u |
Có thể đo được bằng số thì nên đo: I-MR, Xbar phát hiện sớm hơn với ít mẫu hơn.`,
        `| What is counted | Constant sample size | Changing sample size |
| Defective pieces (pass or fail) | np | p |
| Defects on the product | c | u |
If a measurement is possible, measure: I-MR and Xbar signal earlier with fewer parts.`,
      ],
      theory: [
        `Số pcs lỗi theo phân bố nhị thức, số lỗi theo phân bố Poisson. Độ lệch chuẩn tính được từ chính tỉ lệ trung bình.
= p: p̄ ± 3 √[p̄(1 − p̄)/nᵢ]
= u: ū ± 3 √(ū/nᵢ)
= σZ: độ phân tán thực tế / độ phân tán do lấy mẫu
Cỡ mẫu mỗi lô khác nhau thì giới hạn cũng khác nhau, nên đường giới hạn có bậc.`,
        `Defective pieces follow the binomial distribution, defects the Poisson distribution. The standard deviation follows from the mean share itself.
= p: p̄ ± 3 √[p̄(1 − p̄)/nᵢ]
= u: ū ± 3 √(ū/nᵢ)
= σZ: actual spread / spread caused by sampling
Each lot size gives its own limits, so the limit lines have steps.`,
      ],
      needs: [
        `- Mỗi lô kiểm đủ lớn để thường có lỗi: n × p̄ từ 5 trở lên.
- Tiêu chuẩn đạt, không đạt không đổi giữa các ca.
- Các pcs độc lập với nhau. Lỗi dồn theo cụm làm σZ lớn hơn 1.`,
        `- Lots large enough to hold some defectives: n × p̄ of 5 or more.
- The same pass or fail criteria on every shift.
- Pieces are independent. Clustered defects push σZ above 1.`,
      ],
      story: [
        "Số pcs lỗi của 30 lô FPC, mỗi lô kiểm 900–1381 pcs.",
        "Defective pieces in 30 FPC lots of 900–1381 pieces.",
      ],
      rows: [
        ["Tỉ lệ trung bình p̄", "Mean share p̄", "0.01485", "Σd / Σn"],
        ["Lô vượt giới hạn", "Lots outside", "26, 28, 30", ["3 lô", "3 lots"]],
        ["σZ", "σZ", "1.9296", ["thực tế / lấy mẫu", "actual / sampling"]],
      ],
      lesson: [
        "Ba lô ở giai đoạn cuối vượt giới hạn trên: có thay đổi thật ở giai đoạn cuối. σZ gần 2 cho thấy các lô khác nhau nhiều hơn mức do lấy mẫu.",
        "Three late lots are above the limit: something really changed at the end. σZ near 2 shows that lots differ more than sampling explains.",
      ],
      steps: [
        `1. Tab Kiểm soát → p / np / c / u.
2. Chọn loại biểu đồ theo bảng ở trên.
3. Chọn cột số lỗi và cột cỡ mẫu.
4. Lô rất lớn (hàng chục nghìn pcs) và σZ cao: thử giới hạn Laney.`,
        `1. Control tab → p / np / c / u.
2. Choose the chart from the table above.
3. Choose the defect column and the sample size column.
4. Very large lots (tens of thousands) with a high σZ: try Laney limits.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| Lô vượt UCL | Tỉ lệ lỗi tăng | Dùng [[pareto|Pareto]] tách loại lỗi của lô đó |
| Lô dưới LCL | Tốt hơn, hoặc bỏ sót lỗi | Kiểm tra lại cách kiểm, rồi giữ điều kiện tốt |
| Rất nhiều lô vượt, σZ > 1 | Giới hạn quá hẹp so với dao động giữa các lô | Tìm nguyên nhân giữa các lô; thử Laney |`,
        `| You see | Meaning | Action |
| A lot above UCL | More defectives | Use [[pareto|Pareto]] to split that lot by defect |
| A lot below LCL | Better, or defects missed | Check the inspection, then keep the good conditions |
| Many lots outside, σZ > 1 | Limits too narrow for lot-to-lot variation | Look for causes between lots; try Laney |`,
      ],
      traps: [
        `- Dùng np khi cỡ mẫu thay đổi.
- Gộp nhiều loại lỗi rồi không tách lại khi có tín hiệu.
- Lấy mục tiêu tỉ lệ lỗi làm giới hạn kiểm soát.`,
        `- Using np when the sample size changes.
- Adding up all defect types and not splitting them after a signal.
- Using the target share as a control limit.`,
      ],
    },
    {
      id: "cpk",
      title: ["Cp, Cpk, Pp, Ppk", "Cp, Cpk, Pp and Ppk"],
      example: "capreport",
      types: "capreport capsummary procreport charreport cpkmonth capsigma capbatch",
      ask: [
        "Quá trình ổn định này có đáp ứng LSL, USL không? Dự kiến bao nhiêu hàng lỗi?",
        "Does this stable process meet LSL and USL? How many defects are expected?",
      ],
      use: [
        `- **Dùng** khi biểu đồ kiểm soát không còn tín hiệu và có giới hạn kỹ thuật.
- **Không dùng** khi quá trình chưa ổn định, hoặc dữ liệu lệch mạnh: xem bài Dữ liệu không chuẩn.
- Nhiều đặc tính: [[charreport|Nhiều đặc tính]]. Theo tháng: [[cpkmonth|Theo kỳ]]. Theo lô: [[capbatch|Nhiều lô]].`,
        `- **Use** when the control chart has no signals left and there are specification limits.
- **Do not use** for an unstable process or strongly skewed data: see Data that is not normal.
- Several characteristics: [[charreport|Multi-feature]]. By month: [[cpkmonth|By period]]. By lot: [[capbatch|Batches]].`,
      ],
      theory: [
        `Cp so khoảng dung sai với độ rộng 6σ. Cpk xét thêm vị trí trung bình, lấy phía gần giới hạn hơn.
= Cp = (USL − LSL) / 6σ
= Cpk = min[(USL − x̄)/3σ ; (x̄ − LSL)/3σ]
Cp, Cpk dùng σ trong nhóm: quá trình có thể đạt tới đâu. Pp, Ppk dùng σ toàn bộ: khách hàng thực sự nhận được gì.`,
        `Cp compares the tolerance with the width 6σ. Cpk also looks at the mean and takes the side nearer to a limit.
= Cp = (USL − LSL) / 6σ
= Cpk = min[(USL − x̄)/3σ ; (x̄ − LSL)/3σ]
Cp and Cpk use σ within: what the process can reach. Pp and Ppk use σ overall: what the customer really receives.`,
      ],
      needs: [
        `- Quá trình ổn định trên I-MR hoặc Xbar.
- Phân bố gần chuẩn.
- Từ 100 giá trị. Ít hơn thì khoảng tin cậy rất rộng.
- Thiết bị đo đạt Gage R&R.`,
        `- Stable on an I-MR or Xbar chart.
- Roughly normal data.
- 100 values or more. With fewer the confidence interval is very wide.
- The gauge has passed Gage R&R.`,
      ],
      story: [
        "Bề rộng mạch, LSL 40 µm, USL 60 µm, 125 giá trị chia 25 nhóm.",
        "Line width, LSL 40 µm, USL 60 µm, 125 values in 25 subgroups.",
      ],
      rows: [
        ["Trung bình", "Mean", "50.517 µm", "Σx / 125"],
        ["σ trong nhóm", "σ within", "1.7014 µm", ["gộp 25 nhóm", "pooled over 25 subgroups"]],
        ["σ toàn bộ", "σ overall", "1.9174 µm", ["125 giá trị", "125 values"]],
        ["Cp", "Cp", "1.96", "20 / (6 × 1.7014)"],
        ["Cpk", "Cpk", "1.86", "(60 − 50.517) / (3 × 1.7014)"],
        ["Ppk", "Ppk", "1.65", "(60 − 50.517) / (3 × 1.9174)"],
      ],
      lesson: [
        "Cpk 1.86 đạt mức 1.33. Khoảng tin cậy 95% là 1.59 … 2.12, cận dưới vẫn trên 1.33 nên kết luận chắc chắn. Ppk thấp hơn Cpk vì có dao động giữa các nhóm.",
        "Cpk 1.86 passes 1.33. The 95% confidence interval is 1.59 … 2.12; its lower end is still above 1.33, so the conclusion is firm. Ppk is lower than Cpk because subgroups differ from each other.",
      ],
      steps: [
        `1. Kiểm tra độ ổn định bằng I-MR hoặc Xbar trước.
2. Tab Năng lực → Báo cáo Cpk.
3. Chọn cột số đo; nhập LSL, USL, cỡ nhóm và mức yêu cầu.
4. Đọc kết luận, khoảng tin cậy và giá trị p Anderson-Darling.`,
        `1. Check stability with I-MR or Xbar first.
2. Capability tab → Cpk report.
3. Choose the measurement column; enter LSL, USL, subgroup size and the required level.
4. Read the conclusion, the confidence interval and the Anderson-Darling p value.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| Cp cao, Cpk thấp | Lệch tâm | Chỉnh trung bình về giữa |
| Cp thấp | Phân tán quá rộng | Giảm dao động: DOE, bảo trì, vật liệu |
| Cpk cao, Ppk thấp | Thay đổi theo thời gian | Tìm khác biệt giữa ca, lô |
| Cận dưới của Cpk dưới mức yêu cầu | Chưa đủ chắc chắn | Lấy thêm mẫu |`,
        `| You see | Meaning | Action |
| High Cp, low Cpk | Off centre | Move the mean to the middle |
| Low Cp | Spread too wide | Reduce variation: DOE, maintenance, material |
| High Cpk, low Ppk | Changes over time | Look for differences between shifts and lots |
| Lower end of Cpk below the requirement | Not certain yet | Take more samples |`,
      ],
      traps: [
        `- Báo cáo Cpk mà không xem biểu đồ kiểm soát.
- So Cpk của hai nhà máy khi cách tính σ khác nhau.
- Kết luận từ 30 mẫu như thể con số là chính xác.
- Bỏ điểm xấu để Cpk đạt.`,
        `- Reporting Cpk without a control chart.
- Comparing Cpk of two plants that estimate σ differently.
- Treating a figure from 30 samples as exact.
- Removing bad points so that Cpk passes.`,
      ],
    },
    {
      id: "cmk",
      title: ["Cm, Cmk: năng lực máy", "Cm and Cmk: machine capability"],
      example: "cmk",
      types: "cmk relreport",
      ask: [
        "Riêng máy này, trong điều kiện tốt, có đủ chính xác để nhận không?",
        "Is this machine alone, under good conditions, accurate enough to accept?",
      ],
      use: [
        `- **Dùng** khi nghiệm thu máy mới, sau sửa lớn, sau khi chuyển máy.
- **Không dùng** để dự đoán chất lượng sản xuất hằng ngày: dùng Cpk.
- Cần báo cáo có chữ ký và các điều kiện kèm theo: [[relreport|Release máy]].`,
        `- **Use** to accept a new machine, after a major repair or a move.
- **Do not use** to predict daily production: use Cpk.
- For a signed report with all conditions: [[relreport|Release]].`,
      ],
      theory: [
        `Chạy 50 chi tiết liên tiếp, cùng vật liệu, cùng người, không chỉnh máy. Dao động còn lại là của riêng máy.
= Cm = (USL − LSL) / 6s
= Cmk = min[(USL − x̄)/3s ; (x̄ − LSL)/3s]
ISO 22514-3 gọi hai chỉ số này là Pm, Pmk. Mức yêu cầu thường cao hơn Cpk (1.67 so với 1.33), vì sản xuất thật còn thêm dao động của vật liệu, người, môi trường.`,
        `Run 50 parts in a row with the same material and operator, without adjusting. The remaining variation belongs to the machine.
= Cm = (USL − LSL) / 6s
= Cmk = min[(USL − x̄)/3s ; (x̄ − LSL)/3s]
ISO 22514-3 calls these indices Pm and Pmk. The required level is usually higher than for Cpk (1.67 against 1.33), because production adds variation of material, people and environment.`,
      ],
      needs: [
        `- Máy đã nóng ổn định, thông số cố định.
- 50 chi tiết liên tiếp, giữ đúng thứ tự.
- Cgk của thiết bị đo đạt từ 1.33.
- Không có xu hướng hay điểm lạ khi vẽ I-MR.`,
        `- The machine is warm and the settings are fixed.
- 50 parts in a row, in order.
- The gauge reaches Cgk 1.33 or more.
- No trend and no odd point on an I-MR chart.`,
      ],
      story: [
        "50 lỗ laser liên tiếp, đường kính 75 µm, giới hạn 68–82 µm.",
        "50 laser vias in a row, diameter 75 µm, limits 68–82 µm.",
      ],
      rows: [
        ["Trung bình", "Mean", "75.18 µm", "Σx / 50"],
        ["s", "s", "1.2129 µm", ["50 giá trị", "50 values"]],
        ["Cm", "Cm", "1.9237", "14 / (6 × 1.2129)"],
        ["Cmk", "Cmk", "1.8742", "(82 − 75.18) / (3 × 1.2129)"],
      ],
      lesson: [
        "Cmk 1.87 đạt mức 1.67. Nhưng khoảng tin cậy 95% bắt đầu từ 1.4918: 50 lỗ chưa đủ để chắc chắn máy luôn trên 1.67. Ghi điều này vào biên bản nghiệm thu.",
        "Cmk 1.87 passes 1.67. But the 95% confidence interval starts at 1.4918: 50 vias do not prove that the machine always stays above 1.67. State this in the acceptance record.",
      ],
      steps: [
        `1. Kiểm tra thiết bị đo bằng Cg, Cgk.
2. Chạy và đo 50 chi tiết liên tiếp.
3. Tab Năng lực → Cmk máy. Chọn cột, nhập LSL, USL, mức yêu cầu.
4. Mở Release máy để in báo cáo nghiệm thu.`,
        `1. Check the gauge with Cg and Cgk.
2. Run and measure 50 parts in a row.
3. Capability tab → Machine Cmk. Choose the column, enter LSL, USL and the requirement.
4. Open Release to print the acceptance report.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| Cmk đạt, không có tín hiệu | Nhận máy | Ghi thông số đã dùng |
| Cm đạt, Cmk không đạt | Lệch tâm | Chỉnh bù, chạy lại 50 chi tiết |
| Cm không đạt | Máy phân tán quá rộng | Trả về nhà cung cấp xử lý |
| Cmk đạt nhưng có điểm vượt I-MR | Chưa ổn định trong lúc chạy | Tìm nguyên nhân rồi chạy lại |`,
        `| You see | Meaning | Action |
| Cmk passes, no signals | Accept | Record the settings |
| Cm passes, Cmk fails | Off centre | Adjust and run 50 parts again |
| Cm fails | Spread too wide | Return to the supplier |
| Cmk passes but I-MR signals | Not stable during the run | Find the cause and run again |`,
      ],
      traps: [
        `- Chọn 50 chi tiết đẹp nhất trong nhiều lần chạy.
- Chỉnh máy giữa lúc chạy thử.
- Lấy Cmk thay cho Cpk khi báo cáo khách hàng.`,
        `- Picking the best 50 parts from several runs.
- Adjusting the machine during the run.
- Reporting Cmk to a customer in place of Cpk.`,
      ],
    },
    {
      id: "nonnormal",
      title: ["Dữ liệu không chuẩn và phân bố", "Data that is not normal"],
      example: "boxcox",
      types: "boxcox johnson distfit distrank qq paretotails kde ecdf gmm distplot probcalc bivar copula",
      ask: [
        "Dữ liệu có theo phân bố chuẩn không? Nếu không thì tính năng lực thế nào?",
        "Is the data normal? If not, how is capability calculated?",
      ],
      use: [
        `- **Dùng** khi giá trị p Anderson-Darling dưới 0.05 hoặc điểm trên [[qq|đồ thị Q-Q]] cong rõ.
- **Không dùng** để sửa dữ liệu có hai đỉnh hoặc điểm lạ: tách nguồn hoặc tìm nguyên nhân trước. Xem [[gmm|Hỗn hợp Gauss]].
- Tìm phân bố phù hợp nhất: [[distrank|Khớp nhất]]. Có giá trị âm: [[johnson|Johnson]].`,
        `- **Use** when the Anderson-Darling p value is below 0.05 or points on the [[qq|Q-Q plot]] clearly bend.
- **Do not use** to repair data with two peaks or odd points: split the sources or find the cause first. See [[gmm|Gaussian mix]].
- To find the best distribution: [[distrank|Best fit]]. With negative values: [[johnson|Johnson]].`,
      ],
      theory: [
        `Cpk đổi khoảng cách đến giới hạn thành tỉ lệ lỗi theo phân bố chuẩn. Dữ liệu lệch làm phép đổi này sai ở phần đuôi, đúng nơi có hàng lỗi.
= Box-Cox: y = xᵏ với k = λ; y = ln x khi λ = 0
Phép biến đổi áp dụng cho cả số đo và giới hạn, rồi tính Cpk trên thang mới.`,
        `Cpk turns the distance to a limit into a share of defects using the normal distribution. Skewed data makes this wrong in the tail, exactly where defects are.
= Box-Cox: y = xᵏ with k = λ; y = ln x when λ = 0
The transformation applies to the values and to the limits; Cpk is then calculated on the new scale.`,
      ],
      needs: [
        `- Quá trình ổn định.
- Box-Cox cần mọi giá trị lớn hơn 0.
- Từ 50 giá trị để nhận ra hình dạng phân bố.`,
        `- A stable process.
- Box-Cox needs all values above 0.
- 50 values or more to recognise the shape.`,
      ],
      story: [
        "Chiều dày vàng ENIG, 90 vị trí, giới hạn 0.03–0.15 µm. Phân bố lệch phải vì lớp mạ mỏng không thể âm.",
        "ENIG gold thickness, 90 positions, limits 0.03–0.15 µm. The distribution is skewed to the right because a thin layer cannot be negative.",
      ],
      rows: [
        ["p trước biến đổi", "p before", "0.016", "< 0.05"],
        ["λ", "λ", "-0.5", ["ước lượng −0.501", "estimate −0.501"]],
        ["p sau biến đổi", "p after", "0.197", "≥ 0.05"],
        ["Cpk sau biến đổi", "Cpk after", "1.196", "< 1.33"],
        ["ppm dự kiến", "Expected ppm", "134.88", ["cả hai phía", "both sides"]],
      ],
      lesson: [
        "Sau biến đổi dữ liệu gần chuẩn (p 0.197) nên Cpk 1.196 tin được, và chưa đạt 1.33.",
        "After the transformation the data is close to normal (p 0.197), so Cpk 1.196 can be trusted, and it does not reach 1.33.",
      ],
      steps: [
        `1. Tab Tuổi thọ & phân bố → Khớp phân bố → Q-Q để xem hình dạng.
2. Tab Năng lực → Dữ liệu đặc biệt → Box-Cox.
3. Chọn cột, nhập LSL, USL trên thang gốc. Phần mềm tự biến đổi giới hạn.
4. Kiểm tra p sau biến đổi. Vẫn dưới 0.05: thử Johnson hoặc Khớp nhất.`,
        `1. Life & distributions tab → Fit → Q-Q to see the shape.
2. Capability tab → Special data → Box-Cox.
3. Choose the column and enter LSL and USL on the original scale. The software transforms the limits.
4. Check p after the transformation. Still below 0.05: try Johnson or Best fit.`,
      ],
      read: [
        `| Hình dạng | Nguyên nhân thường gặp | Việc cần làm |
| Lệch phải | Chiều dày mỏng, độ nhám, thời gian | Box-Cox |
| Hai đỉnh | Trộn hai máy, hai lô | Tách nguồn |
| Cụt một bên | Hàng đã phân loại | Lấy dữ liệu trước khi phân loại |
| Bậc thang | Độ phân giải đo quá thô | Đổi thiết bị đo |`,
        `| Shape | Common cause | Action |
| Skewed to the right | Thin layers, roughness, times | Box-Cox |
| Two peaks | Two machines or lots mixed | Split the sources |
| Cut off on one side | Parts already sorted | Use data from before sorting |
| Steps | Gauge too coarse | Change the gauge |`,
      ],
      traps: [
        `- Biến đổi dữ liệu để che điểm bất thường.
- Coi p ≥ 0.05 là bằng chứng chắc chắn dữ liệu chuẩn. Ít mẫu thì p hầu như luôn lớn.
- Báo trung bình trên thang đã biến đổi mà không ghi rõ.`,
        `- Transforming the data to hide abnormal points.
- Taking p ≥ 0.05 as proof of normality. With few samples p is nearly always large.
- Reporting a mean on the transformed scale without saying so.`,
      ],
    },
    {
      id: "tolerance",
      title: ["Chuỗi dung sai, khoảng dung sai", "Tolerance stack and tolerance interval"],
      example: "tolstack",
      types: "tolstack tolint",
      ask: [
        "Nhiều sai lệch nhỏ cộng lại có làm cụm lắp vượt giới hạn không?",
        "Do many small deviations add up to an assembly outside its limits?",
      ],
      use: [
        `- **Dùng** [[tolstack|Chuỗi dung sai]] ở giai đoạn thiết kế: khe hở coverlay, lệch lớp, lắp khuôn.
- **Dùng** [[tolint|Khoảng dung sai]] khi cần khoảng chứa phần lớn sản phẩm, ví dụ để đề xuất giới hạn mới.
- **Không dùng** cách thống kê khi các chi tiết phụ thuộc nhau hoặc đã được phân loại.`,
        `- **Use** the [[tolstack|Stack-up]] in design: coverlay clearance, layer registration, tool fits.
- **Use** the [[tolint|Interval]] for a range that holds most products, for example to propose new limits.
- **Do not use** the statistical method when parts depend on each other or were sorted.`,
      ],
      theory: [
        `= Xấu nhất: T = Σ tᵢ
= Thống kê (RSS): T = √Σ tᵢ²
Cách xấu nhất luôn an toàn nhưng đắt. Cách thống kê dựa trên việc mọi sai lệch cùng lớn nhất một lúc là rất hiếm.`,
        `= Worst case: T = Σ tᵢ
= Statistical (RSS): T = √Σ tᵢ²
The worst case is always safe but expensive. The statistical method relies on the fact that all deviations rarely reach their maximum together.`,
      ],
      needs: [
        `- Liệt kê đủ kích thước trong chuỗi, đúng chiều cộng hoặc trừ.
- Với RSS: các kích thước độc lập, đúng tâm, gần chuẩn, mỗi kích thước có Cpk từ 1.`,
        `- All dimensions of the chain are listed with the right sign.
- For RSS: dimensions are independent, centred, roughly normal and each has Cpk 1 or more.`,
      ],
      story: [
        "Khe hở giữa cửa sổ coverlay và pad: 4 kích thước, giới hạn 0–0.15 mm.",
        "Clearance between coverlay opening and pad: 4 dimensions, limits 0–0.15 mm.",
      ],
      rows: [
        ["Khe hở trung bình", "Mean clearance", "0.0750 mm", "0.325 − 0.25"],
        ["Xấu nhất", "Worst case", "0.1050 mm", "0.02 + 0.015 + 0.05 + 0.02"],
        ["Thống kê", "Statistical", "0.0594 mm", "√(0.02² + 0.015² + 0.05² + 0.02²)"],
        ["Cpk khi lắp", "Cpk of the assembly", "1.263", "0.075 / 0.0594"],
        ["ppm", "ppm", "151", ["hai phía", "both sides"]],
      ],
      lesson: [
        "Theo cách xấu nhất, khe hở có thể âm 0.03 mm. Theo thống kê chỉ khoảng 151 ppm bị lỗi. Lệch dán coverlay (0.05 mm) chiếm phần lớn, nên cải tiến bước dán có lợi nhất.",
        "In the worst case the clearance can be 0.03 mm negative. Statistically only about 151 ppm fail. Coverlay placement (0.05 mm) dominates, so improving lamination alignment pays most.",
      ],
      steps: [
        `1. Lập bảng: tên kích thước, danh nghĩa, sai lệch trên, sai lệch dưới, chiều (1 hoặc −1).
2. Tab Năng lực → Dung sai → Chuỗi dung sai.
3. Nhập giới hạn của cụm lắp.
4. Xem kích thước chiếm tỉ trọng lớn nhất.`,
        `1. Make a table: name, nominal, upper deviation, lower deviation, direction (1 or −1).
2. Capability tab → Tolerance → Stack-up.
3. Enter the limits of the assembly.
4. See which dimension contributes most.`,
      ],
      read: [
        `| Kết quả | Quyết định |
| Xấu nhất vẫn trong giới hạn | Chấp nhận |
| Chỉ thống kê trong giới hạn | Chấp nhận có điều kiện: theo dõi Cpk từng kích thước |
| Cả hai vượt | Siết kích thước chiếm tỉ trọng lớn nhất hoặc đổi thiết kế |`,
        `| Result | Decision |
| Worst case is inside | Accept |
| Only the statistical result is inside | Accept with a condition: monitor Cpk of each dimension |
| Both are outside | Tighten the largest contributor or change the design |`,
      ],
      traps: [
        `- Quên sai lệch vị trí và co giãn vật liệu.
- Dùng RSS cho chuỗi chỉ có hai, ba kích thước lệch tâm.
- Nhầm khoảng dung sai (chứa sản phẩm) với khoảng tin cậy (của trung bình).`,
        `- Forgetting position errors and material shrinkage.
- Using RSS for a chain of two or three dimensions that are off centre.
- Confusing a tolerance interval (holds products) with a confidence interval (of the mean).`,
      ],
    },
    {
      id: "gauge",
      title: ["Cg, Cgk, tuyến tính, ổn định", "Cg, Cgk, linearity and stability"],
      example: "gagetype1",
      types: "gagetype1 gaugesheet linearity gaugestable calib enscore zscore",
      ask: [
        "Thiết bị đo này có đủ chính xác so với dung sai không?",
        "Is this gauge accurate enough for the tolerance?",
      ],
      use: [
        `- **Dùng** [[gagetype1|Type 1]] trước tiên: một mẫu chuẩn, một người, 50 lần đo.
- Cần biết độ chệch ở nhiều kích thước: [[linearity|Tuyến tính]]. Theo dõi theo thời gian: [[gaugestable|Độ ổn định]].
- **Không dùng** thay cho Gage R&R: Type 1 chưa có ảnh hưởng của người đo và chi tiết thật.`,
        `- **Use** [[gagetype1|Type 1]] first: one reference part, one person, 50 readings.
- Bias at several sizes: [[linearity|Linearity]]. Over time: [[gaugestable|Stability]].
- **Do not use** in place of Gage R&R: Type 1 has no effect of people and real parts.`,
      ],
      theory: [
        `Cg so độ lặp lại với 20% dung sai T. Cgk trừ thêm độ chệch so với giá trị chuẩn.
= Cg = 0.2T / 6s
= Cgk = (0.1T − |x̄ − chuẩn|) / 3s`,
        `Cg compares repeatability with 20% of the tolerance T. Cgk also subtracts the bias from the reference.
= Cg = 0.2T / 6s
= Cgk = (0.1T − |x̄ − reference|) / 3s`,
      ],
      needs: [
        `- Mẫu chuẩn có giá trị đã hiệu chuẩn, gần giữa dung sai.
- Đặt lại mẫu trước mỗi lần đo.
- Độ phân giải không quá 5% dung sai.`,
        `- A reference part with a calibrated value near the middle of the tolerance.
- The part is placed again before every reading.
- Resolution of at most 5% of the tolerance.`,
      ],
      story: [
        "Kính hiển vi đo mẫu chuẩn 50 µm, 50 lần, dung sai 20 µm.",
        "Microscope on a 50 µm reference, 50 readings, tolerance 20 µm.",
      ],
      rows: [
        ["Độ chệch", "Bias", "0.0978 µm", "50.098 − 50"],
        ["s", "s", "0.38653 µm", ["50 lần đo", "50 readings"]],
        ["Cg", "Cg", "1.7247", "4 / (6 × 0.38653)"],
        ["Cgk", "Cgk", "1.6404", "(2 − 0.0978) / (3 × 0.38653)"],
      ],
      lesson: [
        "Cg và Cgk đều trên 1.33: thiết bị đạt. Độ chệch có p 0.080, chưa đủ bằng chứng là có thật, nên chưa cần chỉnh.",
        "Cg and Cgk are both above 1.33: the gauge passes. The bias has p 0.080, not enough evidence that it is real, so no adjustment is needed.",
      ],
      steps: [
        `1. Đo mẫu chuẩn 50 lần, ghi đúng thứ tự.
2. Tab Hệ thống đo → Cg / Cgk.
3. Nhập giá trị chuẩn, dung sai, độ phân giải.
4. Đạt thì làm tiếp Gage R&R.`,
        `1. Measure the reference 50 times, in order.
2. Measurement tab → Cg / Cgk.
3. Enter the reference value, tolerance and resolution.
4. If it passes, go on to Gage R&R.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| Cg đạt, Cgk không đạt | Lệch so với chuẩn | Hiệu chỉnh hoặc bù |
| Cg không đạt | Lặp lại kém | Kiểm tra đồ gá, lấy nét, rung, vệ sinh |
| Độ chệch đổi theo kích thước | Không tuyến tính | Hiệu chuẩn nhiều điểm |
| Số đo trôi theo thời gian | Nhiệt độ hoặc đồ gá | Chờ ổn định nhiệt, đo lại |`,
        `| You see | Meaning | Action |
| Cg passes, Cgk fails | Off the reference | Adjust or compensate |
| Cg fails | Poor repeatability | Check fixture, focus, vibration, cleanliness |
| Bias changes with size | Not linear | Calibrate at several points |
| Readings drift with time | Temperature or fixture | Wait for thermal balance and repeat |`,
      ],
      traps: [
        `- Đo 50 lần mà không nhấc mẫu ra.
- Dùng sản phẩm thường làm mẫu chuẩn.
- Chỉnh máy khi độ chệch chưa có ý nghĩa thống kê.`,
        `- Taking 50 readings without lifting the part.
- Using an ordinary product as the reference.
- Adjusting when the bias is not statistically significant.`,
      ],
    },
    {
      id: "grr",
      title: ["Gage R&R", "Gage R&R"],
      example: "gage",
      types: "gage grrsheet gagetype3 gagenested",
      ask: [
        "Bao nhiêu phần dao động là do cách đo, không phải do sản phẩm?",
        "How much of the variation comes from measuring, not from the product?",
      ],
      use: [
        `- **Dùng** sau khi thiết bị đã đạt Cg, Cgk và trước khi lập biểu đồ kiểm soát hoặc Cpk.
- Máy đo tự động, không có ảnh hưởng người đo: [[gagetype3|Type 3]].
- Thử phá huỷ, mỗi mẫu chỉ đo một lần: [[gagenested|Lồng]].
- Kết quả là đạt hoặc không đạt: xem bài Người kiểm ngoại quan.`,
        `- **Use** after the gauge has passed Cg and Cgk, before control charts or Cpk.
- Automatic gauge without operator influence: [[gagetype3|Type 3]].
- Destructive test, each part measured once: [[gagenested|Nested]].
- Pass or fail results: see Visual inspectors.`,
      ],
      theory: [
        `Tổng dao động gồm dao động của chi tiết và của hệ thống đo. Phần đo lại tách thành độ lặp lại (thiết bị) và độ tái lập (người đo).
= σ²GRR = σ²lặp lại + σ²tái lập
= %GRR (biến động) = σGRR / σtổng
= %GRR (dung sai) = 6σGRR / (USL − LSL)
= ndc = 1.41 × σchi tiết / σGRR`,
        `Total variation consists of part variation and measurement variation. The latter splits into repeatability (gauge) and reproducibility (people).
= σ²GRR = σ²repeatability + σ²reproducibility
= %GRR (variation) = σGRR / σtotal
= %GRR (tolerance) = 6σGRR / (USL − LSL)
= ndc = 1.41 × σparts / σGRR`,
      ],
      needs: [
        `- 10 mẫu trải hết khoảng biến động thật, không chọn 10 mẫu giống nhau.
- Người đo là người làm việc hằng ngày, đo ngẫu nhiên, không thấy kết quả trước.
- Mỗi người đo mỗi mẫu 2–3 lần.`,
        `- 10 parts that cover the real range, not 10 equal ones.
- The usual operators, in random order, without seeing earlier results.
- Every person measures every part 2–3 times.`,
      ],
      story: [
        "10 mẫu FPC, 3 người, mỗi người đo 2 lần; dung sai 20 µm.",
        "10 FPC samples, 3 people, 2 readings each; tolerance 20 µm.",
      ],
      rows: [
        ["σ lặp lại", "σ repeatability", "0.33894 µm", ["thiết bị", "gauge"]],
        ["σ tái lập", "σ reproducibility", "0.1724 µm", ["người đo", "people"]],
        ["σGRR", "σGRR", "0.38027 µm", "√(0.33894² + 0.1724²)"],
        ["%GRR theo biến động", "%GRR of variation", "11.5%", "0.38027 / 3.321"],
        ["%GRR theo dung sai", "%GRR of tolerance", "11.41%", "6 × 0.38027 / 20"],
        ["ndc", "ndc", "12", "1.41 × 3.2992 / 0.38027"],
      ],
      lesson: [
        "%GRR hơi trên 10%: dùng được có điều kiện. Phần lặp lại lớn gấp đôi phần tái lập, nên cải thiện đồ gá, lấy nét trước khi đào tạo lại người đo.",
        "%GRR is slightly above 10%: usable with conditions. Repeatability is twice reproducibility, so improve fixture and focus before retraining people.",
      ],
      steps: [
        `1. Lập bảng ba cột: mẫu, người đo, số đo. Mỗi dòng một lần đo.
2. Tab Hệ thống đo → Gage R&R.
3. Chọn ba cột, nhập dung sai.
4. Xem phần nào chiếm nhiều nhất rồi mới quyết định cải tiến.`,
        `1. Make a table with part, operator and reading, one reading per row.
2. Measurement tab → Gage R&R.
3. Choose the three columns and enter the tolerance.
4. See which part dominates before deciding what to improve.`,
      ],
      read: [
        `| %GRR | Kết luận |
| ≤ 10% | Tốt |
| 10–30% | Dùng có điều kiện, tuỳ mức quan trọng của đặc tính |
| > 30% | Không dùng; cải thiện trước |
**Phần nào lớn hơn**
- **Lặp lại:** đồ gá, độ phân giải, bảo trì thiết bị.
- **Tái lập:** thao tác, đào tạo, cách chọn cạnh đo.
- **ndc dưới 5:** hệ thống đo chỉ phân được vài nhóm, không dùng cho kiểm soát quá trình.`,
        `| %GRR | Conclusion |
| ≤ 10% | Good |
| 10–30% | Usable with conditions, depending on the characteristic |
| > 30% | Do not use; improve first |
**Which part is larger**
- **Repeatability:** fixture, resolution, maintenance.
- **Reproducibility:** handling, training, edge selection.
- **ndc below 5:** the system tells only a few groups apart and cannot control a process.`,
      ],
      traps: [
        `- Chọn mẫu quá giống nhau: %GRR theo biến động tăng vọt dù thiết bị tốt.
- Chỉ báo một loại %GRR mà không ghi so với biến động hay dung sai.
- Để người đo thấy kết quả lần trước.`,
        `- Choosing parts that are too alike: %GRR of variation jumps although the gauge is good.
- Reporting %GRR without saying whether it refers to variation or tolerance.
- Letting people see their earlier results.`,
      ],
    },
    {
      id: "agreement",
      title: ["Người kiểm ngoại quan: kappa", "Visual inspectors: kappa"],
      example: "agreement",
      types: "agreement agreesheet",
      ask: [
        "Các người kiểm có phân loại đạt, không đạt giống nhau và đúng chuẩn không?",
        "Do inspectors judge pass and fail alike and correctly?",
      ],
      use: [
        `- **Dùng** cho kiểm bằng mắt, xác nhận ảnh AOI, phân loại lỗi.
- **Không dùng** khi có số đo: dùng [[gage|Gage R&R]].
- Cần bảng kèm việc phải làm cho từng người: [[agreesheet|Báo cáo]].`,
        `- **Use** for visual inspection, AOI verification, defect classification.
- **Do not use** when a measurement exists: use [[gage|Gage R&R]].
- For a sheet with actions per person: [[agreesheet|Report]].`,
      ],
      theory: [
        `Hai người chấm bừa vẫn trùng nhau một phần. Kappa trừ đi phần trùng ngẫu nhiên.
= κ = (P thực tế − P ngẫu nhiên) / (1 − P ngẫu nhiên)
κ = 1: hoàn toàn giống nhau. κ = 0: không hơn chấm ngẫu nhiên.`,
        `Two people who guess still agree sometimes. Kappa removes this chance agreement.
= κ = (P observed − P chance) / (1 − P chance)
κ = 1: full agreement. κ = 0: no better than chance.`,
      ],
      needs: [
        `- Từ 20 mẫu, có cả hàng đạt, hàng lỗi và hàng khó phân biệt.
- Có đáp án chuẩn do chuyên gia thống nhất.
- Chấm hai lần, đổi thứ tự, không cho biết kết quả cũ.`,
        `- 20 samples or more with good, bad and borderline parts.
- A reference answer agreed by experts.
- Two rounds in different order without showing earlier answers.`,
      ],
      story: [
        "3 người kiểm, 20 ảnh AOI, mỗi ảnh chấm 2 lần.",
        "3 inspectors, 20 AOI images, each judged twice.",
      ],
      rows: [
        ["KTV-2 so với chuẩn", "KTV-2 against the reference", "1.000", "20 / 20"],
        ["KTV-1 so với chuẩn", "KTV-1 against the reference", "0.890", "18 / 20"],
        ["KTV-3 so với chuẩn", "KTV-3 against the reference", "0.609", "14 / 20"],
        ["KTV-3 bỏ sót lỗi", "KTV-3 misses", "28.6%", "4 / 14"],
      ],
      lesson: [
        "KTV-3 dưới 0.7 và bỏ sót 4 trong 14 lượt chấm hàng NG. Đào tạo lại bằng mẫu giới hạn rồi đánh giá lại; chưa giao việc quyết định cuối.",
        "KTV-3 is below 0.7 and misses 4 of 14 judgements on NG parts. Retrain with limit samples and assess again before giving final decisions.",
      ],
      steps: [
        `1. Lập bảng: người kiểm, mã mẫu, kết quả, đáp án chuẩn.
2. Tab Hệ thống đo → Người kiểm → Đồng thuận.
3. Chọn bốn cột tương ứng.
4. Xem tỉ lệ bỏ sót trước, báo nhầm sau.`,
        `1. Make a table: inspector, sample, judgement, reference.
2. Measurement tab → Inspectors → Agreement.
3. Choose the four columns.
4. Look at missed defects first, then at false alarms.`,
      ],
      read: [
        `| Kappa | Kết luận |
| > 0.9 | Tốt |
| 0.7–0.9 | Chấp nhận, cần cải thiện |
| < 0.7 | Chưa đạt |
- **Tự mâu thuẫn:** mẫu khó hoặc ánh sáng kém.
- **Nhất quán nhưng sai chuẩn:** hiểu sai tiêu chuẩn.`,
        `| Kappa | Conclusion |
| > 0.9 | Good |
| 0.7–0.9 | Acceptable, improve |
| < 0.7 | Not acceptable |
- **Contradicts themselves:** difficult samples or poor lighting.
- **Consistent but wrong:** misunderstood criteria.`,
      ],
      traps: [
        `- Chỉ dùng mẫu dễ: kappa đẹp nhưng không phản ánh thực tế.
- Chỉ nhìn phần trăm trùng nhau khi hầu hết mẫu là hàng đạt.
- Bỏ qua khoảng tin cậy: 20 mẫu vẫn còn rất rộng.`,
        `- Using easy samples only: a good kappa that says nothing about real work.
- Looking at percent agreement when most samples are good.
- Ignoring the confidence interval: with 20 samples it is wide.`,
      ],
    },
    {
      id: "uncertainty",
      title: ["Độ không đảm bảo, vùng bảo vệ", "Uncertainty and guard bands"],
      example: "guardband",
      types: "uncert gumbudget guardband",
      ask: [
        "Số đo sát giới hạn thì nên nhận hay loại?",
        "Should a part close to the limit be accepted or rejected?",
      ],
      use: [
        `- **Dùng** [[uncert|Ngân sách U]] để tính U của phép đo, rồi [[guardband|Vùng bảo vệ]] để quyết định nhận, loại.
- Phép đo gián tiếp, nhiều đại lượng vào: [[gumbudget|Bảng GUM]].
- **Không dùng** vùng bảo vệ để bù cho hệ thống đo kém; cải thiện hệ thống đo trước.`,
        `- **Use** [[uncert|Budget]] to find U of a measurement, then a [[guardband|Guard band]] to accept or reject.
- Indirect measurement with several inputs: [[gumbudget|GUM table]].
- **Do not use** a guard band to cover a poor gauge; improve the gauge first.`,
      ],
      theory: [
        `Mỗi nguồn sai số đổi về độ không đảm bảo chuẩn u, cộng theo bình phương, rồi nhân hệ số phủ k.
= u_c = √Σ uᵢ²
= U = k × u_c, k ≈ 2 cho mức 95%
= Nhận khi LSL + U ≤ x ≤ USL − U`,
        `Each source of error becomes a standard uncertainty u. They add up as squares and are multiplied by the coverage factor k.
= u_c = √Σ uᵢ²
= U = k × u_c, k ≈ 2 for 95%
= Accept when LSL + U ≤ x ≤ USL − U`,
      ],
      needs: [
        `- Có giấy hiệu chuẩn còn hạn.
- Quy tắc quyết định thống nhất với khách hàng trước khi đo.`,
        `- A valid calibration certificate.
- A decision rule agreed with the customer before measuring.`,
      ],
      story: [
        "Trở kháng 30 coupon, giới hạn 45–55 Ω, U = 0.8 Ω.",
        "Impedance of 30 coupons, limits 45–55 Ω, U = 0.8 Ω.",
      ],
      rows: [
        ["Giới hạn nhận dưới", "Lower acceptance limit", "45.800 Ω", "45 + 0.8"],
        ["Giới hạn nhận trên", "Upper acceptance limit", "54.200 Ω", "55 − 0.8"],
        ["Đạt / chưa chắc / không đạt", "Pass / unclear / fail", "26 / 2 / 2", ["30 coupon", "30 coupons"]],
      ],
      lesson: [
        "C01, C08 không đạt. C13, C29 nằm trong vùng chưa chắc: đo lại bằng thiết bị tốt hơn hoặc lấy trung bình nhiều lần, chưa kết luận từ một số đo.",
        "C01 and C08 fail. C13 and C29 are in the unclear zone: measure again with a better instrument or average several readings; do not decide from one value.",
      ],
      steps: [
        `1. Tính U bằng Ngân sách U, hoặc lấy từ giấy hiệu chuẩn và nghiên cứu lặp lại.
2. Tab Hệ thống đo → Độ không đảm bảo → Vùng bảo vệ.
3. Nhập LSL, USL, U. Hệ số vùng bảo vệ 1 là mức an toàn nhất.
4. Xử lý riêng nhóm chưa chắc.`,
        `1. Find U with Budget, or from the certificate and a repeatability study.
2. Measurement tab → Uncertainty → Guard band.
3. Enter LSL, USL and U. A guard band factor of 1 is the safest.
4. Handle the unclear group separately.`,
      ],
      read: [
        `| Vùng | Bên giao hàng | Bên nhận hàng |
| Trong giới hạn nhận | Giao | Nhận |
| Chưa chắc | Không giao trước khi đo lại | Chưa đủ căn cứ để trả hàng |
| Ngoài LSL, USL hơn U | Loại | Trả hàng |`,
        `| Zone | Supplier | Customer |
| Inside the acceptance limits | Ship | Accept |
| Unclear | Do not ship before measuring again | No basis to return the goods |
| Beyond LSL or USL by more than U | Reject | Return |`,
      ],
      traps: [
        `- Nhầm u (k = 1) với U (k = 2) khi chép từ giấy hiệu chuẩn.
- Chỉ tính sai số của thiết bị, bỏ qua độ lặp lại và nhiệt độ.`,
        `- Confusing u (k = 1) with U (k = 2) when copying a certificate.
- Counting only the instrument and leaving out repeatability and temperature.`,
      ],
    },
    {
      id: "compare",
      title: ["So sánh nhóm: t, ANOVA", "Comparing groups: t-test, ANOVA"],
      example: "ttest2",
      types:
        "ttest1 ttest2 paired sumtest anova1 anova2 nestedanova rmanova ancova glm vartest prop chisq var1 gof nonpar wilcoxon power",
      ask: [
        "Khác biệt giữa các nhóm là thật hay chỉ do ngẫu nhiên?",
        "Is the difference between groups real or just chance?",
      ],
      use: [
        `| So sánh | Dùng | Khi dữ liệu không chuẩn |
| Một nhóm với giá trị chuẩn | [[ttest1|t một mẫu]] | [[wilcoxon|Wilcoxon]] |
| Hai nhóm độc lập | [[ttest2|t hai mẫu]] | [[nonpar|Mann-Whitney]] |
| Cùng mẫu, trước và sau | [[paired|t ghép cặp]] | [[wilcoxon|Wilcoxon]] |
| Từ ba nhóm | [[anova1|ANOVA]] | [[nonpar|Kruskal-Wallis]] |
| Độ phân tán | [[vartest|Phương sai]] | Levene trong cùng đồ thị |
| Tỉ lệ lỗi | [[prop|Tỉ lệ]], [[chisq|Khi bình phương]] | Fisher trong cùng đồ thị |`,
        `| Comparison | Use | Data not normal |
| One group against a value | [[ttest1|1-sample t]] | [[wilcoxon|Wilcoxon]] |
| Two independent groups | [[ttest2|2-sample t]] | [[nonpar|Mann-Whitney]] |
| Same parts, before and after | [[paired|Paired t]] | [[wilcoxon|Wilcoxon]] |
| Three groups or more | [[anova1|ANOVA]] | [[nonpar|Kruskal-Wallis]] |
| Spread | [[vartest|Variances]] | Levene in the same chart |
| Share of defects | [[prop|Proportions]], [[chisq|Chi-square]] | Fisher in the same chart |`,
      ],
      theory: [
        `So chênh lệch quan sát được với mức chênh có thể xảy ra do ngẫu nhiên.
= T = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂)
Giá trị p là xác suất gặp T lớn như vậy khi hai nhóm thực ra giống nhau. p nhỏ nghĩa là giả thiết giống nhau khó đứng vững.
ANOVA so dao động giữa các nhóm với dao động trong nhóm: F = MS giữa / MS trong.`,
        `The observed difference is compared with the difference that chance can produce.
= T = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂)
The p value is the probability of such a large T when the groups are really equal. A small p makes equality hard to believe.
ANOVA compares variation between groups with variation inside them: F = MS between / MS within.`,
      ],
      needs: [
        `- Mẫu lấy ngẫu nhiên, độc lập với nhau.
- Mỗi nhóm gần chuẩn, hoặc từ 30 mẫu trở lên.
- Chỉ khác nhau ở yếu tố đang so sánh: cùng vật liệu, cùng ca, cùng thiết bị đo.`,
        `- Random, independent samples.
- Each group is roughly normal, or has 30 samples or more.
- Groups differ only in the factor compared: same material, shift and gauge.`,
      ],
      story: [
        "Chiều dày đồng mạ: bộ nguồn cũ và bộ nguồn mới, mỗi bên 20 điểm đo.",
        "Plated copper thickness: old and new rectifier, 20 points each.",
      ],
      rows: [
        ["Nguồn cũ", "Old rectifier", "22.845 µm", "s = 0.75871"],
        ["Nguồn mới", "New rectifier", "21.922 µm", "s = 0.39724"],
        ["Chênh lệch", "Difference", "0.9225 µm", "22.845 − 21.922"],
        ["T", "T", "4.8172", "0.9225 / √(0.75871²/20 + 0.39724²/20)"],
      ],
      lesson: [
        "p < 0.001 và khoảng tin cậy 0.53065 … 1.3143 không chứa 0: khác biệt có thật. Nguồn mới mạ mỏng hơn nhưng đều hơn gần hai lần, nên giữ nguồn mới và tăng thời gian mạ.",
        "p < 0.001 and the confidence interval 0.53065 … 1.3143 does not contain 0: the difference is real. The new rectifier plates thinner but almost twice as evenly, so keep it and plate longer.",
      ],
      steps: [
        `1. Lập bảng hai cột: nhóm và số đo.
2. Tab Kiểm định & DOE → chọn theo bảng ở mục 2.
3. Xem đồ thị hộp trước để thấy điểm lạ.
4. Đọc khoảng tin cậy, rồi mới đọc p.`,
        `1. Make a table with group and measurement.
2. Tests & DOE tab → choose from the table in section 2.
3. Look at the box plot first to see odd points.
4. Read the confidence interval before p.`,
      ],
      read: [
        `| Kết quả | Kết luận |
| p < 0.05, chênh lệch lớn so với dung sai | Khác biệt thật và đáng xử lý |
| p < 0.05, chênh lệch rất nhỏ | Có thật nhưng có thể không quan trọng |
| p ≥ 0.05, khoảng tin cậy hẹp | Nếu có khác thì cũng nhỏ |
| p ≥ 0.05, khoảng tin cậy rộng | Chưa kết luận được: lấy thêm mẫu |`,
        `| Result | Conclusion |
| p < 0.05, large against the tolerance | Real and worth acting on |
| p < 0.05, very small difference | Real but perhaps unimportant |
| p ≥ 0.05, narrow interval | If there is a difference, it is small |
| p ≥ 0.05, wide interval | No conclusion yet: take more samples |`,
      ],
      traps: [
        `- So từng cặp bằng nhiều phép t khi có từ ba nhóm. Dùng ANOVA và so sánh Tukey.
- Dùng t hai mẫu cho dữ liệu đo trước và sau trên cùng mẫu.
- Coi p ≥ 0.05 là bằng chứng hai nhóm bằng nhau.`,
        `- Comparing three or more groups with many t-tests. Use ANOVA with Tukey comparisons.
- Using a 2-sample t-test for before and after values of the same parts.
- Taking p ≥ 0.05 as proof that groups are equal.`,
      ],
    },
    {
      id: "relation",
      title: ["Tương quan và hồi quy", "Correlation and regression"],
      example: "regress",
      types: "regress corr logistic refcurve grubbs",
      ask: [
        "Thông số nào liên quan tới kết quả, và thay đổi 1 đơn vị thì kết quả đổi bao nhiêu?",
        "Which settings relate to the result, and by how much does one unit change it?",
      ],
      use: [
        `- **Dùng** với dữ liệu sản xuất có sẵn để tìm thông số đáng thử.
- **Không dùng** để kết luận nguyên nhân: chỉ thí nghiệm có kiểm soát ([[doe|DOE]]) mới chứng minh được.
- Kết quả là đạt hoặc không đạt: [[logistic|Logistic]]. Chỉ xem mức liên quan: [[corr|Tương quan]].`,
        `- **Use** on existing production data to find settings worth testing.
- **Do not use** to conclude cause: only a controlled experiment ([[doe|DOE]]) proves it.
- Pass or fail result: [[logistic|Logistic]]. Strength of relation only: [[corr|Correlation]].`,
      ],
      theory: [
        `Hồi quy tìm đường làm tổng bình phương sai lệch nhỏ nhất.
= y = b₀ + b₁x₁ + b₂x₂ + … + sai số
= R² = phần dao động của y mà mô hình giải thích được
Mỗi hệ số b là mức thay đổi của y khi x tăng 1 đơn vị và các x khác giữ nguyên.`,
        `Regression finds the line with the smallest sum of squared deviations.
= y = b₀ + b₁x₁ + b₂x₂ + … + error
= R² = share of the variation of y explained by the model
Each b is the change of y when x rises by 1 unit and the other x stay the same.`,
      ],
      needs: [
        `- Từ 10 dòng dữ liệu cho mỗi biến x.
- Phần dư ngẫu nhiên, gần chuẩn, không thành hình.
- VIF dưới 5: các x không trùng thông tin nhau.`,
        `- 10 rows or more per x variable.
- Residuals are random, roughly normal and show no pattern.
- VIF below 5: the x variables do not repeat each other.`,
      ],
      story: [
        "60 mẻ mạ đồng: mật độ dòng, thời gian, nhiệt độ và chiều dày đồng.",
        "60 copper plating batches: current density, time, temperature and thickness.",
      ],
      rows: [
        ["Mật độ dòng", "Current density", "11.839", "µm / (A/dm²)"],
        ["Thời gian mạ", "Plating time", "0.47987", ["µm / phút", "µm / min"]],
        ["Nhiệt độ", "Temperature", "-0.16075", "µm / °C, p = 0.015"],
        ["R²", "R²", "98.27%", "s = 0.83757"],
      ],
      lesson: [
        "Mật độ dòng và thời gian quyết định gần như toàn bộ chiều dày. Nhiệt độ có ý nghĩa thống kê nhưng 1 °C chỉ đổi 0.16 µm, ít quan trọng khi vận hành.",
        "Current density and time decide almost all of the thickness. Temperature is statistically significant, but 1 °C changes only 0.16 µm, which matters little in operation.",
      ],
      steps: [
        `1. Mỗi dòng một mẻ, mỗi thông số một cột.
2. Tab Kiểm định & DOE → Hồi quy. Chọn Y và các X.
3. Xem đồ thị phần dư trước khi đọc p.
4. Bỏ dần biến có p lớn, kiểm tra R² hiệu chỉnh.`,
        `1. One row per batch, one column per setting.
2. Tests & DOE tab → Regression. Choose Y and the X columns.
3. Look at the residuals before reading p.
4. Remove variables with a large p step by step and watch adjusted R².`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| p < 0.05, hệ số đủ lớn | Thông số quan trọng | Xác nhận bằng DOE |
| VIF trên 5 | Hai thông số đi cùng nhau | Giữ một, hoặc làm DOE để tách |
| Phần dư cong | Quan hệ không thẳng | Thêm bậc hai: [[rsm|RSM]] |
| R² dự báo thấp hơn R² nhiều | Mô hình quá khớp | Bớt biến |`,
        `| You see | Meaning | Action |
| p < 0.05, coefficient large enough | Important setting | Confirm by DOE |
| VIF above 5 | Two settings move together | Keep one, or separate them by DOE |
| Curved residuals | Not a straight relation | Add a square term: [[rsm|RSM]] |
| Predicted R² far below R² | Overfitted | Use fewer variables |`,
      ],
      traps: [
        `- Coi tương quan là nguyên nhân.
- Dự đoán ngoài khoảng dữ liệu đã có.
- So độ lớn hệ số khi đơn vị khác nhau.`,
        `- Taking correlation as cause.
- Predicting outside the range of the data.
- Comparing coefficients with different units.`,
      ],
    },
    {
      id: "doe",
      title: ["Thiết kế thí nghiệm (DOE)", "Design of experiments (DOE)"],
      example: "doe",
      types: "doeplan rsmplan mixplan doe rsm mixture splitplot maineffects interaction multivari optimizer",
      ask: [
        "Yếu tố nào thật sự quyết định kết quả, và đặt ở mức nào là tốt nhất?",
        "Which factors really decide the result, and which settings are best?",
      ],
      use: [
        `1. Nhiều yếu tố, chưa biết cái nào quan trọng: [[doeplan|thiết kế hai mức]], phân tích bằng [[doe|DOE]].
2. Còn 2–3 yếu tố, cần điểm tối ưu: [[rsmplan|thiết kế RSM]], phân tích bằng [[rsm|RSM]].
3. Nhiều kết quả phải đạt cùng lúc: [[optimizer|Nhiều đáp ứng]].
4. Tỉ lệ pha trộn có tổng cố định: [[mixplan|Hỗn hợp]].
**Không dùng** khi quá trình chưa ổn định hoặc thiết bị đo chưa đạt.`,
        `1. Many factors, unknown importance: a [[doeplan|two-level design]], analysed with [[doe|DOE]].
2. 2–3 factors left, optimum needed: an [[rsmplan|RSM design]], analysed with [[rsm|RSM]].
3. Several results at once: [[optimizer|Multi-response]].
4. Blends with a fixed total: [[mixplan|Mixture]].
**Do not use** while the process is unstable or the gauge has not passed.`,
      ],
      theory: [
        `Đổi từng yếu tố một sẽ bỏ sót tương tác. Thiết kế hai mức chạy mọi tổ hợp, nên mỗi lần chạy góp thông tin cho mọi yếu tố.
= Hiệu ứng A = trung bình y khi A cao − trung bình y khi A thấp
= Tương tác AB: hiệu ứng của A thay đổi theo mức của B
Ba yếu tố hai mức có 2³ = 8 tổ hợp; lặp 3 lần là 24 lần chạy.`,
        `Changing one factor at a time misses interactions. A two-level design runs all combinations, so every run informs about every factor.
= Effect A = mean y at high A − mean y at low A
= Interaction AB: the effect of A changes with the level of B
Three factors at two levels give 2³ = 8 combinations; three replicates make 24 runs.`,
      ],
      needs: [
        `- Thứ tự chạy ngẫu nhiên.
- Khoảng giữa hai mức đủ rộng để thấy tác động, vẫn an toàn cho sản phẩm.
- Các yếu tố khác giữ cố định và ghi lại.`,
        `- Random run order.
- Levels far enough apart to show an effect, still safe for the product.
- Other factors are kept constant and recorded.`,
      ],
      story: [
        "Lực bóc coverlay (N/cm): nhiệt độ ép 160–180 °C, áp lực 2–3 MPa, thời gian 60–90 phút, lặp 3 lần.",
        "Coverlay peel strength (N/cm): press temperature 160–180 °C, pressure 2–3 MPa, time 60–90 min, 3 replicates.",
      ],
      rows: [
        ["Nhiệt độ (A)", "Temperature (A)", "1.7658", "N/cm, p < 0.001"],
        ["Áp lực (B)", "Pressure (B)", "1.4508", "N/cm, p < 0.001"],
        ["Tương tác AB", "Interaction AB", "0.60083", "N/cm, p < 0.001"],
        ["Thời gian (C)", "Time (C)", "0.37583", "N/cm, p = 0.003"],
        ["R²", "R²", "96.82%", ["24 lần chạy", "24 runs"]],
      ],
      lesson: [
        "Nhiệt độ và áp lực quyết định. Tương tác AB dương: tăng cả hai cùng lúc lợi hơn tổng từng cái. Thời gian chỉ thêm 0.38 N/cm khi kéo dài 30 phút, nên có thể giữ 60 phút để tăng sản lượng.",
        "Temperature and pressure decide. AB is positive: raising both together brings more than each alone. Time adds only 0.38 N/cm for 30 more minutes, so 60 min can stay to keep the output.",
      ],
      steps: [
        `1. Tab Kiểm định & DOE → Thiết kế DOE. Nhập tên và hai mức của từng yếu tố.
2. Xuất bảng, chạy đúng thứ tự ngẫu nhiên, điền kết quả.
3. Nạp bảng vào Phân tích DOE. Chọn kết quả và các yếu tố.
4. Xem [[maineffects|Hiệu ứng chính]], [[interaction|Tương tác]], rồi chạy 3–5 mẫu xác nhận.`,
        `1. Tests & DOE tab → DOE design. Enter the name and two levels of each factor.
2. Export the table, run it in the random order, fill in the results.
3. Load it in DOE analysis. Choose the result and the factors.
4. See [[maineffects|Main effects]] and [[interaction|Interaction]], then run 3–5 confirmation parts.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| Thanh vượt đường tham chiếu | Hiệu ứng có ý nghĩa | Đặt mức tốt hơn |
| Đường tương tác không song song | Hai yếu tố phụ thuộc nhau | Chọn mức theo cặp |
| Không thanh nào vượt | Yếu tố chưa đúng, hoặc nhiễu lớn | Mở rộng khoảng, tăng số lần lặp |
| Mẫu xác nhận không khớp | Thiếu yếu tố hoặc có độ cong | Thêm điểm giữa, chuyển sang RSM |`,
        `| You see | Meaning | Action |
| A bar crosses the reference line | Significant effect | Use the better level |
| Interaction lines not parallel | The factors depend on each other | Choose levels in pairs |
| No bar crosses | Wrong factors or much noise | Widen the levels, add replicates |
| Confirmation does not match | A missing factor or curvature | Add centre points, move to RSM |`,
      ],
      traps: [
        `- Chạy theo thứ tự tiện lợi: ảnh hưởng của thời gian trộn vào yếu tố.
- Lặp phép đo trên một mẫu và coi là lặp thí nghiệm.
- Bỏ bước xác nhận.`,
        `- Running in a convenient order: time effects mix with the factors.
- Repeating the reading on one part and calling it a replicate.
- Skipping the confirmation.`,
      ],
    },
    {
      id: "weibull",
      title: ["Tuổi thọ: Weibull", "Life data: Weibull"],
      example: "weibullan",
      types: "weibullan weibayes lifesheet altplan accfactor",
      ask: [
        "Sản phẩm chịu được bao nhiêu chu kỳ? Khi nào 10% sẽ hỏng?",
        "How many cycles does the product survive? When will 10% have failed?",
      ],
      use: [
        `- **Dùng** với số chu kỳ hoặc số giờ đến khi hỏng, kể cả mẫu chưa hỏng khi dừng thử.
- Rất ít hoặc không có mẫu hỏng: [[weibayes|Weibayes]].
- Thử ở nhiệt độ cao để suy ra điều kiện thường: [[accfactor|Hệ số gia tốc]], [[altplan|Phân tích]].
- **Không dùng** khi trộn nhiều kiểu hỏng khác nhau: tách từng kiểu.`,
        `- **Use** with cycles or hours to failure, including parts that had not failed when the test stopped.
- Very few or no failures: [[weibayes|Weibayes]].
- Test at high temperature to predict normal use: [[accfactor|Acceleration factor]], [[altplan|Analysis]].
- **Do not use** for mixed failure modes: split them.`,
      ],
      theory: [
        `= R(t) = exp[−(t/η)^β]
= B10 = η × (−ln 0.9)^(1/β)
η là thời điểm 63.2% đã hỏng. β cho biết kiểu hỏng:
| β | Kiểu hỏng | Hướng xử lý |
| < 1 | Hỏng sớm | Lỗi sản xuất: cải thiện quá trình, chạy thử loại sớm |
| ≈ 1 | Ngẫu nhiên | Quá tải, tai nạn |
| > 1 | Mòn, mỏi | Đổi thiết kế, vật liệu; thay trước B10 |`,
        `= R(t) = exp[−(t/η)^β]
= B10 = η × (−ln 0.9)^(1/β)
η is the time at which 63.2% have failed. β shows the kind of failure:
| β | Kind of failure | Direction |
| < 1 | Early | Production defects: improve the process, burn in |
| ≈ 1 | Random | Overload, accidents |
| > 1 | Wear, fatigue | Change design or material; replace before B10 |`,
      ],
      needs: [
        `- Cùng một kiểu hỏng, cùng điều kiện thử.
- Ghi rõ mẫu nào hỏng (1), mẫu nào chưa hỏng (0).
- Nên có từ 10 mẫu hỏng.`,
        `- One failure mode and one test condition.
- Each part is marked failed (1) or not failed (0).
- Preferably 10 failures or more.`,
      ],
      story: [
        "Uốn động 40 mẫu FPC, dừng ở 200 nghìn chu kỳ: 37 mẫu hỏng, 3 mẫu chưa hỏng.",
        "Dynamic bending of 40 FPC samples, stopped at 200 thousand cycles: 37 failed, 3 did not.",
      ],
      rows: [
        ["β", "β", "2.5499", ["lớn hơn 1: mỏi", "above 1: fatigue"]],
        ["η", "η", "135.09", ["nghìn chu kỳ", "thousand cycles"]],
        ["B10", "B10", "55.89", "135.09 × (−ln 0.9)^(1/2.5499)"],
        ["R(50)", "R(50)", "92.38%", "exp[−(50/135.09)^2.5499]"],
      ],
      lesson: [
        "10% mẫu hỏng trước khoảng 56 nghìn chu kỳ; cận dưới 95% là 41.787 nghìn. Cam kết với khách hàng nên dựa vào cận dưới. β 2.5 là mỏi đồng: cải thiện bán kính uốn, loại đồng, vị trí lớp trung hoà.",
        "10% fail before about 56 thousand cycles; the lower 95% bound is 41.787 thousand. Promise the customer the lower bound. β 2.5 is copper fatigue: improve bend radius, copper type or the neutral axis.",
      ],
      steps: [
        `1. Lập hai cột: số chu kỳ và trạng thái (1 hỏng, 0 chưa hỏng).
2. Tab Tuổi thọ & phân bố → Weibull.
3. Chọn hai cột; nhập thời điểm cần tính độ tin cậy.
4. Xem điểm có nằm gần đường thẳng không, rồi đọc β, B10.`,
        `1. Make two columns: cycles and state (1 failed, 0 not failed).
2. Life & distributions tab → Weibull.
3. Choose both columns; enter the time for the reliability.
4. Check that points follow the line, then read β and B10.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| Điểm theo đường thẳng | Weibull phù hợp | Dùng B10, R(t) |
| Đường gãy khúc | Hai kiểu hỏng | Mổ mẫu, tách kiểu hỏng |
| Khoảng tin cậy rất rộng | Ít mẫu hỏng | Thử thêm hoặc thử lâu hơn |`,
        `| You see | Meaning | Action |
| Points follow the line | Weibull fits | Use B10 and R(t) |
| A broken line | Two failure modes | Cross-section the parts and split them |
| Very wide interval | Few failures | Test more or longer |`,
      ],
      traps: [
        `- Bỏ mẫu chưa hỏng ra khỏi bảng: tuổi thọ bị đánh giá thấp.
- Coi mẫu chưa hỏng là hỏng ở lúc dừng thử.
- Ngoại suy B0.1 từ 10 mẫu.`,
        `- Deleting parts that did not fail: life is underestimated.
- Treating them as failed when the test stopped.
- Extrapolating B0.1 from 10 parts.`,
      ],
    },
    {
      id: "testplan",
      title: ["Kế hoạch thử độ tin cậy", "Reliability test plans"],
      example: "demoplan",
      types: "demoplan sprtplan",
      ask: [
        "Cần thử bao nhiêu mẫu để chứng minh độ tin cậy yêu cầu?",
        "How many samples prove the required reliability?",
      ],
      use: [
        `- **Dùng** [[demoplan|Đạt / hỏng]] trước khi thử, khi khách hàng yêu cầu R và mức tin cậy.
- Muốn dừng sớm khi đã đủ bằng chứng: [[sprtplan|SPRT]].
- **Không dùng** để ước lượng tuổi thọ: thử đến hỏng và dùng Weibull.`,
        `- **Use** a [[demoplan|Pass / fail]] plan before testing, when the customer asks for R and a confidence level.
- To stop early once the evidence is enough: [[sprtplan|SPRT]].
- **Do not use** to estimate life: test to failure and use Weibull.`,
      ],
      theory: [
        `Nếu độ tin cậy thật chỉ bằng R, xác suất cả n mẫu đều qua là Rⁿ. Chọn n để xác suất này không quá 1 − C.
= n = ln(1 − C) / ln R (không mẫu nào hỏng)
Thử lâu hơn tuổi thọ yêu cầu L lần thì cần ít mẫu hơn: chia n cho L^β.`,
        `If the true reliability were only R, all n samples would pass with probability Rⁿ. n is chosen so that this does not exceed 1 − C.
= n = ln(1 − C) / ln R (no failures allowed)
Testing L times longer than the required life needs fewer samples: divide n by L^β.`,
      ],
      needs: [
        `- Điều kiện thử tương đương điều kiện dùng.
- Mẫu lấy từ sản xuất thật, không phải mẫu làm riêng.
- β lấy từ dữ liệu cũ cùng kiểu hỏng khi đổi số mẫu lấy thời gian.`,
        `- Test conditions equal to use conditions.
- Samples from real production, not specially made.
- β from earlier data of the same failure mode when trading samples for time.`,
      ],
      story: [
        "Yêu cầu độ tin cậy 90% với mức tin cậy 90%, không cho phép mẫu nào hỏng.",
        "Required reliability 90% with 90% confidence and no failures allowed.",
      ],
      rows: [["Số mẫu", "Samples", "22", "ln 0.1 / ln 0.9 = 21.9"]],
      lesson: [
        "Cần 22 mẫu, tất cả phải qua. Chỉ thử 10 mẫu và đều đạt thì mới chứng minh được khoảng 79% độ tin cậy ở cùng mức tin cậy.",
        "22 samples are needed and all must pass. Ten samples without failure prove only about 79% reliability at the same confidence.",
      ],
      steps: [
        `1. Tab Tuổi thọ & phân bố → Kế hoạch thử → Đạt / hỏng.
2. Nhập độ tin cậy, mức tin cậy, số mẫu được phép hỏng.
3. Ít mẫu: nhập tỉ số thời gian thử và β.
4. Thử xong, nhập số mẫu đã thử và số hỏng để đọc kết luận.`,
        `1. Life & distributions tab → Test plan → Pass / fail.
2. Enter reliability, confidence and allowed failures.
3. Few samples: enter the time ratio and β.
4. After the test, enter the tested and failed numbers to read the conclusion.`,
      ],
      read: [
        `| Kết quả thử | Kết luận |
| Số hỏng trong mức cho phép | Đã chứng minh R ở mức tin cậy C |
| Vượt mức cho phép | Chưa chứng minh được; phân tích hỏng trước khi thử lại |`,
        `| Test result | Conclusion |
| Failures within the allowance | R is demonstrated with confidence C |
| More failures | Not demonstrated; analyse failures before testing again |`,
      ],
      traps: [
        `- Thử lại nhiều lần cho đến khi đạt.
- Thay mẫu hỏng bằng mẫu mới rồi tính là đạt.`,
        `- Repeating the test until it passes.
- Replacing a failed sample and counting the test as passed.`,
      ],
    },
    {
      id: "pareto",
      title: ["Pareto và sơ đồ nhân quả", "Pareto and cause diagram"],
      example: "pareto",
      types: "pareto fishbone",
      ask: [
        "Nên xử lý loại lỗi nào trước để giảm nhiều nhất?",
        "Which defect should be tackled first for the largest gain?",
      ],
      use: [
        `- **Dùng** [[pareto|Pareto]] khi có số lượng theo loại lỗi, công đoạn, máy.
- Đã chọn lỗi, cần liệt kê nguyên nhân: [[fishbone|Xương cá]].
- **Không dùng** khi chưa biết quá trình có ổn định không: kiểm tra p, u trước.`,
        `- **Use** [[pareto|Pareto]] with counts by defect, process step or machine.
- Once a defect is chosen, list causes with a [[fishbone|Fishbone]].
- **Do not use** before knowing whether the process is stable: check p or u first.`,
      ],
      theory: [
        `Một số ít loại lỗi thường gây ra phần lớn số lỗi. Xếp từ nhiều đến ít và cộng dồn để thấy nhóm đó.
= % tích luỹ = tổng từ đầu đến loại đó / tổng tất cả
Mốc 80% là kinh nghiệm, không phải quy luật.`,
        `A few defect types usually cause most of the defects. Sorting and adding up shows this group.
= cumulative % = sum up to that type / total
The 80% mark is experience, not a law.`,
      ],
      needs: [
        `- Phân loại lỗi rõ ràng, mỗi lỗi chỉ thuộc một loại.
- Cùng một khoảng thời gian và cùng cách kiểm.
- Nhóm Khác không lớn hơn các nhóm chính.`,
        `- Clear defect classes, each defect in one class only.
- One period and one inspection method.
- The class Other is not larger than the main ones.`,
      ],
      story: ["199 lỗi AOI phát hiện trong một tuần.", "199 defects found by AOI in one week."],
      rows: [
        ["Hở mạch", "Open", "84", "84 / 199 = 42.2%"],
        ["Khuyết mạch", "Mouse bite", "52", "136 / 199 = 68.3%"],
        ["Ngắn mạch", "Short", "31", "167 / 199 = 83.9%"],
        ["Xước", "Scratch", "17", "184 / 199 = 92.5%"],
      ],
      lesson: [
        "Hở mạch và khuyết mạch chiếm 68%. Cả hai đều từ tạo ảnh và ăn mòn, nên một hướng cải tiến có thể giảm cả hai.",
        "Opens and mouse bites make up 68%. Both come from imaging and etching, so one improvement can reduce both.",
      ],
      steps: [
        `1. Lập hai cột: loại lỗi và số lỗi. Dữ liệu chưa cộng cũng được.
2. Tab Chất lượng & dự án → Pareto.
3. Xử lý xong, vẽ lại cùng cách kiểm để so trước và sau.`,
        `1. Make two columns: defect and count. Raw rows work too.
2. Quality & projects tab → Pareto.
3. After the action, draw it again with the same inspection to compare.`,
      ],
      read: [
        `| Thấy | Việc cần làm |
| Một hai cột cao hẳn | Tập trung vào đó |
| Các cột gần bằng nhau | Phân loại lại theo máy, công đoạn, vị trí |
| Lỗi ít nhưng nghiêm trọng | Ưu tiên theo mức độ, không theo số lượng: [[fmeasheet|FMEA]] |`,
        `| You see | Action |
| One or two tall bars | Focus there |
| Bars of similar height | Classify again by machine, step or position |
| Rare but severe defects | Rank by severity, not by count: [[fmeasheet|FMEA]] |`,
      ],
      traps: [
        `- Chỉ đếm số lượng, bỏ qua chi phí và mức nghiêm trọng.
- So hai Pareto có sản lượng khác nhau bằng số lượng tuyệt đối.`,
        `- Counting only and ignoring cost and severity.
- Comparing absolute counts of periods with different output.`,
      ],
    },
    {
      id: "sampling",
      title: ["Lấy mẫu nhận lô (AQL)", "Acceptance sampling (AQL)"],
      example: "aql",
      types: "aql",
      ask: [
        "Kiểm bao nhiêu mẫu, cho phép mấy mẫu lỗi thì nhận lô?",
        "How many samples to inspect, and how many defects are allowed?",
      ],
      use: [
        `- **Dùng** khi kiểm đầu vào hoặc đầu ra theo lô, không kiểm được 100%.
- **Không dùng** cho lỗi an toàn hoặc lỗi chức năng nghiêm trọng: kiểm 100% hoặc chặn từ quá trình.
- Hợp đồng ghi bảng ISO 2859-1 thì dùng đúng bảng đó.`,
        `- **Use** for incoming or outgoing lots that cannot be inspected completely.
- **Do not use** for safety or severe functional defects: inspect 100% or prevent them in the process.
- If the contract names the ISO 2859-1 tables, use those tables.`,
      ],
      theory: [
        `Đường OC cho xác suất nhận lô theo tỉ lệ lỗi thật. Phương án được chọn để đường này đi gần hai điểm.
= AQL: mức tốt, lô được nhận với xác suất khoảng 1 − α
= RQL: mức xấu, lô được nhận với xác suất không quá β
n lớn hơn làm đường dốc hơn, phân biệt lô tốt và lô xấu rõ hơn.`,
        `The OC curve gives the probability of accepting a lot for each true share of defects. The plan is chosen to pass near two points.
= AQL: good level, accepted with probability about 1 − α
= RQL: bad level, accepted with probability of at most β
A larger n makes the curve steeper and separates good from bad lots better.`,
      ],
      needs: [
        `- Lấy mẫu ngẫu nhiên từ toàn bộ lô, không lấy lớp trên cùng.
- Lô đồng nhất: cùng máy, cùng vật liệu, cùng đợt.`,
        `- Random samples from the whole lot, not from the top layer.
- A uniform lot: same machine, material and run.`,
      ],
      story: [
        "AQL 1%, RQL 6.5%, rủi ro người sản xuất 5%, rủi ro người mua 10%.",
        "AQL 1%, RQL 6.5%, producer's risk 5%, consumer's risk 10%.",
      ],
      rows: [
        ["Cỡ mẫu n", "Sample size n", "81", ""],
        ["Số chấp nhận c", "Acceptance number c", "2", ["loại khi có 3 mẫu lỗi", "reject at 3 defects"]],
        ["Nhận lô ở AQL", "Accepted at AQL", "95.2%", ["lô 1% lỗi", "lot with 1% defects"]],
        ["Nhận lô ở RQL", "Accepted at RQL", "9.6347%", ["lô 6.5% lỗi", "lot with 6.5% defects"]],
      ],
      lesson: [
        "Kiểm 81 mẫu, nhận khi có tối đa 2 mẫu lỗi. Lô 6.5% lỗi vẫn lọt khoảng 1 trong 10 lần: lấy mẫu không bảo đảm lô không có lỗi.",
        "Inspect 81 samples and accept with at most 2 defects. A lot with 6.5% defects still passes about 1 time in 10: sampling does not guarantee a defect-free lot.",
      ],
      steps: [
        `1. Tab Chất lượng & dự án → Sản xuất → AQL.
2. Nhập AQL, RQL và hai mức rủi ro.
3. Đọc n, c; xem đường OC ở các tỉ lệ lỗi khác.`,
        `1. Quality & projects tab → Production → AQL.
2. Enter AQL, RQL and both risks.
3. Read n and c; see the OC curve at other shares of defects.`,
      ],
      read: [
        `| Kết quả kiểm | Quyết định |
| Số lỗi ≤ c | Nhận lô |
| Số lỗi > c | Loại lô, hoặc kiểm 100% |
| Nhiều lô bị loại liên tiếp | Dừng lấy mẫu, sửa quá trình |`,
        `| Inspection result | Decision |
| Defects ≤ c | Accept the lot |
| Defects > c | Reject, or inspect 100% |
| Several lots rejected in a row | Stop sampling and fix the process |`,
      ],
      traps: [
        `- Lấy thêm mẫu khi lô vừa bị loại để tìm kết quả tốt hơn.
- Hiểu AQL 1% là lô nào cũng có dưới 1% lỗi.
- Lấy n bằng 10% của lô: độ tin cậy phụ thuộc n, không phụ thuộc tỉ lệ.`,
        `- Taking more samples after a rejection to get a better result.
- Reading AQL 1% as every lot has less than 1% defects.
- Taking 10% of the lot: certainty depends on n, not on the percentage.`,
      ],
    },
    {
      id: "explore",
      title: ["Xem dữ liệu: histogram, hộp, phân tán", "Exploring data: histogram, box, scatter"],
      example: "describe",
      types: "describe",
      ask: [
        "Dữ liệu nằm ở đâu, rộng bao nhiêu, có điểm lạ hay nhóm riêng không?",
        "Where is the data, how wide is it, are there odd points or separate groups?",
      ],
      use: [
        `| Muốn xem | Đồ thị |
| Hình dạng một cột số | [[hist|Histogram]], [[describe|Thống kê mô tả]] |
| So nhiều nhóm | [[box|Hộp]], [[violin|Violin]], [[variability|Biến động theo nhóm]] |
| Hai đại lượng | [[scatter|Phân tán]], [[gscatter|Phân tán theo nhóm]] |
| Nhiều đại lượng | [[plotmatrix|Ma trận phân tán]], [[heatmap|Bản đồ nhiệt]] |
| Giá trị theo vị trí trên tấm | [[contour|Đường mức]], [[surf|Mặt 3D]] |
| Thay đổi theo thời gian | [[line|Đường]] |
Đồ thị mô tả không thay cho biểu đồ kiểm soát hoặc kiểm định.`,
        `| To see | Chart |
| Shape of one column | [[hist|Histogram]], [[describe|Descriptive statistics]] |
| Several groups | [[box|Box]], [[violin|Violin]], [[variability|Variability]] |
| Two quantities | [[scatter|Scatter]], [[gscatter|Scatter by group]] |
| Many quantities | [[plotmatrix|Scatter matrix]], [[heatmap|Heatmap]] |
| Values by position on the panel | [[contour|Contour]], [[surf|3D surface]] |
| Change over time | [[line|Line]] |
Descriptive charts do not replace control charts or tests.`,
      ],
      theory: [
        `Hộp trải từ Q1 đến Q3, chứa 50% giá trị ở giữa. Râu kéo tới giá trị xa nhất trong khoảng 1.5 × IQR.
= IQR = Q3 − Q1
= Độ lệch chuẩn s = √[Σ(x − x̄)² / (n − 1)]
Trung bình nhạy với điểm lạ; trung vị thì không.`,
        `The box reaches from Q1 to Q3 and holds the middle 50% of the values. Whiskers reach the farthest value within 1.5 × IQR.
= IQR = Q3 − Q1
= Standard deviation s = √[Σ(x − x̄)² / (n − 1)]
The mean is sensitive to odd points; the median is not.`,
      ],
      needs: [
        `- Histogram cần từ 50 giá trị để thấy hình dạng.
- Hộp cần từ 5 giá trị mỗi nhóm; ít hơn thì vẽ từng điểm.`,
        `- A histogram needs 50 values or more to show a shape.
- A box needs 5 values or more per group; with fewer, show the points.`,
      ],
      story: ["125 số đo bề rộng mạch sau ăn mòn.", "125 line width values after etching."],
      rows: [
        ["Trung bình", "Mean", "50.517 µm", "Σx / 125"],
        ["Trung vị", "Median", "50.31 µm", ["giá trị thứ 63", "63rd value"]],
        ["Độ lệch chuẩn", "Standard deviation", "1.9174 µm", "n − 1 = 124"],
        ["Q1 – Q3", "Q1 – Q3", "49.255 – 51.665 µm", "IQR = 2.41"],
        ["Hệ số bất đối xứng", "Skewness", "0.29952", ["gần 0: đối xứng", "near 0: symmetric"]],
      ],
      lesson: [
        "Trung bình và trung vị gần nhau, độ lệch nhỏ: phân bố đối xứng, có thể dùng các phương pháp dựa trên phân bố chuẩn.",
        "Mean and median are close and the skew is small: the distribution is symmetric, so methods based on the normal distribution can be used.",
      ],
      steps: [
        `1. Tab Đồ thị 2D & 3D → chọn theo bảng ở mục 2.
2. Chọn cột, thêm cột nhóm nếu có.
3. Chuột phải để đổi trục, nhãn, màu.`,
        `1. 2D & 3D charts tab → choose from the table in section 2.
2. Choose the columns; add a group column if there is one.
3. Right-click to change axes, labels and colours.`,
      ],
      read: [
        `| Thấy | Ý nghĩa | Việc cần làm |
| Một điểm tách xa | Sai số đo hoặc sự cố | Kiểm tra lại dòng dữ liệu |
| Hai đỉnh | Hai nguồn trộn nhau | Tô màu theo máy, lô |
| Hộp lệch nhau giữa các nhóm | Có thể khác nhau | Xác nhận bằng kiểm định |`,
        `| You see | Meaning | Action |
| One point far away | Measurement error or event | Check that data row |
| Two peaks | Two sources mixed | Colour by machine or lot |
| Boxes at different heights | Possible difference | Confirm with a test |`,
      ],
      traps: [
        `- Bắt đầu trục của biểu đồ cột khác 0.
- Dùng bánh tròn cho hơn 5 phần.
- Dùng 3D khi 2D đã đủ: khó đọc giá trị hơn.`,
        `- Starting the axis of a bar chart above 0.
- Using a pie for more than 5 parts.
- Using 3D when 2D is enough: values are harder to read.`,
      ],
    },
  ];

  /* parts of the contents list; "chart", "catalog", "verify" and "about" are built by the Help window */
  const GROUPS = [
    [
      ["Bắt đầu", "Start"],
      ["start", "screen"],
    ],
    [
      ["Nền tảng", "Basics"],
      ["limits", "variation", "order", "size"],
    ],
    [["Phương pháp", "Methods"], METHODS.map((method) => method.id)],
    [
      ["Thao tác", "How to"],
      ["data", "setup", "look", "save", "projectfile", "export", "project", "ai"],
    ],
    [
      ["Tra cứu", "Reference"],
      ["chart", "choose", "catalog", "result", "terms", "moved", "keys"],
    ],
    [
      ["Hỗ trợ", "Support"],
      ["faq", "errors", "verify", "about"],
    ],
  ];
  const articleOfType = {};
  METHODS.forEach((method) => method.types.split(" ").forEach((type) => (articleOfType[type] = method.id)));
  window.SPCHelp = { PAGES, METHODS, GROUPS, articleOfType };
})();
