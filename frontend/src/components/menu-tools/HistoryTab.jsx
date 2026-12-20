import {
  ArrowLeftRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  PieChart as PieIcon,
  PiggyBank,
  ReceiptText,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatVND } from '../../utils/format.js';
import {
  clampDateString,
  clampYearMonth,
  getCurrentYear,
  getMaxMonthForYear,
  getTodayDateString,
} from '../../utils/dateLimit.js';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartTooltip,
  EmptyState,
  Input,
  KpiCard,
  LoadingSpinner,
  ProgressBar,
  Select,
  StaggerContainer,
  StaggerItem,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/index.js';

const CHART_COLORS = { income: '#10b981', expense: '#f43f5e' };

const ACTIVITY_TYPE_OPTIONS = [
  { value: 'all', label: 'Tất cả hoạt động' },
  { value: 'transaction', label: 'Giao dịch' },
  { value: 'budget', label: 'Ngân sách' },
  { value: 'wallet', label: 'Ví' },
  { value: 'category', label: 'Danh mục' },
  { value: 'savings', label: 'Tiết kiệm' },
  { value: 'goal', label: 'Mục tiêu tiết kiệm' },
  { value: 'admin', label: 'Quản trị' },
  { value: 'system', label: 'Hệ thống' },
];

const ENTITY_TYPE_LABELS = {
  transaction: 'Giao dịch',
  budget: 'Ngân sách',
  wallet: 'Ví',
  category: 'Danh mục',
  savings: 'Tiết kiệm',
  savings_account: 'Tiết kiệm',
  savings_transfer: 'Tiết kiệm',
  goal: 'Mục tiêu tiết kiệm',
  admin_user: 'Quản trị',
  system: 'Hệ thống',
};

const ENTITY_TYPE_BADGE = {
  transaction: 'savings',
  budget: 'warning',
  wallet: 'income',
  category: 'primary',
  savings: 'info',
  savings_account: 'info',
  savings_transfer: 'info',
  goal: 'success',
  admin_user: 'neutral',
  system: 'neutral',
};

function formatAmount(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toLocaleString('vi-VN');
}

export function HistoryTab({
  historyError,
  scopeLabel,
  historyMode,
  setHistoryMode,
  historyActivityType,
  setHistoryActivityType,
  historyDay,
  setHistoryDay,
  historyMonth,
  setHistoryMonth,
  historyYear,
  setHistoryYear,
  historyRange,
  historyAnalytics,
  historyTransactions,
  historySavingsTransfers,
  historyRows,
  historyTotal,
  historyPage,
  historyLimit,
  historyTxPage,
  historyTxLimit,
  historySavingsPage,
  historySavingsLimit,
  historyLoading,
  loadHistory,
  chartYear,
  setChartYear,
  chartYearOptions,
  chartTotals,
  chartSeries,
  chartLoading,
  chartError,
}) {
  return (
    <div className="space-y-6">
      {historyError && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--app-warning-soft)',
            borderColor: 'var(--app-warning-border)',
            color: 'var(--app-warning-text)',
          }}
        >
          {historyError}
        </div>
      )}

      <div className="flex flex-col gap-3 border-b border-app-border pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-eyebrow uppercase text-app-primary">Đối soát dữ liệu</p>
          <h2 className="mt-1 text-section-title text-app-text">
            Lịch sử & phân tích dòng tiền
          </h2>
          <p className="mt-1 text-sm text-app-muted">
            Theo dõi, đối chiếu và truy vết toàn bộ giao dịch, ngân sách và hoạt động hệ thống.
          </p>
        </div>
        <Badge variant="primary" dot>
          Phạm vi: {scopeLabel}
        </Badge>
      </div>

      <Card variant="soft" padding="sm">
        <div className="mb-3 flex items-center gap-2 text-eyebrow uppercase text-app-muted">
          <Filter className="h-3.5 w-3.5" />
          <span>Bộ lọc dữ liệu</span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <Select
            label="Phạm vi"
            value={historyMode}
            onChange={(e) => setHistoryMode(e.target.value)}
          >
            <option value="all">Tất cả</option>
            <option value="day">Theo ngày</option>
            <option value="month">Theo tháng</option>
            <option value="year">Theo năm</option>
          </Select>

          <Select
            label="Loại hoạt động"
            value={historyActivityType}
            onChange={(e) => setHistoryActivityType(e.target.value)}
          >
            {ACTIVITY_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          {historyMode === 'day' && (
            <Input
              label="Ngày"
              type="date"
              max={getTodayDateString()}
              value={historyDay}
              onChange={(e) => setHistoryDay(clampDateString(e.target.value))}
            />
          )}

          {historyMode === 'month' && (
            <>
              <Select
                label="Tháng"
                value={historyMonth}
                onChange={(e) => {
                  const clamped = clampYearMonth(historyYear, e.target.value);
                  setHistoryMonth(clamped.month);
                }}
              >
                {Array.from({ length: 12 }, (_, i) => {
                  const m = i + 1;
                  return (
                    <option key={m} value={m} disabled={m > getMaxMonthForYear(historyYear)}>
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
                value={historyYear}
                onChange={(e) => {
                  const clamped = clampYearMonth(e.target.value, historyMonth);
                  setHistoryYear(clamped.year);
                  setHistoryMonth(clamped.month);
                }}
              />
            </>
          )}

          {historyMode === 'year' && (
            <Input
              label="Năm"
              type="number"
              min={2000}
              max={getCurrentYear()}
              value={historyYear}
              onChange={(e) => {
                const clamped = clampYearMonth(e.target.value, 1);
                setHistoryYear(clamped.year);
              }}
            />
          )}

          <Button onClick={() => loadHistory(1, 1, 1)} fullWidth>
            Áp dụng
          </Button>
        </div>

        {historyRange && (historyRange.dateFrom || historyRange.dateTo) && (
          <p className="mt-3 border-t border-app-border pt-2.5 text-xs text-app-muted">
            Khoảng dữ liệu phân tích:{' '}
            <span className="font-mono font-medium text-app-text">
              {historyRange.dateFrom && historyRange.dateTo
                ? `${historyRange.dateFrom} → ${historyRange.dateTo}`
                : historyRange.dateFrom || historyRange.dateTo}
            </span>
          </p>
        )}
      </Card>

      {historyAnalytics && (
        <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StaggerItem>
            <KpiCard
              tone="income"
              label="Tổng thu"
              icon={TrendingUp}
              value={formatVND(historyAnalytics.totalIncome)}
              footer={`Chiếm ${historyAnalytics.incomeSharePct ?? 0}% dòng tiền`}
            />
          </StaggerItem>
          <StaggerItem>
            <KpiCard
              tone="expense"
              label="Tổng chi"
              icon={TrendingDown}
              value={formatVND(historyAnalytics.totalExpense)}
              footer={`Chiếm ${historyAnalytics.expenseSharePct ?? 0}% dòng tiền`}
            />
          </StaggerItem>
          <StaggerItem>
            <KpiCard
              tone={historyAnalytics.net >= 0 ? 'savings' : 'warning'}
              label="Chênh lệch"
              icon={Scale}
              value={`${historyAnalytics.net >= 0 ? '+' : ''}${formatVND(historyAnalytics.net)}`}
              footer={`Tỷ số thu ÷ chi: ${
                historyAnalytics.incomeToExpenseRatio != null
                  ? historyAnalytics.incomeToExpenseRatio
                  : '—'
              }`}
            />
          </StaggerItem>
          <StaggerItem>
            <KpiCard
              tone="primary"
              label="Số giao dịch"
              icon={ReceiptText}
              value={Number(historyAnalytics.transactionCount).toLocaleString('vi-VN')}
              footer="Trong phạm vi đã chọn"
            />
          </StaggerItem>
        </StaggerContainer>
      )}

      {historyAnalytics && (
        <Card variant="glass" padding="none" className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-app-border px-5 py-4 sm:px-6">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--app-primary-soft)',
                borderColor: 'var(--app-primary-border)',
                color: 'var(--app-primary)',
              }}
            >
              <PieIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-section-title text-app-text">Cơ cấu thu / chi</h3>
              <p className="text-xs text-app-muted">
                Tỷ trọng dòng tiền và top danh mục đóng góp
              </p>
            </div>
          </div>

          <div className="grid divide-y divide-app-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            <div className="p-5 sm:p-6">
              <p className="text-eyebrow uppercase text-app-muted">Tỷ trọng tổng thể</p>
              {historyAnalytics.totalIncome > 0 || historyAnalytics.totalExpense > 0 ? (
                <div className="mt-3 h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Thu', value: historyAnalytics.totalIncome },
                          { name: 'Chi', value: historyAnalytics.totalExpense },
                        ]}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={86}
                        paddingAngle={3}
                        stroke="var(--app-surface)"
                        strokeWidth={2}
                      >
                        <Cell fill={CHART_COLORS.income} />
                        <Cell fill={CHART_COLORS.expense} />
                      </Pie>
                      <Tooltip content={<ChartTooltip valueFormatter={formatVND} />} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-12 text-center text-sm text-app-muted">
                  Chưa có dữ liệu thu/chi.
                </p>
              )}
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <p className="text-eyebrow uppercase text-app-muted">Top danh mục chi</p>
                <Badge variant="neutral" size="sm">
                  {(historyAnalytics.expenseByCategory || []).length} mục
                </Badge>
              </div>
              <ul className="mt-4 space-y-3">
                {(historyAnalytics.expenseByCategory || []).map((c, idx) => {
                  const max = Math.max(
                    ...(historyAnalytics.expenseByCategory || []).map((x) => Number(x.value)),
                    1
                  );
                  return (
                    <li key={c.categoryId} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-app-text">
                          {idx + 1}. {c.name}
                        </span>
                        <span
                          className="shrink-0 font-semibold ds-tabular"
                          style={{ color: 'var(--app-expense-text)' }}
                        >
                          {formatVND(c.value)}
                        </span>
                      </div>
                      <ProgressBar value={Number(c.value)} max={max} variant="expense" size="sm" />
                    </li>
                  );
                })}
                {(!historyAnalytics.expenseByCategory ||
                  historyAnalytics.expenseByCategory.length === 0) && (
                  <li className="text-sm text-app-muted">Chưa có chi tiêu.</li>
                )}
              </ul>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <p className="text-eyebrow uppercase text-app-muted">Top danh mục thu</p>
                <Badge variant="neutral" size="sm">
                  {(historyAnalytics.incomeByCategory || []).length} mục
                </Badge>
              </div>
              <ul className="mt-4 space-y-3">
                {(historyAnalytics.incomeByCategory || []).map((c, idx) => {
                  const max = Math.max(
                    ...(historyAnalytics.incomeByCategory || []).map((x) => Number(x.value)),
                    1
                  );
                  return (
                    <li key={c.categoryId} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-app-text">
                          {idx + 1}. {c.name}
                        </span>
                        <span
                          className="shrink-0 font-semibold ds-tabular"
                          style={{ color: 'var(--app-income-text)' }}
                        >
                          {formatVND(c.value)}
                        </span>
                      </div>
                      <ProgressBar value={Number(c.value)} max={max} variant="income" size="sm" />
                    </li>
                  );
                })}
                {(!historyAnalytics.incomeByCategory ||
                  historyAnalytics.incomeByCategory.length === 0) && (
                  <li className="text-sm text-app-muted">Chưa có thu nhập.</li>
                )}
              </ul>
            </div>
          </div>
        </Card>
      )}

      <Card variant="glass" padding="none" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--app-primary-soft)',
                borderColor: 'var(--app-primary-border)',
                color: 'var(--app-primary)',
              }}
            >
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-section-title text-app-text">Sơ đồ thu chi theo năm</h3>
              <p className="text-xs text-app-muted">
                Biến động dòng tiền theo 12 tháng của năm được chọn
              </p>
            </div>
          </div>
          <div className="w-28">
            <Select
              aria-label="Chọn năm"
              value={chartYear}
              onChange={(e) => setChartYear(Number(e.target.value))}
            >
              {chartYearOptions.map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid divide-y divide-app-border border-b border-app-border bg-app-soft/40 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-3.5">
            <p className="text-eyebrow uppercase text-app-muted">Tổng thu năm {chartYear}</p>
            <p
              className="mt-1 text-lg font-bold ds-tabular"
              style={{ color: 'var(--app-income-text)' }}
            >
              {formatVND(chartTotals.income)}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-eyebrow uppercase text-app-muted">Tổng chi năm {chartYear}</p>
            <p
              className="mt-1 text-lg font-bold ds-tabular"
              style={{ color: 'var(--app-expense-text)' }}
            >
              {formatVND(chartTotals.expense)}
            </p>
          </div>
          <div className="px-5 py-3.5">
            <p className="text-eyebrow uppercase text-app-muted">Chênh lệch năm {chartYear}</p>
            <p
              className="mt-1 text-lg font-bold ds-tabular"
              style={{
                color:
                  chartTotals.income - chartTotals.expense >= 0
                    ? 'var(--app-savings-text)'
                    : 'var(--app-warning-text)',
              }}
            >
              {chartTotals.income - chartTotals.expense >= 0 ? '+' : ''}
              {formatVND(chartTotals.income - chartTotals.expense)}
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {chartError && (
            <p className="mb-3 text-xs font-medium" style={{ color: 'var(--app-warning-text)' }}>
              {chartError}
            </p>
          )}
          {chartLoading ? (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner label="Đang tải biểu đồ..." />
            </div>
          ) : chartTotals.income === 0 && chartTotals.expense === 0 ? (
            <EmptyState
              icon={BarChart3}
              title={`Năm ${chartYear} chưa có giao dịch thu / chi`}
              className="py-10"
            />
          ) : (
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSeries} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                    tickLine={false}
                    axisLine={{ stroke: 'var(--app-border)' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--app-text-muted)' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      v >= 1e6
                        ? `${(v / 1e6).toFixed(1)}M`
                        : v >= 1e3
                          ? `${(v / 1e3).toFixed(0)}k`
                          : String(v)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--app-primary-soft)' }}
                    content={
                      <ChartTooltip
                        valueFormatter={(v) => formatVND(v)}
                      />
                    }
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar
                    dataKey="income"
                    name="Thu nhập"
                    fill={CHART_COLORS.income}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="expense"
                    name="Chi tiêu"
                    fill={CHART_COLORS.expense}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </Card>

      {historyAnalytics?.savings && (
        <Card variant="glass" padding="none" className="overflow-hidden">
          <div className="flex items-center gap-3 border-b border-app-border px-5 py-4 sm:px-6">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--app-savings-soft)',
                borderColor: 'var(--app-savings-border)',
                color: 'var(--app-savings)',
              }}
            >
              <PiggyBank className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-section-title text-app-text">Dòng tiền tiết kiệm</h3>
              <p className="text-xs text-app-muted">
                Nạp và rút giữa ví với quỹ tiết kiệm trong phạm vi đã chọn
              </p>
            </div>
          </div>
          <div className="grid divide-y divide-app-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-eyebrow uppercase text-app-muted">Nạp vào quỹ</p>
              <p className="mt-1.5 text-xl font-bold ds-tabular text-app-primary">
                {formatVND(historyAnalytics.savings.deposit)}
              </p>
            </div>
            <div className="p-5">
              <p className="text-eyebrow uppercase text-app-muted">Rút về ví</p>
              <p
                className="mt-1.5 text-xl font-bold ds-tabular"
                style={{ color: 'var(--app-income-text)' }}
              >
                {formatVND(historyAnalytics.savings.withdraw)}
              </p>
            </div>
            <div className="p-5">
              <p className="text-eyebrow uppercase text-app-muted">Ròng (nạp − rút)</p>
              <p
                className="mt-1.5 text-xl font-bold ds-tabular"
                style={{
                  color:
                    historyAnalytics.savings.netFlow >= 0
                      ? 'var(--app-savings-text)'
                      : 'var(--app-warning-text)',
                }}
              >
                {historyAnalytics.savings.netFlow >= 0 ? '+' : ''}
                {formatVND(historyAnalytics.savings.netFlow)}
              </p>
            </div>
          </div>
        </Card>
      )}

      <Card variant="glass" padding="none" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <ReceiptText className="h-5 w-5 text-app-savings" />
            <div>
              <h3 className="text-section-title text-app-text">Sổ giao dịch thu / chi</h3>
              <p className="text-xs text-app-muted">
                Danh sách chi tiết các bút toán trong phạm vi đã chọn
              </p>
            </div>
          </div>
          <Badge variant="neutral" className="ds-tabular">
            {Number(historyTransactions.total).toLocaleString('vi-VN')} bản ghi
          </Badge>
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {!historyLoading && historyTransactions.rows.length === 0 ? (
              <TableEmpty colSpan={6} message="Không có giao dịch trong khoảng này." />
            ) : (
              historyTransactions.rows.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap ds-tabular">
                    {new Date(t.date).toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell className="font-medium text-app-text">{t.walletName}</TableCell>
                  <TableCell>{t.categoryName}</TableCell>
                  <TableCell>
                    <Badge variant={t.type === 'income' ? 'income' : 'expense'} size="sm">
                      {t.type === 'income' ? 'Thu' : 'Chi'}
                    </Badge>
                  </TableCell>
                  <TableCell
                    align="right"
                    numeric
                    style={{
                      color:
                        t.type === 'income'
                          ? 'var(--app-income-text)'
                          : 'var(--app-expense-text)',
                    }}
                  >
                    {t.type === 'income' ? '+' : '−'}
                    {formatVND(t.amount)}
                  </TableCell>
                  <TableCell className="max-w-[260px] truncate text-app-muted">
                    {t.note || '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-app-border bg-app-soft/40 px-5 py-3 text-xs text-app-muted sm:flex-row">
          <span className="ds-tabular">
            Trang <strong className="text-app-text">{historyTxPage}</strong>
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={ChevronLeft}
              disabled={historyTxPage <= 1 || historyLoading}
              onClick={() => loadHistory(historyPage, historyTxPage - 1, historySavingsPage)}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              rightIcon={ChevronRight}
              disabled={
                historyTxPage * historyTxLimit >= historyTransactions.total || historyLoading
              }
              onClick={() => loadHistory(historyPage, historyTxPage + 1, historySavingsPage)}
            >
              Sau
            </Button>
          </div>
        </div>
      </Card>

      <Card variant="glass" padding="none" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <ArrowLeftRight className="h-5 w-5 text-app-primary" />
            <div>
              <h3 className="text-section-title text-app-text">Sổ chuyển tiết kiệm</h3>
              <p className="text-xs text-app-muted">
                Lịch sử nạp / rút giữa ví và quỹ tiết kiệm
              </p>
            </div>
          </div>
          <Badge variant="neutral" className="ds-tabular">
            {Number(historySavingsTransfers.total).toLocaleString('vi-VN')} bản ghi
          </Badge>
        </div>

        <Table containerClassName="rounded-none border-0">
          <TableHeader>
            <TableRow hoverable={false}>
              <TableHead>Thời gian</TableHead>
              <TableHead>Hướng</TableHead>
              <TableHead>Ví</TableHead>
              <TableHead>Quỹ</TableHead>
              <TableHead align="right">Số tiền</TableHead>
              <TableHead>Ghi chú</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!historyLoading && historySavingsTransfers.rows.length === 0 ? (
              <TableEmpty colSpan={6} message="Không có chuyển tiết kiệm trong khoảng này." />
            ) : (
              historySavingsTransfers.rows.map((st) => (
                <TableRow key={st.id}>
                  <TableCell className="whitespace-nowrap ds-tabular">
                    {new Date(st.date).toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={st.direction === 'deposit' ? 'primary' : 'income'}
                      size="sm"
                    >
                      {st.direction === 'deposit' ? 'Ví → Quỹ' : 'Quỹ → Ví'}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium text-app-text">{st.walletName}</TableCell>
                  <TableCell>{st.savingsName}</TableCell>
                  <TableCell align="right" numeric>
                    {formatVND(st.amount)}
                  </TableCell>
                  <TableCell className="max-w-[260px] truncate text-app-muted">
                    {st.note || '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-app-border bg-app-soft/40 px-5 py-3 text-xs text-app-muted sm:flex-row">
          <span className="ds-tabular">
            Trang <strong className="text-app-text">{historySavingsPage}</strong>
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={ChevronLeft}
              disabled={historySavingsPage <= 1 || historyLoading}
              onClick={() => loadHistory(historyPage, historyTxPage, historySavingsPage - 1)}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              rightIcon={ChevronRight}
              disabled={
                historySavingsPage * historySavingsLimit >= historySavingsTransfers.total ||
                historyLoading
              }
              onClick={() => loadHistory(historyPage, historyTxPage, historySavingsPage + 1)}
            >
              Sau
            </Button>
          </div>
        </div>
      </Card>

      <Card variant="glass" padding="none" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-app-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-app-primary" />
            <div>
              <h3 className="text-section-title text-app-text">Nhật ký hoạt động</h3>
              <p className="text-xs text-app-muted">
                Mọi thao tác hệ thống được ghi lại theo thứ tự thời gian
              </p>
            </div>
          </div>
          <Badge variant="neutral" className="ds-tabular">
            {Number(historyTotal).toLocaleString('vi-VN')} bản ghi
          </Badge>
        </div>

        <div className="p-5 sm:p-6">
          {historyRows.length > 0 ? (
            <ol className="relative ml-2 space-y-4 border-l border-app-border pl-6">
              {historyRows.map((item, idx) => {
                const entityLabel = ENTITY_TYPE_LABELS[item.entityType] || item.entityType;
                const badgeVariant = ENTITY_TYPE_BADGE[item.entityType] || 'neutral';
                return (
                  <li key={`${item.entityType}-${item.id}-${idx}`} className="relative">
                    <span
                      className="absolute -left-[29px] top-2 h-2.5 w-2.5 rounded-full ring-4 ring-app-surface"
                      style={{ backgroundColor: 'var(--app-primary)' }}
                    />
                    <div className="rounded-xl border border-app-border bg-app-surface/80 p-3.5 transition-colors hover:bg-app-soft">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={badgeVariant} size="sm">
                            {entityLabel}
                          </Badge>
                          <p className="text-sm font-semibold text-app-text">{item.title}</p>
                        </div>
                        <span className="whitespace-nowrap text-xs ds-tabular text-app-muted">
                          {new Date(item.occurredAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      {item.details && (
                        <p className="mt-1.5 text-sm text-app-text-secondary">{item.details}</p>
                      )}
                      {item.amount != null && Number(item.amount) > 0 && (
                        <p className="mt-1.5 text-sm font-bold ds-tabular text-app-text">
                          {formatAmount(item.amount)} đ
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : historyLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner label="Đang tải lịch sử..." />
            </div>
          ) : (
            <EmptyState icon={Clock} title="Không có dữ liệu lịch sử" className="py-8" />
          )}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-app-border bg-app-soft/40 px-5 py-3 text-xs text-app-muted sm:flex-row">
          <span className="ds-tabular">
            Trang <strong className="text-app-text">{historyPage}</strong>
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={ChevronLeft}
              disabled={historyPage <= 1}
              onClick={() => loadHistory(historyPage - 1, historyTxPage, historySavingsPage)}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              rightIcon={ChevronRight}
              disabled={historyPage * historyLimit >= historyTotal}
              onClick={() => loadHistory(historyPage + 1, historyTxPage, historySavingsPage)}
            >
              Sau
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
