import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Lightbulb,
  PiggyBank,
  Plus,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api.js';
import { REPORT_COLORS, formatAxisCompact } from '../components/reports/reportHelpers.js';
import {
  formatNumberInput,
  formatVND,
  nowLocalDateTime,
  unformatNumberInput,
} from '../utils/format.js';
import { useConfirm } from '../hooks/useConfirm.jsx';
import { useRealtime } from '../hooks/useRealtime.jsx';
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
  Tabs,
} from '../components/ui/index.js';

const initialTransferForm = {
  walletId: '',
  savingsId: '',
  direction: 'deposit',
  amount: '',
  note: '',
  date: nowLocalDateTime(),
};

const initialGoalForm = {
  walletId: '',
  name: '',
  targetAmount: '',
  targetDate: '',
};

const MAIN_TABS = [
  { value: 'accounts', label: 'Quỹ tiết kiệm', icon: PiggyBank },
  { value: 'goals', label: 'Mục tiêu', icon: Target },
];

const GOAL_STATUS_TABS = [
  { value: 'active', label: 'Đang thực hiện' },
  { value: 'completed', label: 'Đã hoàn thành' },
];

export function Savings() {
  const { confirm, confirmModal } = useConfirm();
  const [activeTab, setActiveTab] = useState('accounts');

  // Savings Accounts state
  const [wallets, setWallets] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [transferTotal, setTransferTotal] = useState(0);
  const [transferPage, setTransferPage] = useState(1);
  const [newName, setNewName] = useState('Quỹ tiết kiệm');
  const [newBalance, setNewBalance] = useState('0');
  const [transferForm, setTransferForm] = useState(initialTransferForm);

  // Goals state
  const [goals, setGoals] = useState([]);
  const [goalDashboard, setGoalDashboard] = useState(null);
  const [goalAnalysis, setGoalAnalysis] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [transactionType, setTransactionType] = useState('deposit');
  const [goalForm, setGoalForm] = useState(initialGoalForm);
  const [goalFormErrors, setGoalFormErrors] = useState({});
  const [goalStatusFilter, setGoalStatusFilter] = useState('active');
  const [transactionForm, setTransactionForm] = useState({ amount: '', note: '' });
  const [transactionFormErrors, setTransactionFormErrors] = useState({});
  const [goalTransactions, setGoalTransactions] = useState([]);

  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const loadBase = async () => {
    const [w, a] = await Promise.all([api.get('/wallets'), api.get('/savings/accounts')]);
    setWallets(w.data || []);
    setAccounts(a.data || []);
    setTransferForm((f) => ({
      ...f,
      walletId: f.walletId || (w.data?.[0] ? String(w.data[0].id) : ''),
      savingsId: f.savingsId || (a.data?.[0] ? String(a.data[0].id) : ''),
    }));
  };

  const loadTransfers = async (page = transferPage) => {
    const { data } = await api.get('/savings/transfers', {
      params: { page, limit: 15 },
    });
    setTransfers(data.rows || []);
    setTransferTotal(data.total || 0);
    setTransferPage(data.page || page);
  };

  const loadGoals = async () => {
    setLoading(true);
    try {
      const [g, d, a] = await Promise.all([
        api.get('/goals', { params: { status: goalStatusFilter } }),
        api.get('/goals/dashboard'),
        api.get('/reports/goal-analysis').catch(() => ({ data: null })),
      ]);
      const freshGoals = g.data || [];
      setGoals(freshGoals);
      setGoalDashboard(d.data || null);
      setGoalAnalysis(a?.data || null);
      return freshGoals;
    } catch (ex) {
      console.error('Error loading goals:', ex);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const loadGoalTransactions = async (goalId) => {
    try {
      const { data } = await api.get(`/goals/${goalId}/transactions`);
      setGoalTransactions(data || []);
    } catch (ex) {
      console.error('Error loading goal transactions:', ex);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    (async () => {
      await loadBase();
      await loadTransfers(1);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === 'goals') {
      loadGoals();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, goalStatusFilter]);

  useRealtime(['savings', 'goals', 'wallets'], async () => {
    await Promise.all([loadBase(), loadTransfers(transferPage)]);
    if (activeTab === 'goals') {
      const freshGoals = await loadGoals();
      if (selectedGoal) {
        const updated = freshGoals.find((g) => g.id === selectedGoal.id);
        if (updated) {
          setSelectedGoal(updated);
          await loadGoalTransactions(updated.id);
        }
      }
    }
  });

  const createAccount = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const trimmedName = newName.trim();
    const openingBalance = Number(unformatNumberInput(newBalance));
    if (!trimmedName) {
      setErr('Tên quỹ tiết kiệm không được để trống');
      return;
    }
    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      setErr('Số dư ban đầu phải lớn hơn hoặc bằng 0');
      return;
    }
    try {
      await api.post('/savings/accounts', {
        name: trimmedName,
        balance: openingBalance,
      });
      setMsg('Đã tạo quỹ tiết kiệm.');
      setNewName('');
      setNewBalance('');
      await loadBase();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể tạo quỹ tiết kiệm');
    }
  };

  const createTransfer = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const amount = Number(unformatNumberInput(transferForm.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      setErr('Số tiền chuyển phải lớn hơn 0');
      return;
    }
    const selectedWallet = wallets.find(
      (w) => Number(w.id) === Number(transferForm.walletId)
    );
    if (
      transferForm.direction === 'deposit' &&
      selectedWallet &&
      amount > Number(selectedWallet.balance)
    ) {
      setErr('Số tiền nạp quỹ đang vượt hạn mức số dư ví');
      return;
    }
    try {
      await api.post('/savings/transfers', {
        walletId: Number(transferForm.walletId),
        savingsId: Number(transferForm.savingsId),
        direction: transferForm.direction,
        amount,
        note: transferForm.note || undefined,
        date: transferForm.date ? new Date(transferForm.date).toISOString() : undefined,
      });
      setMsg('Đã ghi nhận giao dịch tiết kiệm.');
      setTransferForm({
        ...initialTransferForm,
        date: nowLocalDateTime(),
      });
      await loadBase();
      await loadTransfers(transferPage);
    } catch (ex) {
      setErr(
        ex.response?.data?.error ||
          ex.response?.data?.message ||
          'Không thể tạo giao dịch tiết kiệm'
      );
    }
  };

  const createGoal = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setGoalFormErrors({});
    const trimmedName = goalForm.name.trim();
    const targetAmount = Number(unformatNumberInput(goalForm.targetAmount));
    if (!trimmedName) {
      setGoalFormErrors({ name: 'Tên mục tiêu không được để trống' });
      return;
    }
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      setGoalFormErrors({ targetAmount: 'Số tiền mục tiêu phải lớn hơn 0' });
      return;
    }
    if (!goalForm.walletId) {
      setGoalFormErrors({ walletId: 'Vui lòng chọn ví' });
      return;
    }
    if (!goalForm.targetDate) {
      setGoalFormErrors({ targetDate: 'Ngày hoàn thành không được để trống' });
      return;
    }
    const targetDate = new Date(goalForm.targetDate);
    if (targetDate <= new Date()) {
      setGoalFormErrors({ targetDate: 'Ngày hoàn thành phải là ngày trong tương lai' });
      return;
    }
    try {
      await api.post('/goals', {
        walletId: Number(goalForm.walletId),
        name: trimmedName,
        targetAmount,
        targetDate: targetDate.toISOString(),
      });
      setMsg('Đã tạo mục tiêu tiết kiệm.');
      setGoalForm(initialGoalForm);
      setGoalFormErrors({});
      setShowGoalModal(false);
      await loadGoals();
    } catch (ex) {
      const errorMessage = ex.response?.data?.message || 'Không thể tạo mục tiêu';
      if (
        errorMessage.toLowerCase().includes('ví') ||
        errorMessage.toLowerCase().includes('wallet')
      ) {
        setGoalFormErrors({ walletId: errorMessage });
      } else {
        setErr(errorMessage);
      }
    }
  };

  const updateGoal = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setGoalFormErrors({});
    if (!selectedGoal) return;
    const trimmedName = goalForm.name.trim();
    const targetAmount = Number(unformatNumberInput(goalForm.targetAmount));
    if (!trimmedName) {
      setGoalFormErrors({ name: 'Tên mục tiêu không được để trống' });
      return;
    }
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      setGoalFormErrors({ targetAmount: 'Số tiền mục tiêu phải lớn hơn 0' });
      return;
    }
    if (goalForm.targetDate && new Date(goalForm.targetDate) <= new Date()) {
      setGoalFormErrors({ targetDate: 'Ngày hoàn thành phải là ngày trong tương lai' });
      return;
    }
    const ok = await confirm({
      title: 'Xác nhận cập nhật mục tiêu',
      message: 'Bạn có chắc chắn muốn cập nhật mục tiêu này?',
      confirmText: 'Cập nhật',
      variant: 'primary',
    });
    if (!ok) return;
    try {
      await api.put(`/goals/${selectedGoal.id}`, {
        name: trimmedName,
        targetAmount,
        targetDate: goalForm.targetDate
          ? new Date(goalForm.targetDate).toISOString()
          : undefined,
      });
      setMsg('Đã cập nhật mục tiêu.');
      setGoalForm(initialGoalForm);
      setGoalFormErrors({});
      setShowGoalModal(false);
      setSelectedGoal(null);
      await loadGoals();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể cập nhật mục tiêu');
    }
  };

  const deleteGoal = async (goalId) => {
    const ok = await confirm({
      title: 'Xác nhận xóa mục tiêu',
      message: 'Bạn có chắc chắn muốn xóa mục tiêu này? Hành động này không thể hoàn tác.',
      confirmText: 'Xóa mục tiêu',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/goals/${goalId}`);
      setMsg('Đã xóa mục tiêu.');
      setErr('');
      if (selectedGoal?.id === goalId) setSelectedGoal(null);
      await loadGoals();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể xóa mục tiêu');
    }
  };

  const deleteSavingsAccount = async (accountId, accountName) => {
    const ok = await confirm({
      title: 'Xác nhận xóa quỹ tiết kiệm',
      message: `Bạn có chắc chắn muốn xóa quỹ tiết kiệm "${accountName}"? Hành động này không thể hoàn tác.`,
      confirmText: 'Xóa quỹ',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/savings/accounts/${accountId}`);
      setMsg('Đã xóa quỹ tiết kiệm.');
      setErr('');
      await loadBase();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể xóa quỹ tiết kiệm');
    }
  };

  const addFunds = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setTransactionFormErrors({});
    if (!selectedGoal) return;
    const targetGoalId = selectedGoal.id;
    const amount = Number(unformatNumberInput(transactionForm.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      setTransactionFormErrors({ amount: 'Số tiền phải lớn hơn 0' });
      return;
    }

    const remaining = Number(selectedGoal.stats?.amountRemaining ?? 0);
    if (amount > remaining) {
      const surplusAmount = amount - Math.max(0, remaining);
      const ok = await confirm({
        title: 'Xác nhận nạp vượt mục tiêu',
        message: `Số tiền bạn nhập sẽ vượt mục tiêu ${formatVND(surplusAmount)}. Bạn có muốn tiếp tục?`,
        confirmText: 'Tiếp tục',
        variant: 'primary',
      });
      if (!ok) return;
    }

    try {
      const { data } = await api.post(`/goals/${targetGoalId}/deposit`, {
        amount,
        note: transactionForm.note || undefined,
      });
      setMsg(data.message || 'Đã thêm tiền vào mục tiêu.');
      setTransactionForm({ amount: '', note: '' });
      setTransactionFormErrors({});
      setShowTransactionModal(false);
      const [freshGoals] = await Promise.all([loadGoals(), loadBase()]);
      const updatedGoal = freshGoals.find((g) => g.id === targetGoalId);
      setSelectedGoal(updatedGoal || null);
      if (updatedGoal) {
        await loadGoalTransactions(targetGoalId);
      }
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể thêm tiền');
    }
  };

  const withdrawFunds = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setTransactionFormErrors({});
    if (!selectedGoal) return;
    const targetGoalId = selectedGoal.id;
    const amount = Number(unformatNumberInput(transactionForm.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      setTransactionFormErrors({ amount: 'Số tiền phải lớn hơn 0' });
      return;
    }
    const ok = await confirm({
      title: 'Xác nhận rút tiền',
      message: `Bạn có chắc chắn muốn rút ${formatVND(amount)} từ mục tiêu "${selectedGoal.name}"?`,
      confirmText: 'Rút tiền',
      variant: 'primary',
    });
    if (!ok) return;
    try {
      await api.post(`/goals/${targetGoalId}/withdraw`, {
        amount,
        note: transactionForm.note || undefined,
      });
      setMsg('Đã rút tiền từ mục tiêu.');
      setTransactionForm({ amount: '', note: '' });
      setTransactionFormErrors({});
      setShowTransactionModal(false);
      const [freshGoals] = await Promise.all([loadGoals(), loadBase()]);
      const updatedGoal = freshGoals.find((g) => g.id === targetGoalId);
      setSelectedGoal(updatedGoal || null);
      if (updatedGoal) {
        await loadGoalTransactions(targetGoalId);
      }
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể rút tiền');
    }
  };

  const openGoalModal = async (goal = null) => {
    if (wallets.length === 0) {
      await loadBase();
    }
    setGoalFormErrors({});
    if (goal) {
      setSelectedGoal(goal);
      setGoalForm({
        walletId: String(goal.walletId),
        name: goal.name,
        targetAmount: formatNumberInput(String(goal.targetAmount)),
        targetDate: goal.targetDate
          ? new Date(goal.targetDate).toISOString().split('T')[0]
          : '',
      });
    } else {
      setSelectedGoal(null);
      setGoalForm({
        ...initialGoalForm,
        walletId: wallets[0] ? String(wallets[0].id) : '',
      });
    }
    setShowGoalModal(true);
  };

  const openTransactionModal = (goal, type = 'deposit') => {
    setSelectedGoal(goal);
    setTransactionType(type);
    setTransactionForm({ amount: '', note: '' });
    setTransactionFormErrors({});
    setShowTransactionModal(true);
  };

  const viewGoalDetails = async (goal) => {
    setSelectedGoal(goal);
    await loadGoalTransactions(goal.id);
  };

  const totalAccounts = accounts.reduce((s, a) => s + Number(a.balance || 0), 0);
  const totalGoals = goals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);
  const selectedWallet = wallets.find(
    (w) => Number(w.id) === Number(transferForm.walletId)
  );
  const transferAmount = Number(unformatNumberInput(transferForm.amount));
  const exceedsWalletLimit =
    transferForm.direction === 'deposit' &&
    selectedWallet &&
    Number.isFinite(transferAmount) &&
    transferAmount > Number(selectedWallet.balance);

  const depositAmountValue = Number(unformatNumberInput(transactionForm.amount));
  const remainingGoalAmount = Number(selectedGoal?.stats?.amountRemaining ?? 0);
  const depositExceedsGoal =
    transactionType === 'deposit' &&
    selectedGoal &&
    Number.isFinite(depositAmountValue) &&
    depositAmountValue > remainingGoalAmount;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tích lũy & Kế hoạch"
        title="Tiết kiệm & Mục tiêu"
        description="Quản lý các quỹ tiết kiệm linh hoạt và theo dõi tiến độ từng mục tiêu tài chính."
        actions={
          <Badge variant={activeTab === 'accounts' ? 'savings' : 'success'} size="md">
            {activeTab === 'accounts'
              ? `Tổng quỹ: ${formatVND(totalAccounts)}`
              : `Tổng mục tiêu: ${formatVND(totalGoals)}`}
          </Badge>
        }
      />

      <Tabs
        items={MAIN_TABS}
        value={activeTab}
        onChange={setActiveTab}
        layoutId="savings-main-tabs"
      />

      {(msg || err) && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={
            err
              ? {
                  backgroundColor: 'var(--app-warning-soft)',
                  borderColor: 'var(--app-warning-border)',
                  color: 'var(--app-warning-text)',
                }
              : {
                  backgroundColor: 'var(--app-success-soft)',
                  borderColor: 'var(--app-success-border)',
                  color: 'var(--app-success-text)',
                }
          }
        >
          {err || msg}
        </div>
      )}

      {activeTab === 'accounts' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Savings Accounts + Create */}
            <Card variant="glass" className="flex flex-col justify-between">
              <div>
                <CardHeader bordered>
                  <div>
                    <CardTitle>Danh sách quỹ tiết kiệm</CardTitle>
                    <CardDescription>
                      Phân bổ tiền dự phòng vào các quỹ riêng biệt.
                    </CardDescription>
                  </div>
                </CardHeader>

                {accounts.length === 0 ? (
                  <EmptyState
                    icon={PiggyBank}
                    title="Chưa có quỹ tiết kiệm"
                    description="Tạo quỹ đầu tiên bên dưới để bắt đầu tích lũy."
                    className="py-8"
                  />
                ) : (
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    {accounts.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-2xl border border-app-border bg-app-surface/80 p-4 ds-hover-lift"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="truncate text-sm font-semibold text-app-text-secondary">
                            {a.name}
                          </p>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Xóa quỹ tiết kiệm ${a.name}`}
                            className="text-app-muted hover:text-app-danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSavingsAccount(a.id, a.name);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <p className="mt-2 text-2xl font-bold ds-tabular text-app-text">
                          {formatVND(a.balance)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 border-t border-app-border pt-5">
                <h3 className="mb-3 text-sm font-semibold text-app-text">
                  Tạo quỹ mới
                </h3>
                <form onSubmit={createAccount} className="flex flex-wrap items-end gap-3">
                  <div className="min-w-[180px] flex-1">
                    <Input
                      placeholder="Tên quỹ"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="w-36">
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="Số dư đầu"
                      className="ds-tabular"
                      value={newBalance}
                      onChange={(e) => setNewBalance(formatNumberInput(e.target.value))}
                    />
                  </div>
                  <Button type="submit" leftIcon={Plus}>
                    Tạo quỹ
                  </Button>
                </form>
              </div>
            </Card>

            {/* Transfer Panel */}
            <Card variant="glass">
              <CardHeader bordered>
                <div>
                  <CardTitle>Chuyển tiền Ví ↔ Quỹ</CardTitle>
                  <CardDescription>
                    Nạp tiền vào quỹ hoặc rút tiền về ví chi tiêu.
                  </CardDescription>
                </div>
              </CardHeader>

              <form onSubmit={createTransfer} className="space-y-4">
                <Select
                  label="Ví nguồn / đích"
                  placeholder="Chọn ví"
                  value={transferForm.walletId}
                  onChange={(e) =>
                    setTransferForm((f) => ({ ...f, walletId: e.target.value }))
                  }
                  required
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} — {formatVND(w.balance)}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Quỹ tiết kiệm"
                  placeholder="Chọn quỹ"
                  value={transferForm.savingsId}
                  onChange={(e) =>
                    setTransferForm((f) => ({ ...f, savingsId: e.target.value }))
                  }
                  required
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} — {formatVND(a.balance)}
                    </option>
                  ))}
                </Select>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Hướng chuyển"
                    value={transferForm.direction}
                    onChange={(e) =>
                      setTransferForm((f) => ({ ...f, direction: e.target.value }))
                    }
                  >
                    <option value="deposit">Ví → Quỹ</option>
                    <option value="withdraw">Quỹ → Ví</option>
                  </Select>

                  <Input
                    label="Số tiền (VNĐ)"
                    type="text"
                    inputMode="numeric"
                    className="font-semibold ds-tabular"
                    value={transferForm.amount}
                    onChange={(e) =>
                      setTransferForm((f) => ({
                        ...f,
                        amount: formatNumberInput(e.target.value),
                      }))
                    }
                    required
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Ngày thực hiện"
                    type="datetime-local"
                    value={transferForm.date}
                    onChange={(e) =>
                      setTransferForm((f) => ({ ...f, date: e.target.value }))
                    }
                  />
                  <Input
                    label="Ghi chú"
                    placeholder="Tùy chọn"
                    value={transferForm.note}
                    onChange={(e) =>
                      setTransferForm((f) => ({ ...f, note: e.target.value }))
                    }
                  />
                </div>

                {exceedsWalletLimit && (
                  <p
                    className="text-xs font-semibold"
                    style={{ color: 'var(--app-danger-text)' }}
                  >
                    Cảnh báo: Tiền nạp quỹ vượt hạn mức ví hiện tại (
                    {formatVND(selectedWallet.balance)}).
                  </p>
                )}

                {(accounts.length === 0 || wallets.length === 0) && (
                  <p className="text-xs text-app-muted">
                    Cần có ít nhất 1 ví và 1 quỹ để chuyển tiền.
                  </p>
                )}

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  disabled={
                    accounts.length === 0 ||
                    wallets.length === 0 ||
                    !transferForm.walletId ||
                    !transferForm.savingsId ||
                    exceedsWalletLimit
                  }
                >
                  Ghi nhận chuyển tiền
                </Button>
              </form>
            </Card>
          </div>

          {/* Transfer History Table */}
          <Card variant="glass" padding="none" className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-app-border px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-section-title text-app-text">
                  Lịch sử chuyển tiền
                </h2>
                <p className="text-xs text-app-muted">
                  Theo dõi toàn bộ luồng nạp và rút giữa ví và quỹ tiết kiệm
                </p>
              </div>
              <Badge variant="neutral" className="ds-tabular">
                {transferTotal} giao dịch
              </Badge>
            </div>

            <Table containerClassName="rounded-none border-0">
              <TableHeader>
                <TableRow hoverable={false}>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Hướng</TableHead>
                  <TableHead>Ví</TableHead>
                  <TableHead>Quỹ</TableHead>
                  <TableHead align="right">Số tiền</TableHead>
                  <TableHead>Ghi chú</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transfers.length === 0 ? (
                  <TableEmpty
                    colSpan={6}
                    icon={PiggyBank}
                    message="Chưa có lịch sử chuyển tiền."
                  />
                ) : (
                  transfers.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="whitespace-nowrap">
                        {new Date(t.date).toLocaleString('vi-VN')}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={t.direction === 'deposit' ? 'primary' : 'income'}
                          size="sm"
                        >
                          {t.direction === 'deposit' ? 'Ví → Quỹ' : 'Quỹ → Ví'}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium text-app-text">
                        {t.walletName}
                      </TableCell>
                      <TableCell>{t.savingsName}</TableCell>
                      <TableCell align="right" numeric>
                        {formatVND(t.amount)}
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-app-muted">
                        {t.note || '—'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-app-border bg-app-soft/40 px-5 py-3.5 text-sm text-app-muted sm:flex-row sm:px-6">
              <span className="ds-tabular">Tổng: {transferTotal} bản ghi</span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={ChevronLeft}
                  disabled={transferPage <= 1}
                  onClick={() => loadTransfers(transferPage - 1)}
                >
                  Trước
                </Button>
                <span className="px-2 text-xs font-semibold ds-tabular text-app-text">
                  Trang {transferPage}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  rightIcon={ChevronRight}
                  disabled={transferPage * 15 >= transferTotal}
                  onClick={() => loadTransfers(transferPage + 1)}
                >
                  Sau
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'goals' && (
        <div className="space-y-6">
          {goalDashboard && (
            <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StaggerItem>
                <KpiCard
                  tone="primary"
                  label="Tổng mục tiêu"
                  icon={Target}
                  value={goalDashboard.totalGoals}
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  tone="income"
                  label="Đã hoàn thành"
                  icon={CheckCircle2}
                  value={goalDashboard.completedGoals}
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  tone="savings"
                  label="Tổng tiết kiệm"
                  icon={Wallet}
                  value={formatVND(goalDashboard.totalSavings)}
                />
              </StaggerItem>
              <StaggerItem>
                <KpiCard
                  tone="warning"
                  label="Tiến độ chung"
                  icon={TrendingUp}
                  value={`${Number(goalDashboard.overallProgress ?? 0).toFixed(0)}%`}
                />
              </StaggerItem>
            </StaggerContainer>
          )}

          {/* Goals Header & Filter */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Tabs
              items={GOAL_STATUS_TABS}
              value={goalStatusFilter}
              onChange={setGoalStatusFilter}
              size="sm"
              layoutId="goal-status-tabs"
            />
            {goalStatusFilter === 'active' && (
              <Button leftIcon={Plus} onClick={() => openGoalModal()}>
                Tạo mục tiêu mới
              </Button>
            )}
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonCard key={i} rows={3} />
              ))}
            </div>
          ) : goals.length === 0 ? (
            <EmptyState
              icon={Target}
              title={
                goalStatusFilter === 'completed'
                  ? 'Chưa có mục tiêu nào hoàn thành'
                  : 'Chưa có mục tiêu nào'
              }
              description="Thiết lập mục tiêu tài chính để theo dõi số tiền cần tiết kiệm mỗi ngày."
              action={
                goalStatusFilter === 'active' ? (
                  <Button leftIcon={Plus} onClick={() => openGoalModal()}>
                    Tạo mục tiêu đầu tiên
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {goals.map((goal) => {
                const stats = goal.stats || {};
                const isCompleted = goal.status === 'completed';
                const isOverdue = goal.status === 'overdue';
                const progress = Number(stats.progress || 0);

                return (
                  <Card
                    key={goal.id}
                    variant="glass"
                    hoverable
                    onClick={() => viewGoalDetails(goal)}
                    className="flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            isCompleted ? 'success' : isOverdue ? 'danger' : 'primary'
                          }
                          size="sm"
                          dot
                        >
                          {isCompleted
                            ? 'Hoàn thành'
                            : isOverdue
                              ? 'Quá hạn'
                              : 'Đang thực hiện'}
                        </Badge>
                        {goalStatusFilter === 'active' && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Chỉnh sửa mục tiêu"
                              onClick={(e) => {
                                e.stopPropagation();
                                openGoalModal(goal);
                              }}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Xóa mục tiêu"
                              className="text-app-muted hover:text-app-danger"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteGoal(goal.id);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>

                      <h4 className="mt-3 truncate text-base font-bold text-app-text">
                        {goal.name}
                      </h4>

                      <div className="mt-2">
                        <p className="text-2xl font-bold ds-tabular text-app-text">
                          {formatVND(goal.currentAmount)}
                        </p>
                        <p className="text-xs ds-tabular text-app-muted">
                          Mục tiêu: {formatVND(goal.targetAmount)}
                        </p>
                      </div>

                      <div className="mt-4">
                        <ProgressBar
                          value={progress}
                          max={100}
                          variant={
                            isCompleted ? 'success' : isOverdue ? 'danger' : 'primary'
                          }
                          size="md"
                          showValue
                          label="Tiến độ"
                        />
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-app-muted">
                        {stats.daysRemaining !== undefined && !isCompleted && (
                          <p>
                            Còn lại:{' '}
                            <strong className="text-app-text ds-tabular">
                              {stats.daysRemaining} ngày
                            </strong>
                          </p>
                        )}
                        {stats.amountRemaining !== undefined &&
                          stats.amountRemaining > 0 && (
                            <p>
                              Cần thêm:{' '}
                              <strong className="text-app-text ds-tabular">
                                {formatVND(stats.amountRemaining)}
                              </strong>
                            </p>
                          )}
                      </div>

                      {(() => {
                        const analysisItem = (goalAnalysis?.goals || []).find(
                          (ag) => ag.id === goal.id
                        );
                        if (!analysisItem || isCompleted) return null;
                        return (
                          <div className="mt-3 space-y-1.5 rounded-xl border border-app-border bg-app-soft/60 p-3 text-xs">
                            <div className="flex justify-between">
                              <span className="text-app-muted">Tốc độ hiện tại:</span>
                              <span className="font-semibold ds-tabular text-app-text">
                                {formatVND(analysisItem.dailySavingsRate)}/ngày
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-app-muted">Cần tiết kiệm:</span>
                              <span
                                className="font-semibold ds-tabular"
                                style={{
                                  color: analysisItem.onTrack
                                    ? 'var(--app-income-text)'
                                    : 'var(--app-expense-text)',
                                }}
                              >
                                {formatVND(analysisItem.requiredDailyRate)}/ngày
                              </span>
                            </div>
                            {analysisItem.estimatedCompletionDate && (
                              <div className="flex justify-between">
                                <span className="text-app-muted">Dự kiến hoàn thành:</span>
                                <span className="font-semibold ds-tabular text-app-text">
                                  {new Date(analysisItem.estimatedCompletionDate).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                            )}
                            {!analysisItem.onTrack && (
                              <p
                                className="pt-1 font-semibold"
                                style={{ color: 'var(--app-warning-text)' }}
                              >
                                Cần tăng tốc độ tiết kiệm để đạt mục tiêu đúng hạn.
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {goalStatusFilter === 'active' && (
                      <div className="mt-5 flex gap-2 border-t border-app-border pt-4">
                        <Button
                          variant="success"
                          size="sm"
                          fullWidth
                          onClick={(e) => {
                            e.stopPropagation();
                            openTransactionModal(goal, 'deposit');
                          }}
                        >
                          Thêm tiền
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          fullWidth
                          onClick={(e) => {
                            e.stopPropagation();
                            openTransactionModal(goal, 'withdraw');
                          }}
                        >
                          Rút tiền
                        </Button>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {goalAnalysis && (() => {
            const goalsWithHistory = (goalAnalysis.goals || []).filter(
              (g) => g.historicalProgress && g.historicalProgress.length > 0
            );
            const mergedHistoryMap = new Map();
            goalsWithHistory.forEach((goal) => {
              goal.historicalProgress.forEach((hp) => {
                const existing = mergedHistoryMap.get(hp.label) || { label: hp.label };
                existing[`goal_${goal.id}`] = hp.amount;
                mergedHistoryMap.set(hp.label, existing);
              });
            });
            const mergedHistoryData = Array.from(mergedHistoryMap.values());

            return (
              <div className="space-y-6">
                {(goalAnalysis.insights || []).length > 0 && (
                  <Card variant="glass">
                    <div className="flex items-start gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                        style={{
                          backgroundColor: 'var(--app-warning-soft)',
                          borderColor: 'var(--app-warning-border)',
                          color: 'var(--app-warning)',
                        }}
                      >
                        <Lightbulb className="h-5 w-5" />
                      </div>
                      <div className="flex-1 space-y-2">
                        <h3 className="text-section-title text-app-text">Phân tích mục tiêu</h3>
                        {goalAnalysis.insights.map((insight, index) => (
                          <p key={index} className="text-sm text-app-text-secondary">
                            • {insight.message}
                          </p>
                        ))}
                      </div>
                    </div>
                  </Card>
                )}

                {(goalAnalysis.recommendations || []).length > 0 && (
                  <Card variant="glass">
                    <CardHeader bordered>
                      <div>
                        <CardTitle>Gợi ý ưu tiên</CardTitle>
                        <CardDescription>Các mục tiêu cần chú ý nhất</CardDescription>
                      </div>
                    </CardHeader>
                    <div className="space-y-2.5">
                      {goalAnalysis.recommendations.map((rec, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-3 rounded-xl border p-3.5"
                          style={{
                            backgroundColor: 'var(--app-primary-soft)',
                            borderColor: 'var(--app-primary-border)',
                          }}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full ds-bg-primary-gradient text-xs font-bold text-white">
                            {index + 1}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-app-text">{rec.goalName}</p>
                            <p className="text-xs text-app-text-secondary">{rec.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {mergedHistoryData.length > 0 && (
                  <Card variant="glass">
                    <CardHeader bordered>
                      <div>
                        <CardTitle>Lịch sử tiến độ</CardTitle>
                        <CardDescription>Tiến độ tiết kiệm 6 tháng gần nhất</CardDescription>
                      </div>
                    </CardHeader>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={mergedHistoryData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--app-border)" vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 12, fill: 'var(--app-text-muted)' }}
                            tickLine={false}
                            axisLine={{ stroke: 'var(--app-border)' }}
                          />
                          <YAxis
                            tick={{ fontSize: 12, fill: 'var(--app-text-muted)' }}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={formatAxisCompact}
                          />
                          <Tooltip content={<ChartTooltip valueFormatter={formatVND} />} />
                          <Legend />
                          {goalsWithHistory.map((goal, index) => (
                            <Line
                              key={goal.id}
                              type="monotone"
                              dataKey={`goal_${goal.id}`}
                              stroke={REPORT_COLORS[index % REPORT_COLORS.length]}
                              strokeWidth={2.5}
                              name={goal.name}
                              dot={{ r: 3 }}
                              connectNulls
                            />
                          ))}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                )}
              </div>
            );
          })()}

          {/* Goal Detail View */}
          {selectedGoal && (
            <Card variant="glass-strong">
              <CardHeader bordered>
                <div>
                  <CardTitle>Chi tiết mục tiêu: {selectedGoal.name}</CardTitle>
                  <CardDescription>
                    Hạn hoàn thành:{' '}
                    {new Date(selectedGoal.targetDate).toLocaleDateString('vi-VN')}
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Đóng chi tiết"
                  onClick={() => setSelectedGoal(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardHeader>

              <div className="mb-6 grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-app-border bg-app-soft/70 p-4">
                  <ProgressBar
                    value={Number(selectedGoal.stats?.progress || 0)}
                    max={100}
                    variant={
                      selectedGoal.status === 'completed' ? 'success' : 'primary'
                    }
                    size="lg"
                    showValue
                    label="Tiến độ hoàn thành"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-app-border bg-app-soft/70 p-4 text-xs">
                  <div>
                    <p className="text-app-muted">Hiện tại</p>
                    <p className="mt-1 font-bold ds-tabular text-app-text">
                      {formatVND(selectedGoal.currentAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-app-muted">Mục tiêu</p>
                    <p className="mt-1 font-bold ds-tabular text-app-text">
                      {formatVND(selectedGoal.targetAmount)}
                    </p>
                  </div>
                  {selectedGoal.stats?.amountRemaining > 0 && (
                    <div>
                      <p className="text-app-muted">Cần thêm</p>
                      <p className="mt-1 font-bold ds-tabular text-app-primary">
                        {formatVND(selectedGoal.stats.amountRemaining)}
                      </p>
                    </div>
                  )}
                  {selectedGoal.stats?.dailyRequired > 0 && (
                    <div>
                      <p className="text-app-muted">Cần tiết kiệm/ngày</p>
                      <p className="mt-1 font-bold ds-tabular text-app-text">
                        {formatVND(selectedGoal.stats.dailyRequired)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <h3 className="mb-3 text-sm font-semibold text-app-text">
                Lịch sử giao dịch mục tiêu
              </h3>
              <Table>
                <TableHeader>
                  <TableRow hoverable={false}>
                    <TableHead>Ngày</TableHead>
                    <TableHead>Loại</TableHead>
                    <TableHead align="right">Số tiền</TableHead>
                    <TableHead>Ghi chú</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {goalTransactions.length === 0 ? (
                    <TableEmpty colSpan={4} message="Chưa có giao dịch nào." />
                  ) : (
                    goalTransactions.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="whitespace-nowrap">
                          {new Date(t.date).toLocaleString('vi-VN')}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={t.type === 'deposit' ? 'income' : 'expense'}
                            size="sm"
                          >
                            {t.type === 'deposit' ? 'Thêm tiền' : 'Rút tiền'}
                          </Badge>
                        </TableCell>
                        <TableCell align="right" numeric>
                          {formatVND(t.amount)}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-app-muted">
                          {t.note || '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          )}
        </div>
      )}

      {/* Goal Create/Edit Modal */}
      <Modal
        open={showGoalModal}
        onClose={() => setShowGoalModal(false)}
        title={selectedGoal ? 'Chỉnh sửa mục tiêu' : 'Tạo mục tiêu mới'}
        size="sm"
      >
        <form onSubmit={selectedGoal ? updateGoal : createGoal} className="space-y-4">
          <Select
            label="Ví liên kết"
            placeholder="Chọn ví"
            value={goalForm.walletId}
            error={goalFormErrors.walletId}
            disabled={Boolean(selectedGoal)}
            required
            onChange={(e) => {
              setGoalForm((f) => ({ ...f, walletId: e.target.value }));
              setGoalFormErrors((prev) => ({ ...prev, walletId: undefined }));
            }}
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} — {formatVND(w.balance)}
              </option>
            ))}
          </Select>

          <Input
            label="Tên mục tiêu"
            placeholder="Ví dụ: Mua laptop, Quỹ du lịch..."
            value={goalForm.name}
            error={goalFormErrors.name}
            required
            onChange={(e) => {
              setGoalForm((f) => ({ ...f, name: e.target.value }));
              setGoalFormErrors((prev) => ({ ...prev, name: undefined }));
            }}
          />

          <Input
            label="Số tiền mục tiêu (VNĐ)"
            type="text"
            inputMode="numeric"
            className="font-semibold ds-tabular"
            value={goalForm.targetAmount}
            error={goalFormErrors.targetAmount}
            required
            onChange={(e) => {
              setGoalForm((f) => ({
                ...f,
                targetAmount: formatNumberInput(e.target.value),
              }));
              setGoalFormErrors((prev) => ({ ...prev, targetAmount: undefined }));
            }}
          />

          <Input
            label="Ngày hoàn thành"
            type="date"
            value={goalForm.targetDate}
            error={goalFormErrors.targetDate}
            required
            onChange={(e) => {
              setGoalForm((f) => ({ ...f, targetDate: e.target.value }));
              setGoalFormErrors((prev) => ({ ...prev, targetDate: undefined }));
            }}
          />

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              fullWidth
              onClick={() => setShowGoalModal(false)}
            >
              Hủy
            </Button>
            <Button type="submit" fullWidth>
              {selectedGoal ? 'Cập nhật' : 'Tạo mục tiêu'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Goal Deposit / Withdraw Modal */}
      <Modal
        open={Boolean(showTransactionModal && selectedGoal)}
        onClose={() => setShowTransactionModal(false)}
        title={
          selectedGoal
            ? `${selectedGoal.name} — ${
                transactionType === 'deposit' ? 'Thêm tiền' : 'Rút tiền'
              }`
            : ''
        }
        size="sm"
      >
        {selectedGoal && (
          <form
            onSubmit={transactionType === 'deposit' ? addFunds : withdrawFunds}
            className="space-y-4"
          >
            <Input
              label="Số tiền (VNĐ)"
              type="text"
              inputMode="numeric"
              className="font-semibold ds-tabular"
              value={transactionForm.amount}
              error={transactionFormErrors.amount}
              required
              onChange={(e) => {
                setTransactionForm((f) => ({
                  ...f,
                  amount: formatNumberInput(e.target.value),
                }));
                setTransactionFormErrors((prev) => ({ ...prev, amount: undefined }));
              }}
            />

            {transactionType === 'deposit' && Number.isFinite(depositAmountValue) && (
              <div
                className="rounded-xl border p-3.5 text-xs"
                style={{
                  backgroundColor: 'var(--app-warning-soft)',
                  borderColor: 'var(--app-warning-border)',
                  color: 'var(--app-warning-text)',
                }}
              >
                {remainingGoalAmount > 0 ? (
                  <p>
                    Còn lại cần tiết kiệm:{' '}
                    <strong className="ds-tabular">
                      {formatVND(remainingGoalAmount)}
                    </strong>
                    .
                  </p>
                ) : (
                  <p>Mục tiêu đã hoàn thành. Nạp thêm sẽ tạo dư tiền trong mục tiêu.</p>
                )}
                {depositExceedsGoal && (
                  <p className="mt-1.5 font-bold ds-tabular">
                    Vượt mục tiêu thêm{' '}
                    {formatVND(depositAmountValue - Math.max(0, remainingGoalAmount))}.
                  </p>
                )}
              </div>
            )}

            <Input
              label="Ghi chú"
              placeholder="Tùy chọn"
              value={transactionForm.note}
              onChange={(e) =>
                setTransactionForm((f) => ({ ...f, note: e.target.value }))
              }
            />

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                fullWidth
                onClick={() => setShowTransactionModal(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant={transactionType === 'deposit' ? 'success' : 'secondary'}
                fullWidth
              >
                {transactionType === 'deposit' ? 'Thêm tiền' : 'Rút tiền'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {confirmModal}
    </div>
  );
}
