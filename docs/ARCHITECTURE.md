# Kiến trúc

SPC Tracker là một trang HTML dùng JavaScript thuần. `scripts/build.js` ghép toàn bộ `src/` và `vendor/` thành một file, kèm Content Security Policy chỉ cho phép đúng các script đó chạy.

## Thư mục

| Đường dẫn        | Nội dung                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/index.html` | Khung trang và **thứ tự nạp script**                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/core/`      | Phép tính: SPC, phân bố xác suất, hồi quy. Không truy cập DOM                                                                                                                                                                                                                                                                                                                                                             |
| `src/charts/`    | Định nghĩa từng loại đồ thị, đăng ký qua `Extra.add`                                                                                                                                                                                                                                                                                                                                                                      |
| `src/app/`       | Nạp dữ liệu, vẽ, menu, trợ giúp, ngôn ngữ, bố cục trang                                                                                                                                                                                                                                                                                                                                                                   |
| `src/features/`  | Báo cáo, xuất Office, trợ lý AI, dự án máy, gợi ý, nguồn tham khảo                                                                                                                                                                                                                                                                                                                                                        |
| `src/data/`      | Dữ liệu mẫu: `datasets.js` (bảng số liệu), `chart-examples.js` (đồ thị nào dùng bảng nào), `cases.js` (ví dụ theo công đoạn)                                                                                                                                                                                                                                                                                              |
| `src/styles/`    | `app.css` (giao diện), `chart.css` (khung đồ thị)                                                                                                                                                                                                                                                                                                                                                                         |
| `src/lang/`      | Từ điển Nhật, Trung, Hàn: câu tiếng Anh → bản dịch                                                                                                                                                                                                                                                                                                                                                                        |
| `types/`         | Kiểu của các tên dùng chung, chỉ dùng cho `npm run types`                                                                                                                                                                                                                                                                                                                                                                 |
| `vendor/`        | plotly.js, SheetJS và giấy phép. Không sửa                                                                                                                                                                                                                                                                                                                                                                                |
| `tests/`         | `run.js`, `options.js` (chạy mọi tuỳ chọn), `project.js` (file dự án, bảng lớn), `languages.js` (Nhật, Trung, Hàn, trang File), `windows.js` (hai cửa sổ, xoá dữ liệu, phục hồi sau lỗi), `trace.js` (nhật ký, màn hình mở đầu, bàn phím, giãn chữ), `browsers.js` (Firefox, WebKit), `baseline.json`, `options-baseline.json`, `reference.json`, `fixtures/data` (dữ liệu cố định), `fixtures/nist` (dữ liệu chuẩn NIST) |

## Luồng xử lý

1. `app/main.js` đọc file hoặc bảng dán, xác định dấu thập phân, áp dụng ghép, cột tính và bộ lọc.
2. Người dùng chọn đồ thị ở `app/menu.js`. Menu gọi `SPCApp.open(id)`.
3. `app/main.js` tạo các ô nhập theo `controls` rồi gọi `draw(t)` của đồ thị.
4. Kết quả được vẽ bằng Plotly; bảng kết quả và ghi chú hiện bên cạnh.
5. `features/sources.js` hiện phương pháp và nguồn theo mã đồ thị.

12 loại cơ bản (như `line`, `hist`, `imr`, `pareto`) được vẽ trực tiếp trong `app/main.js`. Các loại còn lại nằm trong `src/charts/`.

## Đối tượng dùng chung

Các file chia sẻ qua `window`, nên phải nạp đúng thứ tự trong `index.html`.

| Tên                                           | Tạo ở                                                          | Dùng để                                                                           |
| --------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `Core`, `Spc`, `Dist`                         | `core/`                                                        | Phép tính                                                                         |
| `Extra`                                       | `charts/registry.js`                                           | `add`, kiểu ô nhập `col`, `num`, `sel`, `text`, và `py` (ghi giá trị dạng Python) |
| `Extra.sheetKit`                              | `charts/report-machine-release.js`                             | Bố cục chung cho báo cáo một trang                                                |
| `I18N`                                        | `app/i18n.js`                                                  | Chữ giao diện                                                                     |
| `SPCApp`                                      | `app/main.js`                                                  | Mở đồ thị, nạp dữ liệu mẫu, lấy bảng dữ liệu                                      |
| `SPCUI`                                       | `app/shell.js`                                                 | Ngôn ngữ hiện tại, mở công cụ, mở Trợ giúp                                        |
| `SPCMenu`                                     | `app/menu.js`                                                  | Danh mục đồ thị theo tab (`TABS`)                                                 |
| `SPCReport`                                   | `features/report.js`                                           | Danh sách đồ thị trong báo cáo                                                    |
| `SPCDatasets`, `SPCExamples`, `SPCExampleFor` | `data/`                                                        | Bảng số liệu, ví dụ theo công đoạn, ví dụ của một đồ thị theo ngôn ngữ            |
| `SPCChartTools`                               | `app/chart-tools.js`                                           | Tab Đồ thị, menu chuột phải, hộp sửa nhỏ                                          |
| `SPCEditor`                                   | `app/chart-editor.js`                                          | Sửa màu, đường, chữ của đồ thị                                                    |
| `SPCSave`                                     | `app/chart-save.js`                                            | Lưu thay đổi, hỏi trước khi rời đồ thị                                            |
| `SPCViews`, `SPCView`                         | `app/chart-view.js`                                            | Hàng nút xem đồ thị, Esc, nút trả tên ban đầu; công cụ đang chọn                  |
| `SPCChartInfo`                                | `app/chart-info.js`                                            | Câu hỏi mà mỗi đồ thị trả lời                                                     |
| `SPCProjectFile`, `ProjectFile`               | `app/project.js`, `core/project-file.js`                       | File dự án, bản nháp                                                              |
| `SPCLog`                                      | `app/change-log.js`                                            | Nhật ký thay đổi                                                                  |
| `SPCBackground`, `ChartContext`, `ReadTable`  | `app/background.js`, `charts/context.js`, `core/read-table.js` | Tính và đọc file trong Web Worker                                                 |
| `SPCLanguage`                                 | `core/language.js`                                             | Từ điển, phông chữ theo ngôn ngữ                                                  |
| `SPCFilePage`                                 | `app/file-page.js`                                             | Trang File                                                                        |
| `SPCPoints`                                   | `app/thin-points.js`                                           | Chọn điểm cần vẽ khi có nhiều điểm                                                |
| `SPCHelp`                                     | `app/help-articles.js`                                         | Nội dung Trợ giúp; `app/help.js` hiển thị                                         |

## Đối tượng `t` trong `draw(t)`

| Thành phần                | Ý nghĩa                                           |
| ------------------------- | ------------------------------------------------- |
| `t.v`                     | Giá trị các ô nhập, theo mã trong `controls`      |
| `t.head`                  | Tên các cột                                       |
| `t.num(i)`, `t.text(i)`   | Cột `i` dạng số (ô trống là `null`) hoặc dạng chữ |
| `t.stat(en, vi, giá trị)` | Thêm một dòng vào bảng kết quả                    |
| `t.note(en, vi)`          | Thêm ghi chú                                      |
| `t.fail(en, vi)`          | Dừng và báo lý do không vẽ được                   |
| `t.fmt(x)`                | Định dạng số                                      |

`draw` trả về `title`, `traces` (chuỗi dữ liệu Plotly) và `py` (các dòng mã Python tương đương).

## Ngôn ngữ

Mã nguồn chỉ viết chữ Anh và Việt: `pair(en, vi)`, `t.stat(en, vi, …)`. Tiếng Nhật, Trung, Hàn lấy từ `src/lang/<mã>.json` theo câu tiếng Anh, qua `SPCLanguage`.

- Câu có giá trị thay đổi dùng mẫu: `"{0} of {1} lots"`. Khi dịch, `SPCLanguage` tìm mẫu khớp rồi đặt lại giá trị.
- Thêm hoặc sửa một câu tiếng Anh thì thêm câu đó vào cả ba file. `npm run lint` báo câu thiếu, sai chỗ giá trị, sai số; test Z1 báo câu nào trên màn hình chưa dịch.
- Tên cột và tên nhóm của người dùng được khai báo bằng `SPCLanguage.keep`, nên không bị dịch.
- Không đọc ngược chữ trên màn hình để quyết định xử lý. Nếu buộc phải đọc, dùng `SPCLanguage.english(text)`.
- Bài Trợ giúp, công thức, tài liệu tham khảo và dữ liệu ví dụ hiện tiếng Anh khi chọn ba ngôn ngữ này.

## Lệnh trên đồ thị

`app/chart-tools.js` không giữ trạng thái riêng. Mỗi lệnh ghi vào ô đã có ở khung trái rồi vẽ lại, nên tab Đồ thị, menu chuột phải và khung trái luôn cùng giá trị. Điểm bị loại được lưu theo dòng dữ liệu kèm lý do.

## Màn hình mở đầu và bàn phím

- `app/start.js` hiện ba câu hỏi khi chưa có dữ liệu, theo thứ tự nên làm: hệ thống đo, độ ổn định, năng lực. Chỗ đặt phụ thuộc dòng `#empty`.
- Nút đầu tiên của trang là “Tới đồ thị”. Trong ribbon, Tab đi từng nhóm, phím mũi tên đi trong nhóm (`setStops` ở `app/menu.js`).
- Chữ trong hình của Plotly được đặt theo bề rộng đã đo lúc vẽ, nên giãn chữ bằng CSS của người dùng có thể làm chữ trong hình lệch. Các số đó có đủ trong bảng kết quả.

## Lưu thay đổi

`app/chart-save.js` so trạng thái hiện tại (các ô ở tab Thiết lập và Định dạng, sửa đổi trên đồ thị, bảng ví dụ) với trạng thái lúc mở hoặc lúc lưu gần nhất. Khoá lưu là mã đồ thị và dấu vân tay của bảng dữ liệu; nội dung nằm ở `localStorage "spc-saved"`, không chứa số đo của người dùng. Nhiều cửa sổ dùng chung chỗ này: mỗi lần ghi, `change()` đọc lại bản mới nhất rồi chỉ sửa phần của mình; cùng một đồ thị được lưu ở hai nơi thì hỏi. Nơi duy nhất trong trình duyệt có số đo là bản nháp (mục dưới).

- Lệnh nào thay đồ thị hoặc dữ liệu phải đi qua `SPCSave.guard(action)`.
- Giá trị do phần mềm tự điền đặt trong `SPCSave.preset(action)` để không bị coi là thay đổi.
- Thay đổi theo sau một lệnh mở đồ thị đặt trong `SPCSave.then(change)`.

## Hoàn tác và phần đã ẩn

- `app/chart-save.js` giữ danh sách trạng thái của đồ thị đang mở cho Hoàn tác, Làm lại. Mở đồ thị hoặc dữ liệu khác thì danh sách bắt đầu lại.
- Phần đã ẩn nằm trong `SPCEditor` với khoá `#title`, `#x`, `#y`, `#limits`, `#lines`, `#notes`. Kết quả tính không phụ thuộc phần này.
- `SPCChartInfo.title(type, text)` đổi tiêu đề tính sẵn sang chữ hiển thị; `SPCEditor.sourceTitle()` là chữ gốc, dùng để so baseline.

## File dự án và bản nháp

- `core/project-file.js` ghi, đọc, kiểm cấu trúc file `.spct`; không truy cập DOM. Định dạng ở [PROJECT-FILE.md](PROJECT-FILE.md).
- `app/project.js` gom trạng thái (`SPCApp.projectData`, `SPCSave.chartsOfTable`, `SPCReport`), ghi file, mở file, so kết quả cũ với kết quả mới.
- Thao tác mới làm đổi dữ liệu phải ghi thành một bước trong `dataset.steps` và dựng lại được trong `SPCApp.loadProjectData`; nếu không, mở dự án sẽ thiếu bước đó.
- `app/change-log.js` (`SPCLog`) ghi nhật ký: sau mỗi lần vẽ, so bước chuẩn bị dữ liệu với lần trước; khi lưu đồ thị, so trạng thái trước và sau (sự kiện `spc:saved`). Dữ liệu ví dụ không được ghi. Khi mở dự án, `pause()` và `resume(log)` giữ cho việc nạp không bị coi là thay đổi.
- Bản nháp nằm trong IndexedDB `spc-tracker-drafts`: bảng `tables` (số đo và báo cáo, chỉ ghi khi đổi) và `drafts` (phần còn lại). Mỗi tab giữ một Web Lock, nên bản nháp của tab đang mở không hiện ở tab khác.

## Bảng lớn

- Từ 20.000 dòng, `app/background.js` chạy `draw(t)` trong Web Worker. Worker nạp chính các script trong file HTML, nên kết quả giống khi tính trong trang; test X1 so từng đồ thị. `charts/context.js` tạo `t` cho cả hai nơi, vì vậy `draw(t)` không được dùng DOM.
- 12 loại cơ bản vẫn tính trong trang.
- `core/read-table.js` đọc CSV và Excel, cũng trong worker.
- `app/thin-points.js` bọc `Plotly.react`: trên 10.000 điểm thì chọn điểm cần vẽ, phóng to thì chọn lại. Chỉ số điểm trên hình khác chỉ số dòng, nên dùng `SPCApp.rowOfPoint` hoặc `SPCPoints.original`.
- Code cần kết quả vừa vẽ thì chờ `SPCApp.whenDrawn()`.

## Định dạng

`app/chart-look.js` chứa toàn bộ tuỳ chọn định dạng và cách áp dụng; phần vẽ dùng thuộc tính có sẵn của plotly.js.

- Định dạng của một ghi chú hoặc đường tham chiếu viết trong ngoặc nhọn ở cuối dòng: `8; 54; Thay cuộn {size=18 color=#c62828 bold}`. Đọc, ghi bằng `SPCLook.readStyle`, `SPCLook.writeStyle`.
- Định dạng của tiêu đề, trục, chú giải, đường giới hạn nằm trong `SPCEditor` với khoá `@phần.tên`, ví dụ `@y.step`. Ô nhập ở tab Định dạng được tạo từ `SPCLook.GROUPS`: thêm một dòng ở đó là có ô mới.
- Chuỗi `all` là định dạng chung; chuỗi riêng được ưu tiên.

## Hiển thị số

Mọi số trong kết quả đi qua `context.fmt` (trong `main.js`; file khác dùng `SPCApp.number`). Mặc định 5 chữ số có nghĩa; giá trị cùng mức với một cột dữ liệu ít dao động thì có thêm chữ số theo độ lệch chuẩn của cột. Không dùng `toPrecision` riêng cho số đo.

## Icon đồ thị

`app/chart-icons.js` chứa icon theo mã đồ thị, trên lưới 36 × 28 như ghi ở đầu file. Thêm đồ thị thì thêm một hình ở đó; test C13 báo lỗi nếu thiếu hoặc quá giống hình đã có.

- Một hình chính phủ gần hết lưới. Chỉ vẽ trục khi trục là một phần của đồ thị.
- Màu theo vai trò: đậm (khung, trục), xanh (dữ liệu), cam (nhóm thứ hai hoặc kết quả), xám (tham chiếu), đỏ (chỉ cho điểm vi phạm).
- Họ đồ thị dùng chung dấu hiệu: `formula` (chữ f) cho đồ thị của hàm số, `report` (tờ giấy) cho báo cáo.

## Tìm kiếm

`app/search.js` đọc nút, ô nhập, menu đang có trên màn hình và các mục của Trợ giúp, nên không cần khai báo lệnh mới. Từ đồng nghĩa nằm trong `ALSO`. Kết quả chỉ dẫn tới nơi cần tìm, không tự chạy lệnh.

## Độ chính xác

Phép tính là mã của dự án, vì plotly.js và SheetJS không có hàm thống kê. `scripts/reference.py` tính cùng dữ liệu bằng SciPy, statsmodels và ghi `tests/reference.json`; test R1, R2 so ở mỗi lần chạy. Hai thư viện đó chỉ dùng khi phát triển, không nằm trong sản phẩm.

- `core/linear.js`: hồi quy bằng phân rã QR (Householder) kèm một bước tinh chỉnh nghiệm, và trung bình, tổng bình phương có bù sai số làm tròn. Mọi hồi quy tuyến tính dùng chung `Linear.solve`; không tự giải phương trình chuẩn ở nơi khác.
- `tests/fixtures/nist/`: 27 bộ dữ liệu NIST StRD (<https://www.itl.nist.gov/div898/strd/>), đọc bằng `scripts/nist.js`.
- `app/validation.js`: bộ kiểm chạy trong Trợ giúp > Kiểm tra độ chính xác. Test R1, R2, R4 dùng cùng hàm so sánh này, nên người dùng và CI kiểm cùng một tiêu chuẩn. `scripts/build.js` đưa `tests/reference.json` và dữ liệu NIST vào `data/validation-cases.js` lúc build; file đó không có trong `src/`.
- `tests/options.js`: đổi lần lượt từng ô tuỳ chọn, đổi dữ liệu và chạy kịch bản riêng; test O1 so mã băm với `tests/options-baseline.json`. Thêm một lựa chọn cần tham số đi kèm thì thêm kịch bản vào `SCENARIOS`.
- `scripts/mutate.js` (`npm run mutation`): cố ý làm sai từng công thức rồi đếm số lỗi bị test phát hiện. Không nằm trong `npm test`.

## Kiểm tra mã và thư viện

- `npm run lint`: Prettier, ESLint, `scripts/check.js`. Tên dùng chung qua `window` là danh sách đóng ở `scripts/global-names.json`.
- `npm run types`: TypeScript đọc JSDoc của `src/core/`. Chưa bao gồm `charts/` và `app/`.
- `npm run libraries`: file trong `vendor/` đúng mã SHA-256 đã ghi, và npm registry không có cảnh báo cho phiên bản đang dùng. CI chạy ở mỗi lần push và mỗi thứ Hai.
- Nâng plotly.js: thay file trong `vendor/`, tên trong `index.html`, dòng trong `THIRD-PARTY-NOTICES.md`; chạy `scripts/licences.js`; so ảnh mọi đồ thị giữa hai bản, vì test chỉ so dữ liệu gửi cho Plotly chứ không so hình Plotly vẽ ra.

## Trợ giúp

Tên nút và tên ô viết trong dấu ‹ ›; test G9 kiểm tra tên đó có trên màn hình.

Mỗi bài phương pháp có 9 mục cố định. Các đồ thị trong `types` dùng chung bài đó; nút ? của đồ thị hiện ô nhập của đồ thị, rồi đến bài. Số trong `rows` phải khớp kết quả của ví dụ: test G8 kiểm tra.

## Kích thước màn hình

`app/shell.js` tính hệ số phóng `--f` theo cửa sổ và đặt cỡ chữ gốc. Khi build, px trong `app.css` được đổi thành rem nên giao diện phóng theo. Đồ thị được vẽ ở kích thước thường rồi phóng bằng CSS transform, nên ảnh xuất không phụ thuộc màn hình.

Dưới 1000 px, khung thiết lập chuyển thành ngăn kéo.
