import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  Plus,
  Target,
  Trash2,
  Wallet2,
} from 'lucide-react';
import api from '../services/api.js';
import { formatNumberInput, formatVND, unformatNumberInput } from '../utils/format.js';
import {
  clampYearMonth,
  getCurrentYear,
  getMaxMonthForYear,
} from '../utils/dateLimit.js';
import { useConfirm } from '../hooks/useConfirm.jsx';
import { useRealtime } from '../hooks/useRealtime.jsx';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/index.js';

export function Budget() {
  const { confirm, confirmModal } = useConfirm();
  const defaultMonth = String(new Date().getMonth() + 1);
  const defaultYear = String(new Date().getFullYear());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [budgetInsights, setBudgetInsights] = useState(null);
  const [form, setForm] = useState({
    categoryId: '',
    walletId: '',
    amount: '',
    month: defaultMonth,
    year: defaultYear,
  });
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get('/budgets');
      setRows(data || []);
    } finally {
      setLoading(false);
    }
  };

  const loadBudgetInsights = async () => {
    try {
      const { data } = await api.get('/dashboard/budget-insights');
      setBudgetInsights(data || null);
    } catch (ex) {
      console.error('Error loading budget insights:', ex);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    (async () => {
      const [catRes, walletRes] = await Promise.all([
        api.get('/categories'),
        api.get('/wallets'),
      ]);
      setCategories((catRes.data || []).filter((c) => c.type === 'expense'));
      setWallets(walletRes.data || []);
    })();
    load();
    loadBudgetInsights();
  }, []);

  useRealtime(['budgets', 'transactions', 'categories', 'wallets'], () => {
    load();
    loadBudgetInsights();
  });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    const amount = Number(unformatNumberInput(form.amount));
    const month = Number(form.month);
    const year = Number(form.year);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErr('Số tiền ngân sách phải lớn hơn 0');
      return;
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      setErr('Tháng không hợp lệ');
      return;
    }
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      setErr('Năm phải nằm trong khoảng 2000 - 2100');
      return;
    }
    try {
      setSubmitting(true);
      await api.post('/budgets', {
        categoryId: Number(form.categoryId),
        walletId: Number(form.walletId),
        amount,
        month,
        year,
      });
      setForm({
        categoryId: '',
        walletId: '',
        amount: '',
        month: defaultMonth,
        year: defaultYear,
      });
      await Promise.all([load(), loadBudgetInsights()]);
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể tạo ngân sách');
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id) => {
    setErr('');
    const ok = await confirm({
      title: 'Xác nhận xóa ngân sách',
      message: 'Bạn có muốn xóa ngân sách này không?',
      confirmText: 'Xóa ngân sách',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/budgets/${id}`);
      await Promise.all([load(), loadBudgetInsights()]);
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể xóa ngân sách');
    }
  };

  const openDetail = async (id) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/budgets/${id}/details`);
      setDetailData(data);
    } catch (ex) {
      setDetailData(null);
      setErr(ex.response?.data?.message || 'Không tải được chi tiết ngân sách');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ngân sách"
        actions={
          budgetInsights && (
            <Badge variant="primary" dot>
              Tháng {budgetInsights.month}/{budgetInsights.year}
            </Badge>
          )
        }
      />

      <Card variant="glass">
        <CardHeader bordered>
          <div>
            <CardTitle>Tạo ngân sách</CardTitle>
          </div>
        </CardHeader>

        {err && (
          <div
            className="mb-4 rounded-xl border px-4 py-3 text-sm font-medium"
            style={{
              backgroundColor: 'var(--app-warning-soft)',
              borderColor: 'var(--app-warning-border)',
              color: 'var(--app-warning-text)',
            }}
          >
            {err}
          </div>
        )}

        <form
          onSubmit={submit}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
        >
          <Select
            required
            label="Danh mục chi"
            placeholder="Chọn danh mục"
            value={form.categoryId}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            required
            label="Ví liên kết"
            placeholder="Chọn ví"
            value={form.walletId}
            onChange={(e) => setForm((f) => ({ ...f, walletId: e.target.value }))}
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} - {formatVND(w.balance)}
              </option>
            ))}
          </Select>

          <Input
            required
            label="Số tiền (VNĐ)"
            type="text"
            inputMode="numeric"
            placeholder="Ví dụ: 3,000,000"
            value={form.amount}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                amount: formatNumberInput(e.target.value),
              }))
            }
          />

          <Select
            label="Tháng"
            value={form.month}
            onChange={(e) => {
              const clamped = clampYearMonth(form.year, e.target.value);
              setForm((f) => ({ ...f, month: String(clamped.month) }));
            }}
          >
            {Array.from({ length: 12 }, (_, i) => {
              const m = i + 1;
              const disabled = m > getMaxMonthForYear(form.year);
              return (
                <option key={m} value={m} disabled={disabled}>
                  Tháng {m}
                </option>
              );
            })}
          </Select>

          <Input
            label="Năm"
            type="number"
            min={2000}
            max={getCurrentYear()}
            value={form.year}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                setForm((f) => ({ ...f, year: '' }));
                return;
              }
              const clamped = clampYearMonth(raw, form.month);
              setForm((f) => ({
                ...f,
                year: String(clamped.year),
                month: String(clamped.month),
              }));
            }}
          />

          <Button type="submit" loading={submitting} leftIcon={Plus} fullWidth>
            Lưu ngân sách
          </Button>
        </form>
      </Card>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <SkeletonCard key={i} rows={3} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Chưa có ngân sách nào"
        />
      ) : (
        <StaggerContainer className="grid gap-4 md:grid-cols-2">
          {rows.map((b) => {
            const pct = Number(b.percentUsed || 0);
            return (
              <StaggerItem key={b.id}>
                <Card
                  variant="glass"
                  className="h-full ds-hover-lift"
                  style={
                    b.exceeded
                      ? { borderColor: 'var(--app-danger-border)' }
                      : undefined
                  }
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-bold text-app-text">
                          {b.categoryName}
                        </h3>
                        <Badge variant="neutral" size="sm">
                          Tháng {b.month}/{b.year}
                        </Badge>
                        {b.exceeded && (
                          <Badge variant="danger" size="sm" dot>
                            Vượt mức
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-app-muted">
                        <Wallet2 className="h-3.5 w-3.5" />
                        <span>Ví: {b.walletName || 'Không xác định'}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={Eye}
                        onClick={() => openDetail(b.id)}
                      >
                        Chi tiết
                      </Button>
                      <Button
                        variant="danger-soft"
                        size="icon-sm"
                        aria-label="Xóa ngân sách"
                        onClick={() => remove(b.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-app-border bg-app-soft/70 p-3 text-xs">
                    <div>
                      <p className="text-app-muted">Kế hoạch</p>
                      <p className="mt-0.5 font-bold ds-tabular text-app-text">
                        {formatVND(b.amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-app-muted">Đã chi</p>
                      <p
                        className="mt-0.5 font-bold ds-tabular"
                        style={{ color: 'var(--app-expense-text)' }}
                      >
                        {formatVND(b.spent)}
                      </p>
                    </div>
                    <div>
                      <p className="text-app-muted">Còn lại</p>
                      <p
                        className="mt-0.5 font-bold ds-tabular"
                        style={{
                          color: b.exceeded
                            ? 'var(--app-danger-text)'
                            : 'var(--app-income-text)',
                        }}
                      >
                        {formatVND(b.remaining)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <ProgressBar
                      value={pct}
                      max={100}
                      variant="auto"
                      size="md"
                      showValue
                      label="Tiến độ sử dụng"
                    />
                  </div>

                  {b.warning && (
                    <div
                      className="mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--app-warning-soft)',
                        borderColor: 'var(--app-warning-border)',
                        color: 'var(--app-warning-text)',
                      }}
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{b.warning}</span>
                    </div>
                  )}
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      )}

      {budgetInsights && (
        <Card variant="glass" padding="none" className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'var(--app-warning-soft)',
                  borderColor: 'var(--app-warning-border)',
                  color: 'var(--app-warning)',
                }}
              >
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-section-title text-app-text">
                  Gợi ý chi tiêu theo từng khoản ngân sách
                </h2>
                <p className="text-xs text-app-muted">
                  Phân tích tiến độ và định mức chi tiêu trung bình mỗi ngày
                </p>
              </div>
            </div>
            <Badge variant="neutral">
              Tháng {budgetInsights?.month}/{budgetInsights?.year}
            </Badge>
          </div>

          <Table containerClassName="rounded-none border-0">
            <TableHeader>
              <TableRow hoverable={false}>
                <TableHead>Danh mục</TableHead>
                <TableHead align="right">Kế hoạch</TableHead>
                <TableHead align="right">Đã chi</TableHead>
                <TableHead align="right">Còn lại</TableHead>
                <TableHead align="right">% đã dùng</TableHead>
                <TableHead align="right">TB/ngày thực tế</TableHead>
                <TableHead align="right">Nên chi từ hôm nay</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(budgetInsights?.categories || []).length === 0 ? (
                <TableEmpty
                  colSpan={7}
                  icon={Target}
                  message="Chưa có khoản ngân sách nào trong tháng này."
                />
              ) : (
                (budgetInsights?.categories || []).map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-semibold text-app-text">
                      {c.categoryName}
                    </TableCell>
                    <TableCell align="right" numeric>
                      {formatVND(c.amount)}
                    </TableCell>
                    <TableCell
                      align="right"
                      numeric
                      style={{ color: 'var(--app-expense-text)' }}
                    >
                      {formatVND(c.spent)}
                    </TableCell>
                    <TableCell
                      align="right"
                      numeric
                      style={{ color: 'var(--app-income-text)' }}
                    >
                      {formatVND(c.remaining)}
                    </TableCell>
                    <TableCell align="right" numeric>
                      <Badge
                        variant={
                          c.percentUsed >= 90
                            ? 'danger'
                            : c.percentUsed >= 60
                              ? 'warning'
                              : 'success'
                        }
                        size="sm"
                      >
                        {Number(c.percentUsed || 0).toFixed(1)}%
                      </Badge>
                    </TableCell>
                    <TableCell align="right" numeric>
                      {formatVND(c.dailyPlan?.avgSpentPerDay || 0)}
                    </TableCell>
                    <TableCell align="right" numeric className="font-bold text-app-primary">
                      {formatVND(c.dailyPlan?.suggestedPerDayFromNow || 0)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title="Chi tiết ngân sách"
        description={
          detailData?.budget
            ? `${detailData.budget.categoryName} · Tháng ${detailData.budget.month}/${detailData.budget.year}`
            : undefined
        }
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setDetailOpen(false)}>
            Đóng
          </Button>
        }
      >
        {detailLoading ? (
          <div className="flex items-center justify-center py-10">
            <LoadingSpinner label="Đang tải chi tiết ngân sách..." />
          </div>
        ) : detailData?.budget ? (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-2xl border border-app-border bg-app-soft/70 p-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-app-muted">Ví liên kết</p>
                <p className="mt-1 font-semibold text-app-text">
                  {detailData.budget.walletName || 'Không xác định'}
                </p>
              </div>
              <div>
                <p className="text-xs text-app-muted">Ngân sách</p>
                <p className="mt-1 font-bold ds-tabular text-app-text">
                  {formatVND(detailData.budget.amount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-app-muted">Đã chi</p>
                <p
                  className="mt-1 font-bold ds-tabular"
                  style={{ color: 'var(--app-expense-text)' }}
                >
                  {formatVND(detailData.budget.spent)}
                </p>
              </div>
              <div>
                <p className="text-xs text-app-muted">Còn lại</p>
                <p
                  className="mt-1 font-bold ds-tabular"
                  style={{ color: 'var(--app-income-text)' }}
                >
                  {formatVND(detailData.budget.remaining)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-semibold text-app-text">
                Giao dịch thuộc ngân sách
              </h4>
              <Table>
                <TableHeader>
                  <TableRow hoverable={false}>
                    <TableHead>Ngày</TableHead>
                    <TableHead>Ví</TableHead>
                    <TableHead>Ghi chú</TableHead>
                    <TableHead align="right">Số tiền</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!detailData.transactions?.length ? (
                    <TableEmpty
                      colSpan={4}
                      message="Chưa có khoản chi nào trong ngân sách này."
                    />
                  ) : (
                    detailData.transactions.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="whitespace-nowrap">
                          {new Date(t.date).toLocaleString('vi-VN')}
                        </TableCell>
                        <TableCell>{t.walletName}</TableCell>
                        <TableCell className="text-app-muted">{t.note || '—'}</TableCell>
                        <TableCell
                          align="right"
                          numeric
                          style={{ color: 'var(--app-expense-text)' }}
                        >
                          {formatVND(t.amount)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Target}
            title="Không có dữ liệu"
            description="Không tìm thấy thông tin chi tiết cho ngân sách này."
          />
        )}
      </Modal>

      {confirmModal}
    </div>
  );
}
