// Thư viện câu lạc bộ đọc sách. Chạy: node src/app.js <lệnh> [tham số]
// Hợp đồng các lệnh (kết quả in ra, câu lỗi, mã thoát): docs/contract.md.
const { readData, writeData } = require('./store');
const { today, addDays, daysBetween, formatDate } = require('./dates');

const USAGE = [
  'Cách dùng:',
  '  node src/app.js books                           danh sách sách và số bản còn',
  '  node src/app.js borrow <mã sách> <mã bạn đọc>   tạo phiếu mượn, hạn trả sau 14 ngày',
  '  node src/app.js return <mã phiếu>               trả sách',
  '  node src/app.js overdue                         phiếu quá hạn chưa trả',
  '  node src/app.js search <từ khóa>                tìm sách theo tên hoặc tác giả (không dấu)',
];

function normalizeCode(raw) {
  return String(raw || '').trim().toUpperCase();
}

function availableCopies(book, loans) {
  const borrowed = loans.filter(loan => loan.book === book.code && loan.return_date === null).length;
  return book.copies - borrowed;
}

function formatBookLine(book, loans) {
  return `${book.code} | ${book.name} | ${book.author} | còn ${availableCopies(book, loans)}/${book.copies}`;
}

function cmdBooks() {
  const books = readData('books');
  const loans = readData('loans');
  return { code: 0, lines: books.map(book => formatBookLine(book, loans)) };
}

function nextLoanCode(loans) {
  const maxNum = loans.reduce((max, loan) => {
    const num = Number(String(loan.code || '').replace(/^PM/i, '')) || 0;
    return num > max ? num : max;
  }, 0);
  return 'PM' + String(maxNum + 1).padStart(3, '0');
}

function validateBorrowRules(book, reader, loans, now) {
  const activeLoans = loans.filter(loan => loan.reader === reader.code && loan.return_date === null);
  const hasOverdue = activeLoans.some(loan => loan.due_date < now);
  if (hasOverdue) {
    return `${reader.code} có sách quá hạn, cần trả trước khi mượn`;
  }
  if (activeLoans.length >= 3) {
    return `${reader.code} đang mượn 3 cuốn, không mượn thêm được`;
  }
  if (availableCopies(book, loans) <= 0) {
    return `Sách ${book.code} đã hết bản`;
  }
  return null;
}

function cmdBorrow(args) {
  const rawBook = String(args[0] || '').trim();
  const rawReader = String(args[1] || '').trim();
  if (!rawBook || !rawReader) {
    return { code: 1, errors: ['Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>'] };
  }
  const books = readData('books');
  const readers = readData('readers');
  const loans = readData('loans');
  const book = books.find(b => b.code === normalizeCode(rawBook));
  if (!book) return { code: 1, errors: [`Không có sách ${rawBook}`] };
  const reader = readers.find(r => r.code === normalizeCode(rawReader));
  if (!reader) return { code: 1, errors: [`Không có bạn đọc ${rawReader}`] };

  const now = today();
  const ruleError = validateBorrowRules(book, reader, loans, now);
  if (ruleError) return { code: 1, errors: [ruleError] };

  const dueDate = addDays(now, 14);
  const code = nextLoanCode(loans);
  loans.push({ code, book: book.code, reader: reader.code, borrow_date: now, due_date: dueDate, return_date: null });
  writeData('loans', loans);
  return { code: 0, lines: [`Đã tạo phiếu ${code}: ${book.code} cho ${reader.code}, hạn trả ${formatDate(dueDate)}`] };
}

function cmdReturn(args) {
  const rawCode = String(args[0] || '').trim();
  if (!rawCode) {
    return { code: 1, errors: ['Cách dùng: node src/app.js return <mã phiếu>'] };
  }
  const loans = readData('loans');
  const loan = loans.find(item => item.code === normalizeCode(rawCode));
  if (!loan) return { code: 1, errors: [`Không có phiếu ${rawCode}`] };
  if (loan.return_date !== null) {
    return { code: 1, errors: [`Phiếu ${loan.code} đã trả ngày ${formatDate(loan.return_date)}`] };
  }

  loan.return_date = today();
  writeData('loans', loans);
  const lateDays = daysBetween(loan.due_date, loan.return_date);
  const suffix = lateDays > 0 ? ` (trễ ${lateDays} ngày)` : '';
  return { code: 0, lines: [`Đã trả phiếu ${loan.code}: ${loan.book} của ${loan.reader}${suffix}`] };
}

function cmdOverdue() {
  const loans = readData('loans');
  const now = today();
  const overdueLoans = loans
    .filter(loan => loan.return_date === null && loan.due_date < now)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.code.localeCompare(b.code));
  if (!overdueLoans.length) {
    return { code: 0, lines: ['Không có phiếu quá hạn'] };
  }
  const lines = overdueLoans.map(
    loan => `${loan.code} | ${loan.book} | ${loan.reader} | hạn ${formatDate(loan.due_date)} | trễ ${daysBetween(loan.due_date, now)} ngày`
  );
  return { code: 0, lines };
}

function stripVietnamese(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

function cmdSearch(args) {
  const rawKeyword = args.join(' ').trim();
  if (!rawKeyword) {
    return { code: 1, errors: ['Cách dùng: node src/app.js search <từ khóa>'] };
  }
  const keyword = stripVietnamese(rawKeyword);
  const books = readData('books');
  const loans = readData('loans');
  const matched = books.filter(
    book => stripVietnamese(book.name).includes(keyword) || stripVietnamese(book.author).includes(keyword)
  );
  if (!matched.length) {
    return { code: 0, lines: ['Không tìm thấy sách phù hợp'] };
  }
  return { code: 0, lines: matched.map(book => formatBookLine(book, loans)) };
}

// Chạy một lệnh. params: mảng chữ sau "node src/app.js", ví dụ ['borrow', 'S03', 'BD05'].
// Trả { code: mã thoát, lines: các dòng in ra màn hình (console.log), errors: các dòng báo lỗi (console.error) }.
function run(params) {
  const [command, ...args] = params;
  if (command === 'books') return cmdBooks();
  if (command === 'borrow') return cmdBorrow(args);
  if (command === 'return') return cmdReturn(args);
  if (command === 'overdue') return cmdOverdue();
  if (command === 'search') return cmdSearch(args);
  return { code: 1, errors: USAGE };
}

if (require.main === module) {
  const result = run(process.argv.slice(2));
  if (result.lines) console.log(result.lines.join('\n'));
  if (result.errors) console.error(result.errors.join('\n'));
  process.exitCode = result.code;
}

module.exports = { run, USAGE };
