# Changelog

Phiên bản theo [Semantic Versioning](https://semver.org/lang/vi/). Số phiên bản nằm ở `package.json`.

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
