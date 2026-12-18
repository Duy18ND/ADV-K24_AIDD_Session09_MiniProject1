# Plan: Triển khai ứng dụng quản lý thư viện sách

**Spec:** `docs/specs/library.md`

### Task 1: Thêm lệnh `books` và hàm định dạng dòng sách

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `readData` từ `src/store.js`, `USAGE` có sẵn trong `src/app.js`.
- Produces: `normalizeCode`, `availableCopies`, `formatBookLine`, `cmdBooks` trong `src/app.js`.

**Steps:**
1. Import `readData`, `writeData` từ `./store` và `today`, `addDays`, `daysBetween`, `formatDate` từ `./dates` ở đầu `src/app.js`.
2. Viết hàm `normalizeCode(raw)` trả về `String(raw || '').trim().toUpperCase()`.
3. Viết hàm `availableCopies(book, loans)` trả về `book.copies` trừ số phiếu trong `loans` có `loan.book === book.code && loan.return_date === null`.
4. Viết hàm `formatBookLine(book, loans)` trả về `<code> | <name> | <author> | còn <còn>/<copies>`.
5. Viết hàm `cmdBooks()` đọc `books` và `loans`, trả `{ code: 0, lines: books.map(b => formatBookLine(b, loans)) }`.
6. Trong `run(params)`, đọc `const [command, ...args] = params;`, điều hướng `command === 'books'` sang `cmdBooks()`.
7. Dừng lại để người dùng đọc `git diff` và kiểm tra, không chạy `git commit`.

**Checks:**
- Run: `node scripts/try.js books`
  Expected: `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2`, `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, `S08 | Toán rời rạc | Bùi Thanh Tâm | còn 1/2` và `mã thoát 0`.
- Run: `npm test`
  Expected: `pass 3` (2 ca cách dùng và 1 ca `books`), `fail 15`.

### Task 2: Thêm lệnh `borrow` cơ bản (kiểm tra đầu vào và tạo phiếu)

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `Task 1` (`normalizeCode`), `readData`, `writeData` từ `src/store.js`, `today`, `addDays`, `formatDate` từ `src/dates.js`.
- Produces: `nextLoanCode`, `cmdBorrow` trong `src/app.js`.

**Steps:**
1. Viết hàm `nextLoanCode(loans)` tìm số lớn nhất trong các mã `PMxxx` đang có, cộng 1 và đệm đủ 3 chữ số (`PM009` -> `PM010`).
2. Viết hàm `cmdBorrow(args)` lấy `rawBook = String(args[0] || '').trim()` và `rawReader = String(args[1] || '').trim()`.
3. Nếu thiếu `rawBook` hoặc `rawReader`, trả `{ code: 1, errors: ['Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>'] }`.
4. Đọc `books`, `readers`, `loans`. Tìm sách theo `normalizeCode(rawBook)`; không thấy thì trả `{ code: 1, errors: [\`Không có sách ${rawBook}\`] }`.
5. Tìm bạn đọc theo `normalizeCode(rawReader)`; không thấy thì trả `{ code: 1, errors: [\`Không có bạn đọc ${rawReader}\`] }`.
6. Tạo phiếu mới `{ code: nextLoanCode(loans), book: book.code, reader: reader.code, borrow_date: now, due_date: addDays(now, 14), return_date: null }`, ghi lại qua `writeData('loans', loans)`, trả `{ code: 0, lines: [\`Đã tạo phiếu ${code}: ${book.code} cho ${reader.code}, hạn trả ${formatDate(dueDate)}\`] }`.
7. Điều hướng `command === 'borrow'` sang `cmdBorrow(args)` trong `run(params)`.
8. Dừng lại để người dùng đọc `git diff` và kiểm tra, không chạy `git commit`.

**Checks:**
- Run: `node scripts/try.js borrow S03 BD05`
  Expected: `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và `mã thoát 0`.
- Run: `node scripts/try.js borrow S03 BD05 + books`
  Expected: `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 1/3` và `mã thoát 0`.
- Run: `node scripts/try.js borrow s03 bd05`
  Expected: `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và `mã thoát 0`.
- Run: `node scripts/try.js borrow S01`
  Expected: `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` và `mã thoát 1`.
- Run: `node scripts/try.js borrow s99 BD01`
  Expected: `Không có sách s99` và `mã thoát 1`.
- Run: `node scripts/try.js borrow S01 BD09`
  Expected: `Không có bạn đọc BD09` và `mã thoát 1`.
- Run: `node scripts/try.js borrow S99 BD09`
  Expected: `Không có sách S99` và `mã thoát 1`.
- Run: `npm test`
  Expected: `pass 8`, `fail 10`.

### Task 3: Bổ sung ba quy định nghiệp vụ khi mượn sách

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `Task 1` (`availableCopies`), `Task 2` (`cmdBorrow`), `today` từ `src/dates.js`.
- Produces: `validateBorrowRules` trong `src/app.js`.

**Steps:**
1. Viết hàm `validateBorrowRules(book, reader, loans, now)` kiểm tra đúng thứ tự:
   - Nếu bạn đọc có phiếu chưa trả với `due_date < now`, trả `\`${reader.code} có sách quá hạn, cần trả trước khi mượn\``.
   - Nếu bạn đọc đang có `>= 3` phiếu chưa trả, trả `\`${reader.code} đang mượn 3 cuốn, không mượn thêm được\``.
   - Nếu `availableCopies(book, loans) <= 0`, trả `\`Sách ${book.code} đã hết bản\``.
   - Ngược lại trả `null`.
2. Gọi `validateBorrowRules` trong `cmdBorrow` sau khi đã tìm thấy sách và bạn đọc, trước khi ghi phiếu mới; nếu có chuỗi lỗi thì trả `{ code: 1, errors: [ruleError] }`.
3. Dừng lại để người dùng đọc `git diff` và kiểm tra, không chạy `git commit`.

**Checks:**
- Run: `node scripts/try.js borrow S05 BD04`
  Expected: `BD04 có sách quá hạn, cần trả trước khi mượn` và `mã thoát 1`.
- Run: `node scripts/try.js borrow S02 BD04`
  Expected: `BD04 có sách quá hạn, cần trả trước khi mượn` và `mã thoát 1`.
- Run: `node scripts/try.js borrow S03 BD03`
  Expected: `BD03 đang mượn 3 cuốn, không mượn thêm được` và `mã thoát 1`.
- Run: `node scripts/try.js borrow S02 BD05`
  Expected: `Sách S02 đã hết bản` và `mã thoát 1`.
- Run: `node scripts/try.js borrow S02 BD05 + books`
  Expected: `Sách S02 đã hết bản`, `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1` và `mã thoát 0`.
- Run: `npm test`
  Expected: `pass 12`, `fail 6`.

### Task 4: Thêm lệnh `return` trả sách

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `Task 1` (`normalizeCode`), `readData`, `writeData` từ `src/store.js`, `today`, `daysBetween`, `formatDate` từ `src/dates.js`.
- Produces: `cmdReturn` trong `src/app.js`.

**Steps:**
1. Viết hàm `cmdReturn(args)` lấy `rawCode = String(args[0] || '').trim()`.
2. Nếu thiếu `rawCode`, trả `{ code: 1, errors: ['Cách dùng: node src/app.js return <mã phiếu>'] }`.
3. Đọc `loans`, tìm phiếu theo `normalizeCode(rawCode)`; không thấy thì trả `{ code: 1, errors: [\`Không có phiếu ${rawCode}\`] }`.
4. Nếu `loan.return_date !== null`, trả `{ code: 1, errors: [\`Phiếu ${loan.code} đã trả ngày ${formatDate(loan.return_date)}\`] }`.
5. Gán `loan.return_date = today()`, lưu bằng `writeData('loans', loans)`. Tính `lateDays = daysBetween(loan.due_date, loan.return_date)`.
6. Nếu `lateDays > 0`, trả `\`Đã trả phiếu ${loan.code}: ${loan.book} của ${loan.reader} (trễ ${lateDays} ngày)\``; ngược lại trả `\`Đã trả phiếu ${loan.code}: ${loan.book} của ${loan.reader}\`` với mã thoát `0`.
7. Điều hướng `command === 'return'` sang `cmdReturn(args)` trong `run(params)`.
8. Dừng lại để người dùng đọc `git diff` và kiểm tra, không chạy `git commit`.

**Checks:**
- Run: `node scripts/try.js return pm004`
  Expected: `Đã trả phiếu PM004: S03 của BD03` và `mã thoát 0`.
- Run: `node scripts/try.js return PM003`
  Expected: `Đã trả phiếu PM003: S04 của BD04 (trễ 8 ngày)` và `mã thoát 0`.
- Run: `node scripts/try.js return`
  Expected: `Cách dùng: node src/app.js return <mã phiếu>` và `mã thoát 1`.
- Run: `node scripts/try.js return PM999`
  Expected: `Không có phiếu PM999` và `mã thoát 1`.
- Run: `node scripts/try.js return PM001`
  Expected: `Phiếu PM001 đã trả ngày 02/12/2026` và `mã thoát 1`.
- Run: `npm test`
  Expected: `pass 16`, `fail 2`.

### Task 5: Thêm lệnh `overdue` liệt kê phiếu quá hạn

**Files:**
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `readData` từ `src/store.js`, `today`, `daysBetween`, `formatDate` từ `src/dates.js`.
- Produces: `cmdOverdue` trong `src/app.js`.

**Steps:**
1. Viết hàm `cmdOverdue()` đọc `loans`, lấy `now = today()`.
2. Lọc các phiếu có `loan.return_date === null && loan.due_date < now`.
3. Sắp xếp tăng dần theo `due_date` (`localeCompare`), nếu cùng `due_date` thì sắp tăng dần theo `code`.
4. Nếu mảng rỗng, trả `{ code: 0, lines: ['Không có phiếu quá hạn'] }`.
5. Ngược lại, chuyển mỗi phiếu thành `\`${loan.code} | ${loan.book} | ${loan.reader} | hạn ${formatDate(loan.due_date)} | trễ ${daysBetween(loan.due_date, now)} ngày\`` và trả `{ code: 0, lines }`.
6. Điều hướng `command === 'overdue'` sang `cmdOverdue()` trong `run(params)`.
7. Dừng lại để người dùng đọc `git diff` và kiểm tra, không chạy `git commit`.

**Checks:**
- Run: `node scripts/try.js overdue`
  Expected: `PM003 | S04 | BD04 | hạn 10/12/2026 | trễ 8 ngày`, `PM009 | S07 | BD02 | hạn 15/12/2026 | trễ 3 ngày` và `mã thoát 0`.
- Run: `node scripts/try.js return PM003 + return PM009 + overdue`
  Expected: `Không có phiếu quá hạn` và `mã thoát 0`.
- Run: `npm test`
  Expected: `pass 18`, `fail 0`.

### Task 6: Thêm lệnh `search` tìm sách không dấu và cập nhật `AGENTS.md`

**Files:**
- Modify: `src/app.js`
- Modify: `AGENTS.md`

**Interfaces:**
- Consumes: `Task 1` (`formatBookLine`), `readData` từ `src/store.js`, `USAGE` trong `src/app.js`.
- Produces: `stripVietnamese`, `cmdSearch` trong `src/app.js`.

**Steps:**
1. Thêm dòng mô tả lệnh `search <từ khóa>` vào mảng `USAGE` trong `src/app.js`.
2. Viết hàm `stripVietnamese(text)` chuyển `text` sang chuỗi, chuẩn hóa NFD, bỏ dấu `[\u0300-\u036f]`, thay `đ`/`Đ` thành `d`, chuyển chữ thường và trim.
3. Viết hàm `cmdSearch(args)` ghép `args.join(' ').trim()`; nếu rỗng trả `{ code: 1, errors: ['Cách dùng: node src/app.js search <từ khóa>'] }`.
4. Chuẩn hóa từ khóa bằng `stripVietnamese`. Đọc `books`, `loans`, lọc các sách có `stripVietnamese(book.name).includes(keyword)` hoặc `stripVietnamese(book.author).includes(keyword)`, giữ nguyên thứ tự gốc.
5. Nếu không có sách khớp, trả `{ code: 0, lines: ['Không tìm thấy sách phù hợp'] }`; ngược lại trả `{ code: 0, lines: matched.map(b => formatBookLine(b, loans)) }`.
6. Điều hướng `command === 'search'` sang `cmdSearch(args)` trong `run(params)`.
7. Thêm dòng hướng dẫn `node scripts/try.js search <từ khóa>` vào mục `## Lệnh` của `AGENTS.md`.
8. Dừng lại để người dùng đọc `git diff` và kiểm tra, không chạy `git commit`.

**Checks:**
- Run: `node scripts/try.js search mang`
  Expected: `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3` và `mã thoát 0`.
- Run: `node scripts/try.js search hung`
  Expected: `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2` và `mã thoát 0`.
- Run: `node scripts/try.js search du lieu`
  Expected: `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, `S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2` và `mã thoát 0`.
- Run: `node scripts/try.js search python`
  Expected: `Không tìm thấy sách phù hợp` và `mã thoát 0`.
- Run: `node scripts/try.js search`
  Expected: `Cách dùng: node src/app.js search <từ khóa>` và `mã thoát 1`.
- Run: `npm test`
  Expected: `pass 18`, `fail 0`.
