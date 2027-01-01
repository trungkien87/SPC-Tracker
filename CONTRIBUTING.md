# Đóng góp cho SPC Tracker

## Trước khi bắt đầu

Dự án chưa chọn giấy phép mã nguồn mở (xem [README](README.md#bản-quyền)). Hãy mở issue và chờ nhóm tác giả đồng ý trước khi viết mã. Điều kiện sử dụng phần đóng góp sẽ được thống nhất trong issue đó.

Khi báo lỗi, hãy ghi: phiên bản (Trợ giúp → Giới thiệu), trình duyệt, loại đồ thị, các bước thực hiện, kết quả mong đợi và kết quả thực tế. Không gửi dữ liệu thật của công ty hoặc khách hàng; hãy dùng dữ liệu mẫu tái hiện được lỗi.

## Quy trình

1. Tạo nhánh từ nhánh mặc định, mỗi nhánh một mục đích.
2. Sửa trong `src/`. Không sửa trực tiếp `dist/`.
3. Đặt tên hàm, biến và viết comment bằng tiếng Anh, nói rõ việc nó làm. `npm run lint` báo lỗi khi comment có dấu tiếng Việt hoặc tên hàm chỉ 1–2 ký tự.
4. Chạy `npm run format`, `npm run lint`, `npm test`.
5. Làm các mục thủ công phù hợp trong [checklist](docs/TEST-CHECKLIST.md).
6. Mở pull request và điền mẫu có sẵn. `dist/` chỉ được commit khi phát hành.

## Quy tắc mã

- JavaScript thuần, không framework, không tải gì từ mạng.
- `src/core/` chỉ chứa phép tính, không truy cập DOM.
- Mọi chữ trên giao diện có đủ hai ngôn ngữ, theo thứ tự `[English, Tiếng Việt]` trong định nghĩa đồ thị.
- Công thức mới cần nguồn tham khảo (tiêu chuẩn, NIST, bài báo) và một ví dụ đã đối chiếu kết quả.
- UCL/LCL/CL dùng màu xám `#404040`. Màu đỏ chỉ dành cho điểm bất thường và giới hạn kỹ thuật.
- Một phần mã được khôi phục từ bản nén nên còn tên biến ngắn. Khi sửa hàm nào, hãy đặt lại tên biến có nghĩa trong hàm đó; tránh đổi tên hàng loạt cùng lúc với sửa logic.

## Thêm một loại đồ thị

1. **Đăng ký** trong một file ở `src/charts/`:

   ```js
   Extra.add("myrange", {
     group: "dist",
     name: ["Data range", "Khoảng dữ liệu"],
     fn: "range / min max",
     controls: [col("c", "Data column", "Cột dữ liệu")],
     draw(t) {
       const x = t.num(t.v.c).filter((v) => v !== null);
       if (x.length < 2) t.fail("At least 2 numbers are needed.", "Cần ít nhất 2 số.");
       const range = Math.max(...x) - Math.min(...x);
       t.stat("Range", "Khoảng", t.fmt(range));
       return {
         title: t.head[t.v.c],
         traces: [{ type: "box", y: x, name: t.head[t.v.c] }],
         py: [`plt.boxplot(${Extra.py(x)})`],
       };
     },
   });
   ```

   File mới phải được thêm vào `src/index.html`, sau `charts/registry.js`.

2. **Đặt vào menu:** thêm mã vào đúng một nhóm trong `TABS` ở `src/app/menu.js`.
3. **Thêm ví dụ** cho mã đó ở `src/data/chart-examples.js`, dùng một bảng có sẵn trong `src/data/datasets.js` nếu được. Dữ liệu lấy từ sản xuất FPC/PCB, có đơn vị. Thêm mã vào bài tương ứng (`types`) ở `src/app/help-articles.js`.
4. **Thêm phương pháp và nguồn** ở `src/features/sources.js`.
5. Chạy `npm run baseline`. Trong `git diff tests/baseline.json` chỉ được có đồ thị mới.
6. Chạy `npm test`.

## Phát hành

1. Tăng `version` trong `package.json`, cập nhật `CHANGELOG.md`.
2. Chạy `npm test` và toàn bộ mục thủ công.
3. Commit cả `dist/spc-tracker.html`, rồi gắn tag `v<phiên bản>`.
