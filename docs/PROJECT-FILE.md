# File dự án `.spct`

Một file JSON, UTF-8. Mỗi dòng dữ liệu, đồ thị, mục báo cáo nằm trên một dòng, nên so được hai file bằng công cụ so văn bản.

## Nội dung

| Khoá                             | Ý nghĩa                                                                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `format`                         | Luôn là `spc-tracker-project`                                                                                                       |
| `formatVersion`                  | `1`; là `2` khi báo cáo có mục tiếng Nhật, Trung hoặc Hàn, vì app 0.6.0 không đọc được                                              |
| `appVersion`, `savedAt`, `title` | Phiên bản app, thời điểm lưu (UTC), tên dự án                                                                                       |
| `open`                           | Mã đồ thị đang mở; `null` khi chỉ có báo cáo                                                                                        |
| `data`                           | Tối đa một bảng                                                                                                                     |
| `charts`                         | Các đồ thị của bảng: `type`, `data` (mã bảng), `inputs`, `edits`, `results` (bảng kết quả lúc lưu, nếu đồ thị đã mở trong phiên đó) |
| `report`                         | `tables` (bảng dùng chung) và `items`: `title`, `language`, `source`, `table`, `results` (HTML), `image` (PNG)                      |
| `log`                            | Nhật ký thay đổi, từ 0.8.0; không có khi chưa có thay đổi nào. Xem dưới                                                             |
| `checksum`                       | Mã kiểm của phần còn lại                                                                                                            |

### `data[0]`

| Khoá                        | Ý nghĩa                                                                       |
| --------------------------- | ----------------------------------------------------------------------------- |
| `source.name`               | Tên file hoặc nguồn                                                           |
| `before`, `columns`, `rows` | Dòng phía trên tên cột, tên cột (`null` nếu không có), số đo như lúc đọc      |
| `steps.decimal`             | `auto`, `dot`, `comma`                                                        |
| `steps.headerRow`           | `auto` hoặc số thứ tự dòng                                                    |
| `steps.columns`             | Cột thêm, theo thứ tự: `formula` (công thức) hoặc `correction` (các ô đã sửa) |
| `steps.filter`              | `column`, `condition`, `value`; `null` nếu không lọc                          |
| `steps.leftOut`             | Điểm đã loại: `row`, `column`, `reason`. Vị trí đếm từ 0                      |

Khi ghép hai file, `rows` là bảng đã ghép.

### `log[]`

| Khoá                      | Ý nghĩa                                                                                                                          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `at`                      | Thời điểm, UTC, ISO 8601                                                                                                         |
| `by`                      | Tên người dùng tự gõ ở trang Tệp; rỗng nếu không gõ. App không tự lấy tên từ máy                                                 |
| `kind`                    | `data` (số liệu), `setup` (thiết lập), `format` (định dạng), `file` (lưu, hoặc file bị đổi ngoài app), `cut` (đã bỏ bớt dòng cũ) |
| `chart`                   | Mã đồ thị; `null` khi là số liệu hoặc file                                                                                       |
| `item`, `before`, `after` | Mục đổi, giá trị trước và sau, tối đa 300 ký tự                                                                                  |
| `reason`                  | Lý do, tối đa 1.000 ký tự                                                                                                        |

Tối đa 5.000 dòng. Khi vượt, app giữ dòng đầu và ghi một dòng `cut` ở chỗ đã bỏ. Nhật ký ghi bằng ngôn ngữ giao diện lúc đó. Bản app 0.6.0–0.7.1 mở được file có `log` nhưng bỏ `log` khi lưu lại.

## Quy tắc

- File có `formatVersion` lớn hơn bản app đang dùng thì không mở. App mới phải mở được file cũ.
- Đổi ý nghĩa hoặc bỏ một khoá: tăng `formatVersion` và chuyển file cũ trong `core/project-file.js`.
- Cấu trúc sai thì từ chối cả file. `checksum` sai mà cấu trúc đúng thì vẫn mở và cảnh báo.
- `checksum` chỉ phát hiện hỏng, **không** chống sửa có chủ ý. Không dùng làm bằng chứng toàn vẹn dữ liệu. Nhật ký cũng vậy: ai sửa được file thì sửa được nhật ký, nên nó không thay cho audit trail có kiểm soát truy cập và chữ ký điện tử (ví dụ 21 CFR Part 11).
- HTML trong báo cáo chỉ giữ chữ, bảng và link `https`. Không đoạn mã nào trong file được chạy.
- Không lưu API key, đường dẫn trên máy. Không tự lưu tên người dùng; chỉ lưu tên do người dùng gõ cho nhật ký.
