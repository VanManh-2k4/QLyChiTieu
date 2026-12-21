import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Edit3,
  Plus,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import api from '../services/api.js';
import { useConfirm } from '../hooks/useConfirm.jsx';
import { useRealtime } from '../hooks/useRealtime.jsx';
import {
  formatNumberInput,
  formatVND,
  nowLocalDateTime,
  unformatNumberInput,
} from '../utils/format.js';
import {
  clampDateTimeLocal,
  clampMonthString,
  getCurrentDateTimeLocalString,
  getCurrentMonthString,
  getTodayDateString,
} from '../utils/dateLimit.js';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/index.js';

const CATEGORY_EMOJI = {
  'Ăn uống': '🍽️',
  'Chi tiêu hằng ngày': '🛒',
  'Quần áo': '👕',
  'Mỹ phẩm': '💄',
  'Giáo dục': '📚',
  'Phí giao lưu': '🎉',
  'Y tế': '💊',
  'Tiền điện': '💡',
  'Đi lại': '🚆',
  'Phí liên lạc': '📱',
  'Tiền nhà': '🏠',
  Lương: '💼',
  Thưởng: '🎁',
  'Tiền hoàn': '↩️',
};

const EXPENSE_CATEGORY_ORDER = [
  'Ăn uống',
  'Chi tiêu hằng ngày',
  'Quần áo',
  'Mỹ phẩm',
  'Giáo dục',
  'Phí giao lưu',
  'Y tế',
  'Tiền điện',
  'Đi lại',
  'Phí liên lạc',
  'Tiền nhà',
];

const INCOME_CATEGORY_ORDER = [
  'Tiền lương',
  'Tiền phụ cấp',
  'Tiền thưởng',
  'Thu nhập thêm',
  'Đầu tư',
  'Thu nhập khác',
  'Tiền hoàn',
];

function toLocalDateKey(value) {
  const d = new Date(value);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const initialTransactionForm = {
  walletId: '',
  categoryId: '',
  type: 'expense',
  amount: '',
  note: '',
  date: nowLocalDateTime(),
};

export function Transactions() {
  const { confirm, confirmModal } = useConfirm();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${now.getFullYear()}-${month}`;
  });
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  });
  const [monthTransactions, setMonthTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [open, setOpen] = useState(false);
  const [budgets, setBudgets] = useState([]);
  const [form, setForm] = useState(initialTransactionForm);
  const [err, setErr] = useState('');
  const [pageErr, setPageErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [editingTx, setEditingTx] = useState(null);

  const load = async (p = page) => {
    const [monthYear, monthPart] = calendarMonth.split('-');
    const dateFrom = `${monthYear}-${monthPart}-01`;
    const dateTo = `${monthYear}-${monthPart}-${new Date(
      Number(monthYear),
      Number(monthPart),
      0
    )
      .getDate()
      .toString()
      .padStart(2, '0')}`;
    const params = {
      page: Number(p),
      limit: Number(15),
      dateFrom,
      dateTo,
    };
    const { data } = await api.get('/transactions', { params });
    setRows(data.rows || []);
    setTotal(data.total || 0);
    setPage(data.page || 1);
  };

  const loadMonthTransactions = async () => {
    const [yearPart, monthPart] = calendarMonth.split('-');
    const monthStart = `${yearPart}-${monthPart}-01`;
    const monthEnd = `${yearPart}-${monthPart}-${new Date(
      Number(yearPart),
      Number(monthPart),
      0
    )
      .getDate()
      .toString()
      .padStart(2, '0')}`;

    let currentPage = 1;
    let fetched = [];
    let totalRows = 0;
    do {
      const params = {
        page: Number(currentPage),
        limit: Number(100),
        dateFrom: monthStart,
        dateTo: monthEnd,
      };
      const { data } = await api.get('/transactions', { params });
      const fetchedRows = data.rows || [];
      totalRows = data.total || 0;
      fetched = fetched.concat(fetchedRows);
      currentPage += 1;
    } while (fetched.length < totalRows && currentPage <= 20);

    setMonthTransactions(fetched);
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    (async () => {
      const [cats, w, b] = await Promise.all([
        api.get('/categories'),
        api.get('/wallets'),
        api.get('/budgets'),
      ]);
      setCategories(cats.data || []);
      setWallets(w.data || []);
      setBudgets(b.data || []);
    })();
  }, []);

  useEffect(() => {
    load(1);
    loadMonthTransactions();
    const [yearPart, monthPart] = calendarMonth.split('-');
    const day = selectedDate.split('-')[2] || '01';
    const maxDay = new Date(Number(yearPart), Number(monthPart), 0).getDate();
    const safeDay = String(Math.min(Number(day), maxDay)).padStart(2, '0');
    setSelectedDate(`${yearPart}-${monthPart}-${safeDay}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendarMonth]);

  useRealtime(['transactions', 'wallets', 'budgets', 'categories'], async () => {
    const [cats, w, b] = await Promise.all([
      api.get('/categories'),
      api.get('/wallets'),
      api.get('/budgets'),
    ]);
    setCategories(cats.data || []);
    setWallets(w.data || []);
    setBudgets(b.data || []);
    load(page);
    loadMonthTransactions();
  });

  const openEdit = (tx) => {
    setErr('');
    setPageErr('');
    setCategoryFilter('');
    setShowAllCategories(false);
    setEditingTx(tx);
    const dt = tx.date ? new Date(tx.date) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const localDt = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    setForm({
      walletId: String(tx.walletId),
      categoryId: String(tx.categoryId),
      type: tx.type,
      amount: formatNumberInput(String(Math.round(Number(tx.amount)))),
      note: tx.note || '',
      date: localDt,
    });
    setOpen(true);
  };

  const handleDelete = (tx) => {
    setPageErr('');
    setDeleteConfirm(tx);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(`/transactions/${deleteConfirm.id}`);
      setDeleteConfirm(null);
      const [w, b] = await Promise.all([api.get('/wallets'), api.get('/budgets')]);
      setWallets(w.data || []);
      setBudgets(b.data || []);
      load(page);
      loadMonthTransactions();
    } catch (ex) {
      setPageErr(ex.response?.data?.message || 'Không thể xóa giao dịch');
      setDeleteConfirm(null);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    const amount = Number(unformatNumberInput(form.amount));
    if (!Number.isInteger(amount) || amount <= 0) {
      setErr('Số tiền phải là số nguyên lớn hơn 0 (VNĐ)');
      return;
    }
    if (!form.categoryId) {
      setErr('Vui lòng chọn danh mục');
      return;
    }
    if (!form.date) {
      setErr('Vui lòng chọn ngày giao dịch');
      return;
    }
    try {
      const walletIdToUse = Number(form.walletId);
      if (!walletIdToUse) {
        setErr('Vui lòng chọn ví cho giao dịch này.');
        return;
      }

      const isBudgetAlreadyExceeded =
        !editingTx &&
        form.type === 'expense' &&
        selectedBudget &&
        (Boolean(selectedBudget.exceeded) ||
          Number(selectedBudget.spent || 0) > Number(selectedBudget.amount || 0));

      if (isBudgetAlreadyExceeded) {
        const ok = await confirm({
          title: 'Cảnh báo vượt ngân sách',
          message: `Ngân sách "${selectedBudget.categoryName}" tháng ${selectedBudget.month}/${selectedBudget.year} đã vượt hạn mức (${formatVND(selectedBudget.spent)} / ${formatVND(selectedBudget.amount)}). Bạn có muốn tiếp tục thực hiện giao dịch ${formatVND(amount)} này không?`,
          confirmText: 'Có, tiếp tục',
          cancelText: 'Không, quay lại',
          variant: 'danger',
        });
        if (!ok) {
          return;
        }
      }

      setSubmitting(true);
      const payload = {
        walletId: walletIdToUse,
        categoryId: Number(form.categoryId),
        type: form.type,
        amount,
        note: form.note || undefined,
        date: form.date ? new Date(form.date).toISOString() : undefined,
      };
      if (editingTx) {
        await api.put(`/transactions/${editingTx.id}`, payload);
      } else {
        const key =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `tx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        await api.post('/transactions', payload, {
          headers: { 'Idempotency-Key': key },
        });
      }

      setOpen(false);
      setEditingTx(null);
      setShowAllCategories(false);
      setCategoryFilter('');
      setForm({
        ...initialTransactionForm,
        date: nowLocalDateTime(),
      });
      const [w, b] = await Promise.all([api.get('/wallets'), api.get('/budgets')]);
      setWallets(w.data || []);
      setBudgets(b.data || []);
      load(page);
      loadMonthTransactions();
    } catch (ex) {
      setErr(
        ex.response?.data?.message ||
          ex.response?.data?.details?.join?.(', ') ||
          (editingTx ? 'Không thể cập nhật giao dịch' : 'Không thể tạo giao dịch')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const txDate = form.date ? new Date(form.date) : new Date();
  const txMonth = txDate.getMonth() + 1;
  const txYear = txDate.getFullYear();

  const selectedBudget =
    form.type === 'expense' && form.categoryId
      ? budgets.find(
          (b) =>
            Number(b.categoryId) === Number(form.categoryId) &&
            Number(b.month) === txMonth &&
            Number(b.year) === txYear &&
            Number(b.amount) > 0
        )
      : null;

  useEffect(() => {
    if (form.type === 'expense' && selectedBudget && !form.walletId) {
      setForm((f) => ({ ...f, walletId: String(selectedBudget.walletId) }));
    }
  }, [form.categoryId, form.type, selectedBudget, form.walletId]);

  const categoryCards = useMemo(
    () =>
      categories
        .filter((c) => {
          if (c.type !== form.type) return false;
          if (form.type === 'expense') {
            const d = new Date(form.date || nowLocalDateTime());
            const m = d.getMonth() + 1;
            const y = d.getFullYear();
            return budgets.some(
              (b) =>
                Number(b.categoryId) === c.id &&
                Number(b.month) === m &&
                Number(b.year) === y &&
                Number(b.amount) > 0
            );
          }
          return true;
        })
        .sort((a, b) => {
          const order =
            form.type === 'expense' ? EXPENSE_CATEGORY_ORDER : INCOME_CATEGORY_ORDER;
          const indexA = order.indexOf(a.name);
          const indexB = order.indexOf(b.name);
          const safeA = indexA === -1 ? Number.MAX_SAFE_INTEGER : indexA;
          const safeB = indexB === -1 ? Number.MAX_SAFE_INTEGER : indexB;
          if (safeA !== safeB) return safeA - safeB;
          return a.name.localeCompare(b.name, 'vi');
        }),
    [categories, form.type, budgets, form.date]
  );

  const filteredCategoryCards = useMemo(() => {
    const q = categoryFilter.trim().toLowerCase();
    if (!q) return categoryCards;
    return categoryCards.filter((c) => c.name.toLowerCase().includes(q));
  }, [categoryCards, categoryFilter]);

  const calendarCells = useMemo(() => {
    const [yearPart, monthPart] = calendarMonth.split('-');
    const year = Number(yearPart);
    const month = Number(monthPart);
    const firstDayOfMonth = new Date(year, month - 1, 1);
    const startWeekday = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells = [];

    for (let i = 0; i < startWeekday; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const key = `${yearPart}-${monthPart}-${String(d).padStart(2, '0')}`;
      const dayTx = monthTransactions.filter((tx) => toLocalDateKey(tx.date) === key);
      const income = dayTx
        .filter((tx) => tx.type === 'income')
        .reduce((sum, tx) => sum + Number(tx.amount), 0);
      const expense = dayTx
        .filter((tx) => tx.type === 'expense')
        .reduce((sum, tx) => sum + Number(tx.amount), 0);
      cells.push({
        day: d,
        key,
        income,
        expense,
        count: dayTx.length,
      });
    }
    return cells;
  }, [calendarMonth, monthTransactions]);

  const selectedDayTransactions = useMemo(
    () => monthTransactions.filter((tx) => toLocalDateKey(tx.date) === selectedDate),
    [monthTransactions, selectedDate]
  );
  const selectedIncome = selectedDayTransactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  const selectedExpense = selectedDayTransactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  const selectedNet = selectedIncome - selectedExpense;

  const getTypeMeta = (tx) => {
    if (tx.type === 'income' && tx.categoryName === 'Tiền hoàn') {
      return {
        label: 'Tiền hoàn',
        badgeVariant: 'savings',
        colorVar: 'var(--app-savings-text)',
        sign: '+',
      };
    }
    if (tx.type === 'income') {
      return {
        label: 'Thu',
        badgeVariant: 'income',
        colorVar: 'var(--app-income-text)',
        sign: '+',
      };
    }
    return {
      label: 'Chi',
      badgeVariant: 'expense',
      colorVar: 'var(--app-expense-text)',
      sign: '-',
    };
  };

  const totalPages = Math.max(1, Math.ceil(total / 15));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Giao dịch"
        actions={
          <Button
            leftIcon={Plus}
            size="lg"
            onClick={() => {
              setErr('');
              setEditingTx(null);
              setCategoryFilter('');
              setForm({ ...initialTransactionForm, date: nowLocalDateTime() });
              setOpen(true);
            }}
          >
            Thêm giao dịch
          </Button>
        }
      />

      {pageErr && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--app-danger-soft)',
            borderColor: 'var(--app-danger-border)',
            color: 'var(--app-danger-text)',
          }}
        >
          {pageErr}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <Card variant="glass" className="xl:col-span-7">
          <CardHeader bordered>
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'var(--app-primary-soft)',
                  borderColor: 'var(--app-primary-border)',
                  color: 'var(--app-primary)',
                }}
              >
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>
                  Lịch tháng {calendarMonth.split('-')[1]}/{calendarMonth.split('-')[0]}
                </CardTitle>
                <CardDescription>Bấm vào một ngày để xem chi tiết giao dịch</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select
                aria-label="Chọn tháng"
                wrapperClassName="w-40 shrink-0"
                value={calendarMonth.split('-')[1]}
                onChange={(e) => {
                  const y = calendarMonth.split('-')[0];
                  setCalendarMonth(clampMonthString(`${y}-${e.target.value}`));
                }}
              >
                {Array.from({ length: 12 }, (_, idx) => {
                  const mNum = idx + 1;
                  const mm = String(mNum).padStart(2, '0');
                  const [curY, curM] = getCurrentMonthString().split('-').map(Number);
                  const selectedY = Number(calendarMonth.split('-')[0]);
                  const disabled = selectedY > curY || (selectedY === curY && mNum > curM);
                  return (
                    <option key={mm} value={mm} disabled={disabled}>
                      Tháng {mm}
                    </option>
                  );
                })}
              </Select>
              <Input
                type="number"
                aria-label="Chọn năm"
                wrapperClassName="w-28 shrink-0"
                min={2000}
                max={Number(getCurrentMonthString().split('-')[0])}
                step={1}
                value={calendarMonth.split('-')[0]}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (!/^\d{4}$/.test(raw)) return;
                  const curY = Number(getCurrentMonthString().split('-')[0]);
                  const nextY = Math.min(Math.max(Number(raw), 2000), curY);
                  const m = calendarMonth.split('-')[1];
                  setCalendarMonth(clampMonthString(`${nextY}-${m}`));
                }}
              />
            </div>
          </CardHeader>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-app-muted sm:gap-2">
            <span>T2</span>
            <span>T3</span>
            <span>T4</span>
            <span>T5</span>
            <span>T6</span>
            <span>T7</span>
            <span>CN</span>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return (
                  <div key={`empty-${idx}`} className="h-14 rounded-xl bg-transparent sm:h-16" />
                );
              }
              const isFutureDay = cell.key > getTodayDateString();
              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={isFutureDay}
                  onClick={() => !isFutureDay && setSelectedDate(cell.key)}
                  className={`flex h-14 flex-col justify-between rounded-xl border p-1.5 text-left transition-all duration-150 sm:h-16 sm:p-2 ds-focus-ring ${
                    isFutureDay ? 'cursor-not-allowed opacity-40' : ''
                  }`}
                  style={
                    selectedDate === cell.key
                      ? {
                          backgroundColor: 'var(--app-primary-soft)',
                          borderColor: 'var(--app-primary)',
                        }
                      : {
                          backgroundColor: 'var(--app-surface)',
                          borderColor: 'var(--app-border)',
                        }
                  }
                >
                  <span
                    className={`text-xs font-bold ds-tabular ${
                      selectedDate === cell.key ? 'text-app-primary' : 'text-app-text'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {cell.count > 0 && (
                    <div className="space-y-0.5 overflow-hidden">
                      {cell.income > 0 && (
                        <p
                          className="truncate text-[9px] font-semibold leading-none ds-tabular"
                          style={{ color: 'var(--app-income-text)' }}
                        >
                          +{formatVND(cell.income)}
                        </p>
                      )}
                      {cell.expense > 0 && (
                        <p
                          className="truncate text-[9px] font-semibold leading-none ds-tabular"
                          style={{ color: 'var(--app-expense-text)' }}
                        >
                          -{formatVND(cell.expense)}
                        </p>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        <Card variant="glass" className="flex flex-col xl:col-span-5">
          <CardHeader bordered>
            <div>
              <CardTitle>
                Ngày {selectedDate.split('-').reverse().join('/')}
              </CardTitle>
              <CardDescription>
                {selectedDayTransactions.length} giao dịch trong ngày
              </CardDescription>
            </div>
            <Badge
              variant={selectedNet >= 0 ? 'income' : 'expense'}
              className="ds-tabular"
            >
              Ròng: {selectedNet >= 0 ? '+' : ''}
              {formatVND(selectedNet)}
            </Badge>
          </CardHeader>

          <div className="mb-4 grid grid-cols-2 gap-3">
            <div
              className="rounded-xl border p-3"
              style={{
                backgroundColor: 'var(--app-income-soft)',
                borderColor: 'var(--app-income-border)',
              }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">
                Thu nhập
              </p>
              <p
                className="mt-1 text-base font-bold ds-tabular"
                style={{ color: 'var(--app-income-text)' }}
              >
                +{formatVND(selectedIncome)}
              </p>
            </div>
            <div
              className="rounded-xl border p-3"
              style={{
                backgroundColor: 'var(--app-expense-soft)',
                borderColor: 'var(--app-expense-border)',
              }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">
                Chi tiêu
              </p>
              <p
                className="mt-1 text-base font-bold ds-tabular"
                style={{ color: 'var(--app-expense-text)' }}
              >
                -{formatVND(selectedExpense)}
              </p>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto ds-scrollbar max-h-[340px] pr-1">
            {selectedDayTransactions.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Chưa có giao dịch"
                className="py-8"
              />
            ) : (
              selectedDayTransactions.map((tx) => {
                const meta = getTypeMeta(tx);
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface/80 px-3.5 py-2.5 transition-colors hover:bg-app-soft"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-app-soft text-lg">
                        {CATEGORY_EMOJI[tx.categoryName] || '💰'}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-app-text">
                          {tx.categoryName}
                        </p>
                        <p className="truncate text-xs text-app-muted">
                          {tx.note || 'Không ghi chú'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <p
                        className="text-sm font-bold ds-tabular"
                        style={{ color: meta.colorVar }}
                      >
                        {meta.sign}
                        {formatVND(tx.amount)}
                      </p>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Sửa giao dịch"
                        onClick={() => openEdit(tx)}
                        className="text-app-muted hover:text-app-primary"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Xóa giao dịch"
                        onClick={() => handleDelete(tx)}
                        className="text-app-muted hover:text-app-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      <Card variant="glass" padding="none" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-section-title text-app-text">
              Danh sách giao dịch tháng {calendarMonth.split('-')[1]}/{calendarMonth.split('-')[0]}
            </h2>
            <p className="text-xs text-app-muted">
              Hiển thị {rows.length} / {total} bản ghi
            </p>
          </div>
        </div>

        <Table containerClassName="rounded-none border-0">
          <TableHeader>
            <TableRow hoverable={false}>
              <TableHead>Thời gian</TableHead>
              <TableHead>Ví</TableHead>
              <TableHead>Danh mục</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead align="right">Số tiền</TableHead>
              <TableHead>Ghi chú</TableHead>
              <TableHead align="right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableEmpty
                colSpan={7}
                icon={Receipt}
                message="Chưa có giao dịch nào trong tháng này."
              />
            ) : (
              rows.map((r) => {
                const typeMeta = getTypeMeta(r);
                return (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap">
                      {new Date(r.date).toLocaleString('vi-VN')}
                    </TableCell>
                    <TableCell className="font-medium text-app-text">
                      {r.walletName}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2 font-medium text-app-text">
                        <span>{CATEGORY_EMOJI[r.categoryName] || '💰'}</span>
                        <span>{r.categoryName}</span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={typeMeta.badgeVariant} size="sm">
                        {typeMeta.label}
                      </Badge>
                    </TableCell>
                    <TableCell
                      align="right"
                      numeric
                      style={{ color: typeMeta.colorVar }}
                    >
                      {typeMeta.sign}
                      {formatVND(r.amount)}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-app-muted">
                      {r.note || '—'}
                    </TableCell>
                    <TableCell align="right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Sửa giao dịch"
                          onClick={() => openEdit(r)}
                          className="text-app-muted hover:text-app-primary"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Xóa giao dịch"
                          onClick={() => handleDelete(r)}
                          className="text-app-muted hover:text-app-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-app-border bg-app-soft/40 px-5 py-3.5 text-sm text-app-muted sm:flex-row sm:px-6">
          <span className="ds-tabular">
            Tổng: <strong className="text-app-text">{total}</strong> bản ghi
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={ChevronLeft}
              disabled={page <= 1}
              onClick={() => load(page - 1)}
            >
              Trước
            </Button>
            <span className="px-2 text-xs font-semibold ds-tabular text-app-text">
              Trang {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              rightIcon={ChevronRight}
              disabled={page * 15 >= total}
              onClick={() => load(page + 1)}
            >
              Sau
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        open={open}
        onClose={() => {
          setErr('');
          setEditingTx(null);
          setCategoryFilter('');
          setShowAllCategories(false);
          setOpen(false);
        }}
        title={editingTx ? 'Sửa giao dịch' : 'Thêm giao dịch mới'}
        description={
          editingTx
            ? 'Ảnh hưởng giao dịch cũ sẽ được hoàn nguyên trước khi áp dụng giao dịch mới.'
            : 'Ghi nhận khoản thu hoặc chi mới vào ví của bạn.'
        }
        size="sm"
      >
        <form onSubmit={submit} className="space-y-4">
          {err && (
            <div
              className="rounded-xl border px-3.5 py-2.5 text-sm font-medium"
              style={{
                backgroundColor: 'var(--app-warning-soft)',
                borderColor: 'var(--app-warning-border)',
                color: 'var(--app-warning-text)',
              }}
            >
              {err}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Loại giao dịch"
              value={form.type}
              onChange={(e) => {
                setForm((f) => ({
                  ...f,
                  type: e.target.value,
                  categoryId: '',
                }));
                setShowAllCategories(false);
                setCategoryFilter('');
              }}
            >
              <option value="income">Thu nhập</option>
              <option value="expense">Chi tiêu</option>
            </Select>

            <Select
              required
              label="Ví"
              placeholder="Chọn ví"
              value={form.walletId}
              onChange={(e) => setForm((f) => ({ ...f, walletId: e.target.value }))}
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — {formatVND(w.balance)}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Ngày giao dịch"
              type="datetime-local"
              max={getCurrentDateTimeLocalString()}
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: clampDateTimeLocal(e.target.value) }))}
            />

            <Input
              required
              label="Số tiền (VNĐ)"
              type="text"
              inputMode="numeric"
              placeholder="0"
              className="font-semibold ds-tabular"
              value={form.amount}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  amount: formatNumberInput(e.target.value),
                }))
              }
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-medium text-app-text-secondary">
                Danh mục <span className="text-app-danger">*</span>
              </label>
              <Badge variant="neutral" size="sm">
                Tháng áp dụng: {txMonth}/{txYear}
              </Badge>
            </div>

            <Input
              type="search"
              autoComplete="off"
              leftIcon={Search}
              placeholder="Tìm nhanh danh mục…"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            />

            {filteredCategoryCards.length === 0 ? (
              <div className="rounded-xl border border-dashed border-app-border bg-app-soft/50 p-4 text-center text-xs text-app-muted">
                {form.type === 'expense'
                  ? 'Không có danh mục chi nào có ngân sách trong tháng này.'
                  : 'Không tìm thấy danh mục phù hợp.'}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {(showAllCategories
                  ? filteredCategoryCards
                  : filteredCategoryCards.slice(0, 6)
                ).map((c) => {
                  const active = String(form.categoryId) === String(c.id);
                  const categoryBudget =
                    form.type === 'expense'
                      ? budgets.find(
                          (b) =>
                            Number(b.categoryId) === c.id &&
                            Number(b.month) === txMonth &&
                            Number(b.year) === txYear
                        )
                      : null;
                  const categorySpent =
                    form.type === 'expense'
                      ? monthTransactions
                          .filter(
                            (tx) => tx.type === 'expense' && Number(tx.categoryId) === c.id
                          )
                          .reduce((sum, tx) => sum + Number(tx.amount), 0)
                      : 0;
                  const remainingBudget = categoryBudget
                    ? Math.max(0, Number(categoryBudget.amount) - categorySpent)
                    : 0;

                  return (
                    <button
                      key={c.id}
                      type="button"
                      title={c.name}
                      onClick={() => setForm((f) => ({ ...f, categoryId: String(c.id) }))}
                      className="flex flex-col rounded-xl border p-2.5 text-left text-xs transition-all duration-150 ds-focus-ring"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--app-primary-soft)',
                              borderColor: 'var(--app-primary)',
                            }
                          : {
                              backgroundColor: 'var(--app-surface)',
                              borderColor: 'var(--app-border)',
                            }
                      }
                    >
                      <span className="text-lg leading-none">
                        {CATEGORY_EMOJI[c.name] || '💰'}
                      </span>
                      <span className="mt-1.5 line-clamp-2 font-semibold leading-snug text-app-text">
                        {c.name}
                      </span>
                      {active && form.type === 'expense' && categoryBudget && (
                        <span className="mt-1 text-[10px] font-medium ds-tabular text-app-primary">
                          Còn: {formatVND(remainingBudget)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredCategoryCards.length > 6 && !categoryFilter && (
              <button
                type="button"
                onClick={() => setShowAllCategories(!showAllCategories)}
                className="flex w-full items-center justify-center gap-1 py-1.5 text-xs font-semibold text-app-primary transition hover:opacity-80"
              >
                {showAllCategories ? (
                  <>
                    <ChevronUp className="h-4 w-4" />
                    Thu gọn
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    Xem thêm ({filteredCategoryCards.length - 6})
                  </>
                )}
              </button>
            )}
          </div>

          <Input
            label="Ghi chú"
            placeholder="Tùy chọn"
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
          />

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              fullWidth
              onClick={() => {
                setErr('');
                setEditingTx(null);
                setCategoryFilter('');
                setShowAllCategories(false);
                setOpen(false);
              }}
            >
              Hủy
            </Button>
            <Button type="submit" loading={submitting} fullWidth>
              {editingTx ? 'Cập nhật giao dịch' : 'Lưu giao dịch'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        title="Xóa giao dịch"
        description="Bạn có chắc chắn muốn xóa giao dịch này?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              Hủy
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Xóa giao dịch
            </Button>
          </>
        }
      >
        {deleteConfirm && (
          <div className="space-y-2 rounded-xl border border-app-border bg-app-soft/70 p-4 text-sm">
            <p className="flex justify-between gap-2">
              <span className="text-app-muted">Danh mục:</span>
              <span className="font-semibold text-app-text">
                {deleteConfirm.categoryName}
              </span>
            </p>
            <p className="flex justify-between gap-2">
              <span className="text-app-muted">Số tiền:</span>
              <span className="font-bold ds-tabular text-app-text">
                {deleteConfirm.type === 'income' ? '+' : '-'}
                {formatVND(deleteConfirm.amount)}
              </span>
            </p>
            <p className="flex justify-between gap-2">
              <span className="text-app-muted">Ngày:</span>
              <span className="text-app-text">
                {new Date(deleteConfirm.date).toLocaleString('vi-VN')}
              </span>
            </p>
          </div>
        )}
      </Modal>
      {confirmModal}
    </div>
  );
}
