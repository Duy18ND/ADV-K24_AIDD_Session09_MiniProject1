# Quy ước repo `library`

## Lệnh
- `npm test`: chạy bộ test hợp đồng gốc trong `test/contract.test.js` trên bản sao dữ liệu.
- `node scripts/try.js books`: chạy thử lệnh xem danh sách sách trên bản sao `data/` với ngày `2026-12-18`.
- `node scripts/try.js borrow <mã sách> <mã bạn đọc>`: chạy thử lệnh mượn sách, không đổi dữ liệu thật.
- `node scripts/try.js return <mã phiếu>`: chạy thử lệnh trả sách.
- `node scripts/try.js overdue`: chạy thử lệnh liệt kê phiếu quá hạn.
- `node scripts/try.js search <từ khóa>`: chạy thử lệnh tìm sách theo tên hoặc tác giả (không dấu, chữ thường).
- `node src/app.js <lệnh> [tham số]`: chạy trực tiếp ứng dụng CLI (dùng `APP_DATA` và `TODAY` nếu đặt).

## Cấu trúc thư mục
- `src/app.js`: điểm vào CLI, hàm `run(params)` và mảng `USAGE`.
- `src/store.js`: cung cấp `readData` và `writeData` đọc ghi JSON theo `APP_DATA` (mặc định `data/`).
- `src/dates.js`: cung cấp `today`, `addDays`, `daysBetween`, `formatDate`, `isDate`, `weekday`.
- `data/`: dữ liệu thật của thư viện (`books.json`, `readers.json`, `loans.json`).
- `docs/contract.md`: hợp đồng 4 lệnh cố định, câu in ra, câu lỗi và mã thoát.
- `scripts/try.js`: script chạy thử lệnh trên bản sao dữ liệu tạm.
- `test/contract.test.js`: bộ 18 ca test hợp đồng cố định.

## Quy ước code
- Dùng Node.js thuần, CommonJS (`require` / `module.exports`), không cài thêm gói ngoài.
- Mọi thao tác đọc, ghi dữ liệu phải đi qua `readData` và `writeData` trong `src/store.js`.
- Ngày hiện tại phải lấy qua `today()` trong `src/dates.js`, không gọi `new Date()` trực tiếp.
- Câu in ra thành công, câu báo lỗi, thứ tự kiểm lỗi và mã thoát phải khớp từng chữ với `docs/contract.md`.
- Thành công trả `{ code: 0, lines }` (in ra `console.log`); lỗi trả `{ code: 1, errors }` (in ra `console.error`, không đổi dữ liệu).
- Mã sách, mã bạn đọc, mã phiếu gõ vào bỏ khoảng trắng hai đầu và không phân biệt hoa thường; câu lỗi "Không có ..." giữ đúng chữ người dùng gõ (đã trim).

## Không được làm
- Không sửa tay bất kỳ tệp nào trong `data/` (mọi thử nghiệm ghi dữ liệu phải qua `node scripts/try.js`).
- Không sửa `test/contract.test.js`, `docs/contract.md`, `scripts/try.js` và `package.json`.
- Không cài gói npm (`npm install`), không thêm `node_modules/`.
- Không tự chạy `git add`, `git commit` hay sửa lịch sử git.
- Không sửa spec đã duyệt khi đang lập plan hoặc triển khai task.
