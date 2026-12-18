# Spec: Ứng dụng quản lý thư viện câu lạc bộ đọc sách

Người duyệt: Duy · Trạng thái: đã duyệt

## User story

- Là chị Ngọc (phụ trách thư viện câu lạc bộ Đọc sách), mình muốn quản lý xem danh sách sách, mượn, trả, kiểm tra phiếu quá hạn theo đúng quy định và tìm nhanh sách theo tên hoặc tác giả (kể cả gõ không dấu, chữ thường), để không phải dò sổ tay từng dòng và trả lời ngay cho các bạn còn hay hết bản.

## Các cách đã cân nhắc cho phần mở (tìm sách)

- **Cách 1 (chọn):** Thêm một lệnh `search <từ khóa>` tìm chuỗi con không phân biệt hoa thường và không dấu (bao gồm `đ`/`d`) trong cả `name` và `author`, ghép nhiều từ khóa bằng dấu cách, giữ nguyên thứ tự trong `books.json` và dùng chung định dạng dòng của `books`. Đáp ứng đúng yêu cầu của chị Ngọc ("gõ một chữ là ra", "gõ không dấu, gõ chữ thường", thấy luôn số bản còn, không cần phân trang).
- **Cách 2 (bỏ qua):** Tách hai lệnh `search-name` và `search-author` hoặc thêm cờ `--author`. Dư thừa vì chị Ngọc chỉ muốn gõ một chữ là ra, dữ liệu chỉ có vài chục cuốn.
- **Cách 3 (bỏ qua):** Tìm kiếm phân trang hoặc sắp xếp theo độ khớp. Chị Ngọc đã xác nhận thư viện ít sách, không cần phân trang hay sắp xếp cầu kỳ.

## Tiêu chí chấp nhận

1. Danh sách sách hiển thị theo thứ tự dữ liệu kèm số bản còn: `node scripts/try.js books` → `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2`, `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, `S08 | Toán rời rạc | Bùi Thanh Tâm | còn 1/2` → mã thoát 0.
2. Mượn sách hợp lệ (BD05 có phiếu PM008 hạn đúng hôm nay chưa quá hạn): `node scripts/try.js borrow S03 BD05` → `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` → mã thoát 0.
3. Mượn sách xong số bản còn của sách giảm 1: `node scripts/try.js borrow S03 BD05 + books` → `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 1/3` → mã thoát 0.
4. Mượn sách với mã viết thường vẫn hợp lệ và in mã viết hoa: `node scripts/try.js borrow s03 bd05` → `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` → mã thoát 0.
5. Mượn sách thiếu tham số: `node scripts/try.js borrow S01` → `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` → mã thoát 1.
6. Mượn sách không tồn tại, câu lỗi in lại đúng chữ người dùng gõ: `node scripts/try.js borrow s99 BD01` → `Không có sách s99` → mã thoát 1.
7. Mượn sách cho bạn đọc không tồn tại: `node scripts/try.js borrow S01 BD09` → `Không có bạn đọc BD09` → mã thoát 1.
8. Thứ tự kiểm lỗi khi vừa không có sách vừa không có bạn đọc thì báo lỗi sách trước: `node scripts/try.js borrow S99 BD09` → `Không có sách S99` → mã thoát 1.
9. Bạn đọc có phiếu quá hạn không được mượn thêm: `node scripts/try.js borrow S05 BD04` → `BD04 có sách quá hạn, cần trả trước khi mượn` → mã thoát 1.
10. Thứ tự kiểm lỗi khi bạn đọc quá hạn mượn sách hết bản thì báo quá hạn trước: `node scripts/try.js borrow S02 BD04` → `BD04 có sách quá hạn, cần trả trước khi mượn` → mã thoát 1.
11. Bạn đọc đang giữ 3 cuốn chưa trả không được mượn thêm: `node scripts/try.js borrow S03 BD03` → `BD03 đang mượn 3 cuốn, không mượn thêm được` → mã thoát 1.
12. Sách đã hết bản không cho mượn: `node scripts/try.js borrow S02 BD05` → `Sách S02 đã hết bản` → mã thoát 1.
13. Khi mượn báo lỗi thì dữ liệu giữ nguyên: `node scripts/try.js borrow S02 BD05 + books` → `Sách S02 đã hết bản`, `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1` → mã thoát 0.
14. Trả sách đúng hạn (kể cả mã viết thường): `node scripts/try.js return pm004` → `Đã trả phiếu PM004: S03 của BD03` → mã thoát 0.
15. Trả sách trễ hạn kèm số ngày trễ: `node scripts/try.js return PM003` → `Đã trả phiếu PM003: S04 của BD04 (trễ 8 ngày)` → mã thoát 0.
16. Trả phiếu thiếu tham số: `node scripts/try.js return` → `Cách dùng: node src/app.js return <mã phiếu>` → mã thoát 1.
17. Trả phiếu không tồn tại: `node scripts/try.js return PM999` → `Không có phiếu PM999` → mã thoát 1.
18. Trả phiếu đã trả trước đó: `node scripts/try.js return PM001` → `Phiếu PM001 đã trả ngày 02/12/2026` → mã thoát 1.
19. Liệt kê phiếu quá hạn theo hạn sớm trước: `node scripts/try.js overdue` → `PM003 | S04 | BD04 | hạn 10/12/2026 | trễ 8 ngày`, `PM009 | S07 | BD02 | hạn 15/12/2026 | trễ 3 ngày` → mã thoát 0.
20. Trả hết phiếu quá hạn thì báo không còn: `node scripts/try.js return PM003 + return PM009 + overdue` → `Không có phiếu quá hạn` → mã thoát 0.
21. Tìm sách theo tên không dấu chữ thường: `node scripts/try.js search mang` → `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3` → mã thoát 0.
22. Tìm sách theo tác giả không dấu chữ thường: `node scripts/try.js search hung` → `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2` → mã thoát 0.
23. Tìm sách nhiều từ có chữ d khớp với chữ đ và hiển thị cả sách hết bản: `node scripts/try.js search du lieu` → `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, `S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2` → mã thoát 0.
24. Tìm sách không có kết quả phù hợp: `node scripts/try.js search python` → `Không tìm thấy sách phù hợp` → mã thoát 0.
25. Tìm sách thiếu từ khóa: `node scripts/try.js search` → `Cách dùng: node src/app.js search <từ khóa>` → mã thoát 1.

## Ngoài phạm vi

- Không làm lệnh thêm, sửa, xóa đầu sách hoặc bạn đọc (chị Ngọc tự sửa tệp JSON theo tin nhắn thêm).
- Không phân trang, không sắp xếp theo độ khớp, không tìm kiếm mờ (sai chính tả) hay biểu thức chính quy trong lệnh tìm sách.
- Không gia hạn phiếu mượn, không tính tiền phạt trễ hạn, không gửi thông báo hay tạo giao diện web.
- Không hỗ trợ cờ lọc nâng cao như lọc riêng tác giả hoặc lọc chỉ sách còn bản.
