# File dự án `.spct`

Một file JSON, UTF-8. Mỗi dòng dữ liệu, đồ thị, mục báo cáo nằm trên một dòng, nên so được hai file bằng công cụ so văn bản.

## Nội dung

| Khoá                             | Ý nghĩa                                                                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `format`                         | Luôn là `spc-tracker-project`                                                                                                       |
| `formatVersion`                  | Phiên bản định dạng, hiện là `1`                                                                                                    |
| `appVersion`, `savedAt`, `title` | Phiên bản app, thời điểm lưu (UTC), tên dự án                                                                                       |
| `open`                           | Mã đồ thị đang mở; `null` khi chỉ có báo cáo                                                                                        |
| `data`                           | Tối đa một bảng ở phiên bản 1                                                                                                       |
| `charts`                         | Các đồ thị của bảng: `type`, `data` (mã bảng), `inputs`, `edits`, `results` (bảng kết quả lúc lưu, nếu đồ thị đã mở trong phiên đó) |
| `report`                         | `tables` (bảng dùng chung) và `items`: `title`, `language`, `source`, `table`, `results` (HTML), `image` (PNG)                      |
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

## Quy tắc

- File có `formatVersion` lớn hơn bản app đang dùng thì không mở. App mới phải mở được file cũ.
- Đổi ý nghĩa hoặc bỏ một khoá: tăng `formatVersion` và chuyển file cũ trong `core/project-file.js`.
- Cấu trúc sai thì từ chối cả file. `checksum` sai mà cấu trúc đúng thì vẫn mở và cảnh báo.
- `checksum` chỉ phát hiện hỏng, **không** chống sửa có chủ ý. Không dùng làm bằng chứng toàn vẹn dữ liệu.
- HTML trong báo cáo chỉ giữ chữ, bảng và link `https`. Không đoạn mã nào trong file được chạy.
- Không lưu API key, tên người dùng, đường dẫn trên máy.
