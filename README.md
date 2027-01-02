# SPC Tracker

Phần mềm phân tích thống kê và kiểm soát chất lượng (SPC, Cp/Cpk, MSA, DOE, độ tin cậy), gồm 181 loại đồ thị. Chạy trong trình duyệt từ **một file HTML**, không cần cài đặt hoặc kết nối mạng. Dữ liệu không rời khỏi máy.

_Statistical analysis and quality control in a single offline HTML file. Interface in Vietnamese and English._

## Sử dụng

Tải [`dist/spc-tracker.html`](dist/spc-tracker.html) và mở bằng Chrome, Edge, Firefox hoặc Safari. Hướng dẫn nằm trong nút **Trợ giúp**.

## Phát triển

Cần Node.js 20 trở lên.

```bash
npm ci
```

```bash
npx playwright install chromium
```

```bash
npm test
```

| Lệnh                    | Tác dụng                                                                  |
| ----------------------- | ------------------------------------------------------------------------- |
| `npm run build`         | Tạo `dist/spc-tracker.html` từ `src/` và `vendor/`                        |
| `npm test`              | Build rồi chạy kiểm tra tự động (khoảng 4 phút)                           |
| `npm run test:browsers` | Nhóm kiểm tra chính trên Firefox và WebKit                                |
| `npm run lint`          | Kiểm tra định dạng, cú pháp, file chưa được nạp, tên và comment tiếng Anh |
| `npm run format`        | Định dạng lại mã                                                          |

Tài liệu:

- [CONTRIBUTING.md](CONTRIBUTING.md): quy trình đóng góp, cách thêm đồ thị
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): cấu trúc mã và luồng xử lý
- [docs/PROJECT-FILE.md](docs/PROJECT-FILE.md): định dạng file dự án `.spct`
- [docs/TEST-CHECKLIST.md](docs/TEST-CHECKLIST.md): các điểm kiểm tra sau mỗi lần sửa
- [CHANGELOG.md](CHANGELOG.md): thay đổi theo phiên bản

## Bản quyền

© 2026 SPC Tracker authors. All rights reserved.

Mã nguồn được công bố để đọc và trao đổi.

Thư viện sử dụng: plotly.js 2.35.2 (MIT) và SheetJS Community Edition 0.20.3 (Apache-2.0). Xem [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) và thư mục `vendor/`.
