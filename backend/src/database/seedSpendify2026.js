import '../config/index.js';
import { initDb, getDb } from './db.js';
import * as authService from '../services/authService.js';
import * as walletService from '../services/walletService.js';
import * as categoryService from '../services/categoryService.js';
import * as budgetService from '../services/budgetService.js';
import * as transactionService from '../services/transactionService.js';
import * as savingsService from '../services/savingsService.js';
import * as goalService from '../services/goalService.js';
import * as notificationService from '../services/notificationService.js';
import * as userRepository from '../repositories/userRepository.js';

const TARGET_EMAIL = (process.env.SEED_EMAIL || 'manhmanh2004@gmail.com').trim().toLowerCase();
const TARGET_NAME = (process.env.SEED_NAME || 'Văn Mạnh').trim();
const FORCE_RESEED = process.argv.includes('--force');

function isoDate(year, month, day, hour = 9, minute = 0) {
  const d = new Date(year, month - 1, day, hour, minute, 0, 0);
  const now = new Date();
  if (d.getTime() > now.getTime() - 60_000) {
    return new Date(now.getTime() - 120_000).toISOString();
  }
  return d.toISOString();
}

function userHasDomainData(db, userId) {
  const counts = [
    db.prepare('SELECT COUNT(*) AS c FROM wallets WHERE userId = ? AND isDeleted = 0').get(userId).c,
    db.prepare('SELECT COUNT(*) AS c FROM transactions WHERE userId = ?').get(userId).c,
    db.prepare('SELECT COUNT(*) AS c FROM budgets WHERE userId = ?').get(userId).c,
    db.prepare('SELECT COUNT(*) AS c FROM savings_accounts WHERE userId = ? AND isDeleted = 0').get(userId).c,
    db.prepare('SELECT COUNT(*) AS c FROM saving_goals WHERE userId = ?').get(userId).c,
  ];
  return counts.some((c) => c > 0);
}

function clearTargetUserDomainData(db, userId) {
  const run = db.transaction(() => {
    db.prepare('DELETE FROM notifications WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM activity_logs WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM monthly_rollovers WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM saving_transactions WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM saving_goals WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM savings_transfers WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM savings_accounts WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM transactions WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM budgets WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM wallet_transfers WHERE userId = ?').run(userId);
    db.prepare('DELETE FROM wallets WHERE userId = ?').run(userId);
  });
  run();
}

function ensureUser() {
  const existing = userRepository.findByEmail(TARGET_EMAIL);
  if (existing) {
    console.log(`[Seed] Tài khoản đã tồn tại (id=${existing.id}, email=${existing.email}). Giữ nguyên thông tin đăng nhập.`);
    return existing;
  }

  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 6) {
    throw new Error(
      'Tài khoản chưa tồn tại. Vui lòng truyền biến môi trường SEED_PASSWORD (ít nhất 6 ký tự) để tạo tài khoản mới.'
    );
  }

  const { user } = authService.register({
    name: TARGET_NAME,
    email: TARGET_EMAIL,
    password,
  });
  console.log(`[Seed] Đã tạo tài khoản mới (id=${user.id}, email=${user.email}).`);
  return user;
}

function ensureCategoryMap(userId) {
  const list = categoryService.listAll(userId);
  const map = new Map();
  for (const c of list) {
    map.set(`${c.type}:${c.name.toLowerCase()}`, c);
  }

  const customCategories = [
    { name: 'Mua sắm online', type: 'expense' },
    { name: 'Giải trí & Du lịch', type: 'expense' },
  ];

  for (const item of customCategories) {
    const key = `${item.type}:${item.name.toLowerCase()}`;
    if (!map.has(key)) {
      const created = categoryService.create(userId, item);
      map.set(key, created);
    }
  }

  const getCat = (type, name) => {
    const found = map.get(`${type}:${name.toLowerCase()}`);
    if (!found) {
      throw new Error(`Không tìm thấy danh mục ${type}:${name}`);
    }
    return found;
  };

  return { getCat };
}

function reconcileUserBalances(db, userId) {
  const wallets = db
    .prepare('SELECT id, name, balance, initialBalance, status FROM wallets WHERE userId = ? AND isDeleted = 0')
    .all(userId);

  for (const w of wallets) {
    const txIn = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM transactions WHERE userId = ? AND walletId = ? AND type = 'income'")
      .get(userId, w.id).s;
    const txOut = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM transactions WHERE userId = ? AND walletId = ? AND type = 'expense'")
      .get(userId, w.id).s;
    const trIn = db
      .prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM wallet_transfers WHERE userId = ? AND toWalletId = ? AND isReverted = 0')
      .get(userId, w.id).s;
    const trOut = db
      .prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM wallet_transfers WHERE userId = ? AND fromWalletId = ? AND isReverted = 0')
      .get(userId, w.id).s;
    const svDep = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM savings_transfers WHERE userId = ? AND walletId = ? AND direction = 'deposit'")
      .get(userId, w.id).s;
    const svWdr = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM savings_transfers WHERE userId = ? AND walletId = ? AND direction = 'withdraw'")
      .get(userId, w.id).s;
    const glDep = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM saving_transactions WHERE userId = ? AND walletId = ? AND type = 'deposit'")
      .get(userId, w.id).s;
    const glWdr = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM saving_transactions WHERE userId = ? AND walletId = ? AND type = 'withdraw'")
      .get(userId, w.id).s;

    const expected = Math.round(w.initialBalance + txIn - txOut + trIn - trOut + svWdr - svDep + glWdr - glDep);
    if (w.balance < 0) {
      throw new Error(`Số dư ví "${w.name}" bị âm: ${w.balance}`);
    }
    if (Math.round(w.balance) !== expected) {
      throw new Error(`Lệch đối soát ví "${w.name}": DB=${w.balance}, Expected=${expected}`);
    }
  }

  const savingsList = db
    .prepare('SELECT id, name, balance FROM savings_accounts WHERE userId = ? AND isDeleted = 0')
    .all(userId);
  for (const s of savingsList) {
    const dep = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM savings_transfers WHERE userId = ? AND savingsId = ? AND direction = 'deposit'")
      .get(userId, s.id).s;
    const wdr = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM savings_transfers WHERE userId = ? AND savingsId = ? AND direction = 'withdraw'")
      .get(userId, s.id).s;
    const expected = Math.round(dep - wdr);
    if (s.balance < 0 || Math.round(s.balance) !== expected) {
      throw new Error(`Lệch đối soát quỹ "${s.name}": DB=${s.balance}, Expected=${expected}`);
    }
  }

  const goalsList = db
    .prepare('SELECT id, name, currentAmount FROM saving_goals WHERE userId = ?')
    .all(userId);
  for (const g of goalsList) {
    const dep = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM saving_transactions WHERE userId = ? AND goalId = ? AND type = 'deposit'")
      .get(userId, g.id).s;
    const wdr = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM saving_transactions WHERE userId = ? AND goalId = ? AND type = 'withdraw'")
      .get(userId, g.id).s;
    const expected = Math.round(dep - wdr);
    if (g.currentAmount < 0 || Math.round(g.currentAmount) !== expected) {
      throw new Error(`Lệch đối soát mục tiêu "${g.name}": DB=${g.currentAmount}, Expected=${expected}`);
    }
  }

  console.log(`[Reconcile] Đối soát thành công ${wallets.length} ví, ${savingsList.length} quỹ tiết kiệm, ${goalsList.length} mục tiêu.`);
}

function seedAllData(userId) {
  const { getCat } = ensureCategoryMap(userId);

  // 1. Tạo hệ thống ví đa dạng
  const wCash = walletService.create(userId, {
    name: 'Ví Tiền Mặt',
    type: 'cash',
    initialBalance: 3_500_000,
    description: 'Chi tiêu sinh hoạt hằng ngày',
    color: 'emerald',
    icon: 'banknote',
  });
  const wBank = walletService.create(userId, {
    name: 'Vietcombank',
    type: 'bank',
    initialBalance: 22_000_000,
    description: 'Tài khoản nhận lương & thanh toán hóa đơn',
    color: 'indigo',
    icon: 'landmark',
  });
  const wMomo = walletService.create(userId, {
    name: 'Ví MoMo',
    type: 'ewallet',
    initialBalance: 3_000_000,
    description: 'Thanh toán online, đặt đồ ăn & dịch vụ số',
    color: 'rose',
    icon: 'smartphone',
  });
  const wInvest = walletService.create(userId, {
    name: 'Đầu tư & Dự phòng',
    type: 'investment',
    initialBalance: 12_000_000,
    description: 'Tài khoản tích lũy đầu tư chứng khoán & quỹ mở',
    color: 'amber',
    icon: 'trending-up',
  });
  const wTravelOld = walletService.create(userId, {
    name: 'Ví Du Lịch Hè 2026',
    type: 'other',
    initialBalance: 2_000_000,
    description: 'Ví tạm cho chuyến du lịch mùa hè',
    color: 'slate',
    icon: 'credit-card',
  });

  // 2. Tạo quỹ tiết kiệm
  const svEmergency = savingsService.createAccount(userId, {
    name: 'Quỹ Dự Phòng Khẩn Cấp',
    balance: 0,
  });
  const svLongTerm = savingsService.createAccount(userId, {
    name: 'Quỹ Tích Lũy Dài Hạn',
    balance: 0,
  });

  // 3. Tạo mục tiêu tiết kiệm (active, completed, overdue)
  const gMacbook = goalService.createGoal(userId, {
    walletId: wBank.id,
    name: 'Mua MacBook Pro M4',
    targetAmount: 35_000_000,
    targetDate: '2026-10-30T00:00:00.000Z',
  });
  const gJapan = goalService.createGoal(userId, {
    walletId: wBank.id,
    name: 'Du lịch Nhật Bản 2027',
    targetAmount: 40_000_000,
    targetDate: '2027-04-15T00:00:00.000Z',
  });
  const gMotorbike = goalService.createGoal(userId, {
    walletId: wInvest.id,
    name: 'Đổi xe máy mới',
    targetAmount: 50_000_000,
    targetDate: '2027-08-01T00:00:00.000Z',
  });
  const gDeskOverdue = goalService.createGoal(userId, {
    walletId: wMomo.id,
    name: 'Nâng cấp góc làm việc',
    targetAmount: 12_000_000,
    targetDate: '2026-11-15T00:00:00.000Z',
  });

  // 4. Giao dịch & Ngân sách liên tục 12 tháng năm 2026 (01/01/2026 -> 21/12/2026)
  const YEAR = 2026;
  const CURRENT_MONTH = 12;

  const monthlyBudgetsConfig = [
    { cat: 'Tiền nhà', wallet: wBank, amount: 4_500_000 },
    { cat: 'Ăn uống', wallet: wCash, amount: 3_500_000 },
    { cat: 'Đi lại', wallet: wCash, amount: 1_000_000 },
    { cat: 'Tiền điện', wallet: wBank, amount: 800_000 },
    { cat: 'Phí liên lạc', wallet: wMomo, amount: 400_000 },
    { cat: 'Chi tiêu hằng ngày', wallet: wCash, amount: 1_200_000 },
    { cat: 'Mua sắm online', wallet: wMomo, amount: 1_500_000 },
    { cat: 'Giải trí & Du lịch', wallet: wMomo, amount: 1_200_000 },
    { cat: 'Giáo dục', wallet: wBank, amount: 800_000 },
    { cat: 'Y tế', wallet: wBank, amount: 600_000 },
    { cat: 'Quần áo', wallet: wMomo, amount: 1_000_000 },
    { cat: 'Phí giao lưu', wallet: wCash, amount: 800_000 },
  ];

  for (let m = 1; m <= CURRENT_MONTH; m++) {
    // 4a. Thu nhập định kỳ & đột xuất đầu tháng
    const salary = m >= 7 ? 20_000_000 : 18_000_000;
    transactionService.createTransaction(userId, {
      walletId: wBank.id,
      categoryId: getCat('income', 'Tiền lương').id,
      type: 'income',
      amount: salary,
      note: `Lương tháng ${m}/2026`,
      date: isoDate(YEAR, m, 5, 9, 0),
    });

    transactionService.createTransaction(userId, {
      walletId: wBank.id,
      categoryId: getCat('income', 'Tiền phụ cấp').id,
      type: 'income',
      amount: 1_200_000,
      note: `Phụ cấp ăn trưa & đi lại tháng ${m}`,
      date: isoDate(YEAR, m, 5, 10, 30),
    });

    if (m % 3 === 0) {
      transactionService.createTransaction(userId, {
        walletId: wBank.id,
        categoryId: getCat('income', 'Tiền thưởng').id,
        type: 'income',
        amount: m === 12 ? 6_000_000 : 3_500_000,
        note: m === 12 ? 'Thưởng cuối năm 2026' : `Thưởng hiệu suất quý ${m / 3}`,
        date: isoDate(YEAR, m, m === 12 ? 18 : 20, 14, 0),
      });
    }

    if (m % 2 === 0) {
      transactionService.createTransaction(userId, {
        walletId: wMomo.id,
        categoryId: getCat('income', 'Thu nhập thêm').id,
        type: 'income',
        amount: 1_800_000 + (m % 4) * 300_000,
        note: `Dự án freelance tháng ${m}`,
        date: isoDate(YEAR, m, 14, 16, 0),
      });
    } else {
      transactionService.createTransaction(userId, {
        walletId: wInvest.id,
        categoryId: getCat('income', 'Đầu tư').id,
        type: 'income',
        amount: 850_000 + m * 50_000,
        note: `Cổ tức & lãi đầu tư tháng ${m}`,
        date: isoDate(YEAR, m, 12, 11, 0),
      });
    }

    if (m === 4 || m === 9 || m === 12) {
      transactionService.createTransaction(userId, {
        walletId: wMomo.id,
        categoryId: getCat('income', 'Tiền hoàn').id,
        type: 'income',
        amount: 220_000,
        note: `Hoàn tiền mua sắm tháng ${m}`,
        date: isoDate(YEAR, m, 16, 15, 0),
      });
    }

    // 4b. Chuyển tiền nạp ví sinh hoạt định kỳ hàng tháng
    walletService.createTransfer(userId, {
      fromWalletId: wBank.id,
      toWalletId: wCash.id,
      amount: 4_500_000,
      note: `Rút tiền mặt chi tiêu tháng ${m}`,
      date: isoDate(YEAR, m, 6, 8, 30),
    });

    walletService.createTransfer(userId, {
      fromWalletId: wBank.id,
      toWalletId: wMomo.id,
      amount: 3_500_000,
      note: `Nạp ví MoMo tháng ${m}`,
      date: isoDate(YEAR, m, 6, 9, 0),
    });

    // 4c. Thiết lập ngân sách tháng m
    for (const b of monthlyBudgetsConfig) {
      budgetService.create(userId, {
        categoryId: getCat('expense', b.cat).id,
        walletId: b.wallet.id,
        amount: b.amount,
        month: m,
        year: YEAR,
      });
    }

    // 4d. Chi tiêu định kỳ & thường xuyên trong tháng
    // Tiền nhà (ngày 7)
    transactionService.createTransaction(userId, {
      walletId: wBank.id,
      categoryId: getCat('expense', 'Tiền nhà').id,
      type: 'expense',
      amount: 4_500_000,
      note: `Tiền thuê nhà tháng ${m}/2026`,
      date: isoDate(YEAR, m, 7, 10, 0),
    });

    // Tiền điện & nước (ngày 10)
    const elecAmount = m >= 5 && m <= 8 ? 780_000 : m === 12 ? 450_000 : 560_000;
    transactionService.createTransaction(userId, {
      walletId: wBank.id,
      categoryId: getCat('expense', 'Tiền điện').id,
      type: 'expense',
      amount: elecAmount,
      note: `Hóa đơn điện nước tháng ${m}`,
      date: isoDate(YEAR, m, 10, 14, 0),
    });

    // Phí liên lạc - subscription định kỳ (ngày 10 & 15)
    transactionService.createTransaction(userId, {
      walletId: wMomo.id,
      categoryId: getCat('expense', 'Phí liên lạc').id,
      type: 'expense',
      amount: 250_000,
      note: 'Cước Internet FPT',
      date: isoDate(YEAR, m, 10, 15, 0),
    });
    transactionService.createTransaction(userId, {
      walletId: wMomo.id,
      categoryId: getCat('expense', 'Phí liên lạc').id,
      type: 'expense',
      amount: 120_000,
      note: 'Gói cước 4G Viettel',
      date: isoDate(YEAR, m, 15, 9, 0),
    });

    // Giải trí - Netflix định kỳ (ngày 12)
    transactionService.createTransaction(userId, {
      walletId: wMomo.id,
      categoryId: getCat('expense', 'Giải trí & Du lịch').id,
      type: 'expense',
      amount: 260_000,
      note: 'Gói Netflix',
      date: isoDate(YEAR, m, 12, 20, 0),
    });

    // Ăn uống phân bổ nhiều ngày trong tháng
    const foodDays = m === 12 ? [2, 4, 7, 9, 12, 15, 18, 20] : [2, 5, 8, 11, 14, 18, 22, 26];
    const foodAmounts =
      m === 12
        ? [350_000, 420_000, 380_000, 450_000, 390_000, 410_000, 370_000, 380_000] // Tổng 3_150_000 = 90% (cảnh báo)
        : [280_000, 340_000, 310_000, 360_000, 290_000, 420_000, 350_000, 330_000];
    const foodNotes = ['Đi siêu thị đầu tuần', 'Cơm trưa văn phòng', 'Ăn tối cùng bạn', 'Cà phê & ăn sáng', 'Mua thực phẩm tươi', 'Lẩu cuối tuần', 'Đặt đồ ăn trưa', 'Bữa tối gia đình'];
    foodDays.forEach((d, idx) => {
      transactionService.createTransaction(userId, {
        walletId: wCash.id,
        categoryId: getCat('expense', 'Ăn uống').id,
        type: 'expense',
        amount: foodAmounts[idx],
        note: foodNotes[idx],
        date: isoDate(YEAR, m, d, 12, 15),
      });
    });

    // Đi lại
    const transDays = m === 12 ? [3, 11, 17] : [4, 13, 23];
    const transAmounts = m === 12 ? [180_000, 190_000, 180_000] : [220_000, 210_000, 190_000];
    transDays.forEach((d, idx) => {
      transactionService.createTransaction(userId, {
        walletId: wCash.id,
        categoryId: getCat('expense', 'Đi lại').id,
        type: 'expense',
        amount: transAmounts[idx],
        note: idx === 0 ? 'Đổ xăng xe máy' : idx === 1 ? 'Gửi xe & Grab' : 'Bảo dưỡng xe định kỳ',
        date: isoDate(YEAR, m, d, 8, 15),
      });
    });

    // Chi tiêu hằng ngày
    if (m === 12) {
      // 1_020_000 / 1_200_000 = 85% (cảnh báo)
      transactionService.createTransaction(userId, {
        walletId: wCash.id,
        categoryId: getCat('expense', 'Chi tiêu hằng ngày').id,
        type: 'expense',
        amount: 520_000,
        note: 'Đồ dùng sinh hoạt & vệ sinh cá nhân',
        date: isoDate(YEAR, m, 8, 18, 0),
      });
      transactionService.createTransaction(userId, {
        walletId: wCash.id,
        categoryId: getCat('expense', 'Chi tiêu hằng ngày').id,
        type: 'expense',
        amount: 500_000,
        note: 'Mua vật dụng gia đình tháng 12',
        date: isoDate(YEAR, m, 16, 19, 0),
      });
    } else {
      transactionService.createTransaction(userId, {
        walletId: wCash.id,
        categoryId: getCat('expense', 'Chi tiêu hằng ngày').id,
        type: 'expense',
        amount: 450_000 + (m % 3) * 80_000,
        note: 'Đồ dùng sinh hoạt hàng tháng',
        date: isoDate(YEAR, m, 15, 18, 30),
      });
    }

    // Mua sắm online (vượt ngân sách vào T6, T11, T12)
    if (m === 12) {
      transactionService.createTransaction(userId, {
        walletId: wMomo.id,
        categoryId: getCat('expense', 'Mua sắm online').id,
        type: 'expense',
        amount: 600_000,
        note: 'Mua phụ kiện công nghệ Shopee',
        date: isoDate(YEAR, m, 9, 21, 0),
      });
      transactionService.createTransaction(userId, {
        walletId: wMomo.id,
        categoryId: getCat('expense', 'Mua sắm online').id,
        type: 'expense',
        amount: 1_350_000,
        note: 'Mua bàn phím cơ & quà cuối năm (vượt ngân sách)',
        date: isoDate(YEAR, m, 19, 20, 30),
      });
    } else {
      const shopAmt = m === 6 || m === 11 ? 1_750_000 : 650_000 + (m % 4) * 150_000;
      transactionService.createTransaction(userId, {
        walletId: wMomo.id,
        categoryId: getCat('expense', 'Mua sắm online').id,
        type: 'expense',
        amount: shopAmt,
        note: m === 11 ? 'Săn sale 11/11' : 'Đặt hàng online',
        date: isoDate(YEAR, m, 19, 20, 0),
      });
    }

    // Giải trí & Du lịch thêm trong tháng (T12 vượt mức 1_450_000 / 1_200_000)
    if (m === 12) {
      transactionService.createTransaction(userId, {
        walletId: wMomo.id,
        categoryId: getCat('expense', 'Giải trí & Du lịch').id,
        type: 'expense',
        amount: 1_190_000,
        note: 'Tiệc tất niên & xem phim cuối tuần',
        date: isoDate(YEAR, m, 20, 19, 30),
      });
    } else if (m % 2 === 1) {
      transactionService.createTransaction(userId, {
        walletId: wMomo.id,
        categoryId: getCat('expense', 'Giải trí & Du lịch').id,
        type: 'expense',
        amount: 550_000,
        note: 'Xem phim & cà phê cuối tuần',
        date: isoDate(YEAR, m, 21, 19, 0),
      });
    }

    // Giáo dục & Y tế & Giao lưu
    if (m % 2 === 0) {
      transactionService.createTransaction(userId, {
        walletId: wBank.id,
        categoryId: getCat('expense', 'Giáo dục').id,
        type: 'expense',
        amount: 350_000,
        note: 'Mua sách & khóa học online',
        date: isoDate(YEAR, m, 14, 10, 0),
      });
    }

    if (m === 8) {
      // Chi tiêu bất thường (outlier)
      transactionService.createTransaction(userId, {
        walletId: wBank.id,
        categoryId: getCat('expense', 'Y tế').id,
        type: 'expense',
        amount: 1_850_000,
        note: 'Khám sức khỏe tổng quát & nha khoa (phát sinh đột xuất)',
        date: isoDate(YEAR, m, 17, 9, 30),
      });
    } else if (m === 12) {
      transactionService.createTransaction(userId, {
        walletId: wBank.id,
        categoryId: getCat('expense', 'Y tế').id,
        type: 'expense',
        amount: 250_000,
        note: 'Mua vitamin & thuốc cảm',
        date: isoDate(YEAR, m, 13, 17, 0),
      });
    }

    if (m !== 12 && m % 3 === 0) {
      transactionService.createTransaction(userId, {
        walletId: wMomo.id,
        categoryId: getCat('expense', 'Quần áo').id,
        type: 'expense',
        amount: 750_000,
        note: 'Mua quần áo theo mùa',
        date: isoDate(YEAR, m, 22, 16, 0),
      });
    }

    if (m < 12) {
      transactionService.createTransaction(userId, {
        walletId: wCash.id,
        categoryId: getCat('expense', 'Phí giao lưu').id,
        type: 'expense',
        amount: 400_000,
        note: 'Hiếu hỉ / gặp mặt bạn bè',
        date: isoDate(YEAR, m, 24, 18, 0),
      });
    }

    // 4e. Nạp quỹ tiết kiệm định kỳ hàng tháng (T1 - T11)
    if (m <= 11) {
      savingsService.createTransfer(userId, {
        walletId: wBank.id,
        savingsId: svEmergency.id,
        direction: 'deposit',
        amount: 2_000_000,
        note: `Trích tiết kiệm dự phòng tháng ${m}`,
        date: isoDate(YEAR, m, 8, 9, 0),
      });
    }
    if (m % 3 === 0) {
      savingsService.createTransfer(userId, {
        walletId: wInvest.id,
        savingsId: svLongTerm.id,
        direction: 'deposit',
        amount: 1_500_000,
        note: `Tích lũy dài hạn quý ${m / 3}`,
        date: isoDate(YEAR, m, 25, 10, 0),
      });
    }
  }

  // Rút 1 lần từ quỹ dự phòng tháng 8 khi có chi phí phát sinh
  savingsService.createTransfer(userId, {
    walletId: wBank.id,
    savingsId: svEmergency.id,
    direction: 'withdraw',
    amount: 3_000_000,
    note: 'Rút dự phòng chi trả khám sức khỏe & việc gia đình',
    date: isoDate(YEAR, 8, 17, 8, 30),
  });

  // 5. Tình huống ví ngừng sử dụng & chuyển tiền hoàn tác
  // Chuyển vào Ví Du Lịch Hè rồi chuyển hết về Vietcombank -> balance = 0 -> deactivate
  walletService.createTransfer(userId, {
    fromWalletId: wBank.id,
    toWalletId: wTravelOld.id,
    amount: 1_500_000,
    note: 'Bổ sung ngân sách du lịch hè',
    date: isoDate(YEAR, 6, 15, 10, 0),
  });
  walletService.createTransfer(userId, {
    fromWalletId: wTravelOld.id,
    toWalletId: wBank.id,
    amount: 3_500_000,
    note: 'Kết thúc chuyến đi, hoàn toàn bộ số dư về Vietcombank',
    date: isoDate(YEAR, 7, 2, 16, 0),
  });
  walletService.deactivate(userId, wTravelOld.id);

  // Chuyển tiền nhầm và Hoàn tác (revertTransfer)
  const mistakeTransfer = walletService.createTransfer(userId, {
    fromWalletId: wBank.id,
    toWalletId: wMomo.id,
    amount: 1_000_000,
    note: 'Chuyển nhầm số tiền vào MoMo',
    date: isoDate(YEAR, 12, 19, 11, 0),
  });
  walletService.revertTransfer(userId, mistakeTransfer.id);

  // 6. Thực hiện nạp/rút tiền cho các Mục tiêu tiết kiệm
  // Mục tiêu 1: Hoàn thành 100% (35tr)
  goalService.addFunds(gMacbook.id, userId, { amount: 15_000_000, note: 'Đợt 1 từ tiền thưởng & lương' });
  goalService.addFunds(gMacbook.id, userId, { amount: 12_000_000, note: 'Đợt 2 tích lũy' });
  goalService.addFunds(gMacbook.id, userId, { amount: 8_000_000, note: 'Hoàn tất mục tiêu MacBook' });

  // Mục tiêu 2: Đang thực hiện (~55% = 22tr / 40tr, có nạp & rút)
  goalService.addFunds(gJapan.id, userId, { amount: 12_000_000, note: 'Tiết kiệm đợt 1 đi Nhật' });
  goalService.addFunds(gJapan.id, userId, { amount: 12_000_000, note: 'Tiết kiệm đợt 2 đi Nhật' });
  goalService.withdrawFunds(gJapan.id, userId, { amount: 2_000_000, note: 'Rút tạm ứng đặt vé máy bay' });

  // Mục tiêu 3: Đang thực hiện (~25% = 12.5tr / 50tr)
  goalService.addFunds(gMotorbike.id, userId, { amount: 12_500_000, note: 'Chạm mốc 25% mua xe' });

  // Mục tiêu 4: Quá hạn (overdue: targetDate 15/11/2026, mới đạt 6.5tr / 12tr)
  goalService.addFunds(gDeskOverdue.id, userId, { amount: 6_500_000, note: 'Tích lũy nâng cấp góc làm việc' });

  // 7. Đánh dấu một phần thông báo là đã đọc, giữ lại các thông báo mới nhất là chưa đọc
  const { rows: notifications } = notificationService.list(userId, { limit: 100, offset: 0 });
  const toMarkRead = notifications.slice(3); // Giữ 3 thông báo mới nhất chưa đọc
  for (const n of toMarkRead) {
    notificationService.markAsRead(userId, n.id);
  }
  console.log(`[Seed] Đã tạo ${notifications.length} thông báo (${toMarkRead.length} đã đọc, ${notifications.length - toMarkRead.length} chưa đọc).`);
}

function main() {
  initDb();
  const db = getDb();

  const user = ensureUser();

  if (FORCE_RESEED) {
    console.log(`[Seed] Chế độ --force: xóa dữ liệu cũ của riêng ${user.email}...`);
    clearTargetUserDomainData(db, user.id);
  } else if (userHasDomainData(db, user.id)) {
    console.log(`[Seed] Tài khoản ${user.email} đã có dữ liệu. Bỏ qua để đảm bảo idempotent (dùng --force nếu muốn tạo lại).`);
    reconcileUserBalances(db, user.id);
    return;
  }

  seedAllData(user.id);
  reconcileUserBalances(db, user.id);
  console.log(`[Seed] Hoàn tất seed dữ liệu năm 2026 cho ${user.email}!`);
}

main();
