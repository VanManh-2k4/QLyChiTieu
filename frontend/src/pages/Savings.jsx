import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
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
  DUPLICATE_NAME_MESSAGE,
  cleanEntityName,
  formatNumberInput,
  formatVND,
  normalizeNameKey,
  nowLocalDateTime,
  unformatNumberInput,
} from '../utils/format.js';
import {
  clampDateTimeLocal,
  getCurrentDateTimeLocalString,
} from '../utils/dateLimit.js';
import { useConfirm } from '../hooks/useConfirm.jsx';
import { useRealtime } from '../hooks/useRealtime.jsx';
import { useToast } from '../components/Toast.jsx';
import { MOTION_EASE } from '../components/ui/Motion.jsx';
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

function makeIdempotencyKey(prefix = 'sav') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const initialTransferForm = {
  savingsId: '',
  direction: 'deposit',
  amount: '',
  note: '',
  date: nowLocalDateTime(),
};

const initialGoalForm = {
  walletId: '',
  name: '',
  description: '',
  targetAmount: '',
  initialAmount: '0',
  targetDate: '',
};

const MAIN_TABS = [
  { value: 'accounts', label: 'Quỹ tiết kiệm', icon: PiggyBank },
  { value: 'goals', label: 'Mục tiêu', icon: Target },
];

export function Savings() {
  const { confirm, confirmModal } = useConfirm();
  const { showSuccess, showError } = useToast();
  const savingsHistoryRef = useRef(null);
  const transferPanelRef = useRef(null);
  const goalDetailsRef = useRef(null);
  const goalTxPanelRef = useRef(null);
  const [activeTab, setActiveTab] = useState('accounts');

  const [wallets, setWallets] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [transferTotal, setTransferTotal] = useState(0);
  const [totalSavingsTransfersCount, setTotalSavingsTransfersCount] = useState(0);
  const [transferPage, setTransferPage] = useState(1);
  const [selectedSavingsAccountId, setSelectedSavingsAccountId] = useState('');

  // Create fund form
  const [newName, setNewName] = useState('');
  const [newFundNameError, setNewFundNameError] = useState('');
  const [newWalletId, setNewWalletId] = useState('');
  const [newBalance, setNewBalance] = useState('0');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const newFundNameInputRef = useRef(null);

  // Edit fund modal
  const [editingAccount, setEditingAccount] = useState(null);
  const [editAccountName, setEditAccountName] = useState('');
  const [editFundNameError, setEditFundNameError] = useState('');
  const [savingAccountEdit, setSavingAccountEdit] = useState(false);
  const editFundNameInputRef = useRef(null);

  // Two-state right-side transfer panel (hidden by default until Nạp tiền / Rút tiền clicked)
  const [transferPanelOpen, setTransferPanelOpen] = useState(false);
  const [transferForm, setTransferForm] = useState(initialTransferForm);
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const submittingTransferRef = useRef(false);
  const [deletingAccountId, setDeletingAccountId] = useState(null);

  // Goals state
  const [goals, setGoals] = useState([]);
  const [allGoals, setAllGoals] = useState([]);
  const [goalDashboard, setGoalDashboard] = useState(null);
  const [goalAnalysis, setGoalAnalysis] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalTxPanelGoalId, setGoalTxPanelGoalId] = useState('');
  const [transactionType, setTransactionType] = useState('deposit');
  const [goalForm, setGoalForm] = useState(initialGoalForm);
  const [goalFormErrors, setGoalFormErrors] = useState({});
  const goalNameInputRef = useRef(null);
  const [goalStatusFilter, setGoalStatusFilter] = useState('active');
  const [transactionForm, setTransactionForm] = useState({ amount: '', note: '' });
  const [transactionFormErrors, setTransactionFormErrors] = useState({});
  const [goalTransactions, setGoalTransactions] = useState([]);
  const [submittingGoal, setSubmittingGoal] = useState(false);
  const [submittingGoalTx, setSubmittingGoalTx] = useState(false);
  const submittingGoalTxRef = useRef(false);
  const [deleteRefundModal, setDeleteRefundModal] = useState(null);

  const [loading, setLoading] = useState(false);

  const loadBase = async () => {
    const [w, a, tCount] = await Promise.all([
      api.get('/wallets'),
      api.get('/savings/accounts'),
      api.get('/savings/transfers', { params: { page: 1, limit: 1 } }).catch(() => ({ data: { total: 0 } })),
    ]);
    const walletRows = w.data || [];
    const accountRows = a.data || [];
    setWallets(walletRows);
    setAccounts(accountRows);
    setTotalSavingsTransfersCount(Number(tCount?.data?.total || 0));

    setNewWalletId((prev) => {
      if (prev && walletRows.some((x) => String(x.id) === String(prev))) return prev;
      return walletRows[0] ? String(walletRows[0].id) : '';
    });

    setTransferForm((f) => {
      if (!f.savingsId) return f;
      const stillExists = accountRows.some((x) => String(x.id) === String(f.savingsId));
      return stillExists ? f : { ...f, savingsId: '' };
    });

    setSelectedSavingsAccountId((prev) => {
      if (!prev) return '';
      return accountRows.some((x) => String(x.id) === String(prev)) ? prev : '';
    });
  };

  const loadTransfers = async (
    page = transferPage,
    savingsId = selectedSavingsAccountId
  ) => {
    if (!savingsId) {
      setTransfers([]);
      setTransferTotal(0);
      setTransferPage(1);
      return;
    }
    const params = { page, limit: 15, savingsId: Number(savingsId) };
    const { data } = await api.get('/savings/transfers', { params });
    setTransfers(data.rows || []);
    setTransferTotal(data.total || 0);
    setTransferPage(data.page || page);
  };

  const loadGoals = async () => {
    setLoading(true);
    try {
      const [g, allG, d, a] = await Promise.all([
        api.get('/goals', { params: { status: goalStatusFilter } }),
        api.get('/goals'),
        api.get('/goals/dashboard'),
        api.get('/reports/goal-analysis').catch(() => ({ data: null })),
      ]);
      const freshGoals = g.data || [];
      setGoals(freshGoals);
      setAllGoals(allG.data || freshGoals);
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
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === 'goals') {
      loadGoals();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, goalStatusFilter]);

  useEffect(() => {
    if (activeTab === 'accounts') {
      loadTransfers(1, selectedSavingsAccountId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSavingsAccountId]);

  useRealtime(['savings', 'goals', 'wallets'], async () => {
    await Promise.all([
      loadBase(),
      selectedSavingsAccountId
        ? loadTransfers(transferPage, selectedSavingsAccountId)
        : Promise.resolve(),
    ]);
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

  const walletById = useMemo(() => {
    const map = new Map();
    wallets.forEach((w) => map.set(Number(w.id), w));
    return map;
  }, [wallets]);

  const selectedCreateWallet = walletById.get(Number(newWalletId)) || null;
  const parsedNewBalance = Number(unformatNumberInput(newBalance || '0'));
  const createBalanceInvalid =
    !Number.isInteger(parsedNewBalance) || parsedNewBalance < 0;
  const createExceedsWallet =
    selectedCreateWallet &&
    Number.isFinite(parsedNewBalance) &&
    parsedNewBalance > Number(selectedCreateWallet.balance || 0);

  const selectedTransferAccount = useMemo(
    () => accounts.find((a) => String(a.id) === String(transferForm.savingsId)) || null,
    [accounts, transferForm.savingsId]
  );

  const transferLinkedWallet = useMemo(() => {
    if (!selectedTransferAccount) return null;
    return (
      walletById.get(Number(selectedTransferAccount.walletId)) || {
        id: selectedTransferAccount.walletId,
        name: selectedTransferAccount.walletName || `Ví #${selectedTransferAccount.walletId}`,
        balance: Number(selectedTransferAccount.walletBalance || 0),
        status: selectedTransferAccount.walletStatus || 'active',
      }
    );
  }, [selectedTransferAccount, walletById]);

  const transferAmount = Number(unformatNumberInput(transferForm.amount));
  const exceedsWalletLimit =
    transferForm.direction === 'deposit' &&
    transferLinkedWallet &&
    Number.isFinite(transferAmount) &&
    transferAmount > Number(transferLinkedWallet.balance || 0);
  const exceedsSavingsLimit =
    transferForm.direction === 'withdraw' &&
    selectedTransferAccount &&
    Number.isFinite(transferAmount) &&
    transferAmount > Number(selectedTransferAccount.balance || 0);
  const transferWalletInactive = transferLinkedWallet?.status === 'inactive';

  const selectedSavingsAccount = useMemo(
    () =>
      selectedSavingsAccountId
        ? accounts.find((a) => String(a.id) === String(selectedSavingsAccountId)) || null
        : null,
    [accounts, selectedSavingsAccountId]
  );

  const viewSavingsAccountDetails = (account) => {
    const idStr = String(account.id);
    setSelectedSavingsAccountId(idStr);
    loadTransfers(1, idStr);
    setTimeout(() => {
      savingsHistoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const closeSavingsAccountDetails = () => {
    setSelectedSavingsAccountId('');
    setTransfers([]);
    setTransferTotal(0);
    setTransferPage(1);
  };

  const focusInputRef = (ref) => {
    const el = ref?.current;
    if (el) {
      el.focus();
      if (typeof el.select === 'function') {
        el.select();
      }
    }
  };

  const isDuplicateFundName = (rawName, excludeAccountId = null) => {
    const targetKey = normalizeNameKey(rawName);
    if (!targetKey) return false;
    return accounts.some(
      (a) =>
        (excludeAccountId == null || Number(a.id) !== Number(excludeAccountId)) &&
        normalizeNameKey(a.name) === targetKey
    );
  };

  const isDuplicateGoalName = (rawName, excludeGoalId = null) => {
    const targetKey = normalizeNameKey(rawName);
    if (!targetKey) return false;
    const pool = allGoals.length > 0 ? allGoals : goals;
    return pool.some(
      (g) =>
        (excludeGoalId == null || Number(g.id) !== Number(excludeGoalId)) &&
        normalizeNameKey(g.name) === targetKey
    );
  };

  const createAccount = async (e) => {
    e.preventDefault();
    if (creatingAccount) return;
    const trimmedName = cleanEntityName(newName);
    const rawOpening = unformatNumberInput(newBalance || '0');
    const openingBalance = rawOpening === '' ? 0 : Number(rawOpening);

    if (!trimmedName) {
      const msg = 'Tên quỹ tiết kiệm không được để trống';
      setNewFundNameError(msg);
      showError(msg);
      focusInputRef(newFundNameInputRef);
      return;
    }
    if (isDuplicateFundName(trimmedName)) {
      setNewFundNameError(DUPLICATE_NAME_MESSAGE);
      showError(DUPLICATE_NAME_MESSAGE);
      focusInputRef(newFundNameInputRef);
      return;
    }
    if (!newWalletId) {
      showError('Vui lòng chọn ví liên kết cho quỹ tiết kiệm');
      return;
    }
    if (!Number.isInteger(openingBalance) || openingBalance < 0) {
      showError('Số dư ban đầu phải là số nguyên không âm (VNĐ)');
      return;
    }
    if (
      openingBalance > 0 &&
      selectedCreateWallet &&
      openingBalance > Number(selectedCreateWallet.balance || 0)
    ) {
      showError(
        `Ví "${selectedCreateWallet.name}" chỉ có ${formatVND(selectedCreateWallet.balance)}, không đủ để tạo quỹ với số dư ban đầu ${formatVND(openingBalance)}.`
      );
      return;
    }

    try {
      setCreatingAccount(true);
      setNewFundNameError('');
      await api.post(
        '/savings/accounts',
        {
          name: trimmedName,
          walletId: Number(newWalletId),
          balance: openingBalance,
        },
        {
          headers: { 'Idempotency-Key': makeIdempotencyKey('sav-acc') },
        }
      );
      const createSuccessText =
        openingBalance > 0
          ? `Đã tạo quỹ "${trimmedName}" và nạp ${formatVND(openingBalance)} từ ví "${selectedCreateWallet?.name || ''}" thành công!`
          : `Đã tạo quỹ tiết kiệm "${trimmedName}" thành công!`;
      showSuccess(createSuccessText, 4500);
      setNewName('');
      setNewFundNameError('');
      setNewBalance('0');
      await Promise.all([
        loadBase(),
        selectedSavingsAccountId
          ? loadTransfers(1, selectedSavingsAccountId)
          : Promise.resolve(),
      ]);
    } catch (ex) {
      const errData = ex.response?.data;
      const errMsg =
        errData?.message ||
        errData?.details?.join?.(', ') ||
        'Không thể tạo quỹ tiết kiệm';
      if (
        ex.response?.status === 409 ||
        errData?.code === 'DUPLICATE_NAME' ||
        errData?.field === 'name'
      ) {
        setNewFundNameError(errMsg);
        showError(errMsg);
        setTimeout(() => focusInputRef(newFundNameInputRef), 0);
      } else {
        showError(errMsg);
      }
    } finally {
      setCreatingAccount(false);
    }
  };

  const openEditAccountModal = (account) => {
    setEditingAccount(account);
    setEditAccountName(account.name || '');
    setEditFundNameError('');
  };

  const saveEditAccount = async (e) => {
    e.preventDefault();
    if (!editingAccount || savingAccountEdit) return;
    const trimmed = cleanEntityName(editAccountName);
    if (!trimmed) {
      const msg = 'Tên quỹ tiết kiệm không được để trống';
      setEditFundNameError(msg);
      showError(msg);
      focusInputRef(editFundNameInputRef);
      return;
    }
    if (isDuplicateFundName(trimmed, editingAccount.id)) {
      setEditFundNameError(DUPLICATE_NAME_MESSAGE);
      showError(DUPLICATE_NAME_MESSAGE);
      focusInputRef(editFundNameInputRef);
      return;
    }
    try {
      setSavingAccountEdit(true);
      setEditFundNameError('');
      await api.put(`/savings/accounts/${editingAccount.id}`, { name: trimmed });
      showSuccess(`Đã đổi tên quỹ thành "${trimmed}" thành công!`, 4500);
      setEditingAccount(null);
      setEditFundNameError('');
      await Promise.all([
        loadBase(),
        selectedSavingsAccountId
          ? loadTransfers(transferPage, selectedSavingsAccountId)
          : Promise.resolve(),
      ]);
    } catch (ex) {
      const errData = ex.response?.data;
      const errMsg = errData?.message || 'Không thể cập nhật quỹ tiết kiệm';
      if (
        ex.response?.status === 409 ||
        errData?.code === 'DUPLICATE_NAME' ||
        errData?.field === 'name'
      ) {
        setEditFundNameError(errMsg);
        showError(errMsg);
        setTimeout(() => focusInputRef(editFundNameInputRef), 0);
      } else {
        showError(errMsg);
      }
    } finally {
      setSavingAccountEdit(false);
    }
  };

  const openTransferPanel = (account, direction) => {
    submittingTransferRef.current = false;
    setSubmittingTransfer(false);
    setTransferForm({
      savingsId: String(account.id),
      direction,
      amount: '',
      note: '',
      date: nowLocalDateTime(),
    });
    setTransferPanelOpen(true);
    setTimeout(() => {
      transferPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const closeTransferPanel = () => {
    setTransferPanelOpen(false);
    setTransferForm({
      savingsId: '',
      direction: 'deposit',
      amount: '',
      note: '',
      date: nowLocalDateTime(),
    });
  };

  const createTransfer = async (e) => {
    e.preventDefault();
    if (submittingTransfer || submittingTransferRef.current) return;
    if (!selectedTransferAccount) {
      showError('Vui lòng chọn quỹ tiết kiệm');
      return;
    }
    const targetAccount = selectedTransferAccount;
    const targetDirection = transferForm.direction;
    const targetLinkedWalletName =
      transferLinkedWallet?.name || targetAccount.walletName || '';
    const amount = Number(unformatNumberInput(transferForm.amount));
    if (!Number.isInteger(amount) || amount <= 0) {
      showError('Số tiền chuyển phải là số nguyên lớn hơn 0 (VNĐ)');
      return;
    }
    if (targetDirection === 'deposit' && exceedsWalletLimit) {
      showError(
        `Ví liên kết "${targetLinkedWalletName}" chỉ có ${formatVND(transferLinkedWallet?.balance)}, không đủ để nạp ${formatVND(amount)}.`
      );
      return;
    }
    if (targetDirection === 'withdraw' && exceedsSavingsLimit) {
      showError(
        `Quỹ "${targetAccount.name}" chỉ còn ${formatVND(targetAccount.balance)}, không thể rút vượt số dư.`
      );
      return;
    }

    let transferSucceeded = false;
    try {
      submittingTransferRef.current = true;
      setSubmittingTransfer(true);
      await api.post(
        '/savings/transfers',
        {
          walletId: Number(targetAccount.walletId),
          savingsId: Number(targetAccount.id),
          direction: targetDirection,
          amount,
          note: transferForm.note.trim() || undefined,
          date: transferForm.date ? new Date(transferForm.date).toISOString() : undefined,
        },
        {
          headers: { 'Idempotency-Key': makeIdempotencyKey('sav-tr') },
        }
      );
      transferSucceeded = true;

      // Close right-side panel & reset form cleanly after API confirms DB update
      closeTransferPanel();

      const transferMsg =
        targetDirection === 'deposit'
          ? `Đã nạp tiền ${formatVND(amount)} vào quỹ "${targetAccount.name}" thành công!`
          : `Đã rút tiền ${formatVND(amount)} từ quỹ "${targetAccount.name}" về ví "${targetLinkedWalletName}" thành công!`;
      showSuccess(transferMsg, 4500);
    } catch (ex) {
      showError(
        ex.response?.data?.message ||
          ex.response?.data?.error ||
          'Không thể tạo giao dịch tiết kiệm'
      );
    } finally {
      submittingTransferRef.current = false;
      setSubmittingTransfer(false);
    }

    if (transferSucceeded) {
      try {
        await Promise.all([
          loadBase(),
          selectedSavingsAccountId
            ? loadTransfers(1, selectedSavingsAccountId)
            : Promise.resolve(),
        ]);
      } catch {
        // Realtime SSE / next reload will resync if transient refresh fails
      }
    }
  };

  const deleteSavingsAccount = async (account) => {
    if (deletingAccountId) return;
    const balance = Math.round(Number(account.balance || 0));
    const linkedName = account.walletName || `Ví #${account.walletId}`;
    const hasBalance = balance > 0;

    const ok = await confirm({
      title: hasBalance
        ? 'Xác nhận hoàn tiền & xóa quỹ'
        : 'Xác nhận xóa quỹ tiết kiệm',
      message: hasBalance
        ? `Quỹ "${account.name}" hiện còn ${formatVND(balance)}. Trước khi xóa, toàn bộ ${formatVND(balance)} sẽ được hoàn về ví liên kết "${linkedName}" và lịch sử giao dịch vẫn được giữ nguyên. Bạn có chắc chắn muốn tiếp tục?`
        : `Bạn có chắc chắn muốn xóa quỹ tiết kiệm "${account.name}"? Lịch sử giao dịch trước đó vẫn được giữ nguyên.`,
      confirmText: hasBalance ? 'Hoàn tiền & Xóa quỹ' : 'Xóa quỹ',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      setDeletingAccountId(account.id);
      const { data } = await api.delete(`/savings/accounts/${account.id}`, {
        params: hasBalance ? { confirmRefund: 'true' } : undefined,
      });
      const delFundMsg =
        data?.message ||
        (hasBalance
          ? `Đã hoàn tiền ${formatVND(balance)} về ví "${linkedName}" và xóa quỹ "${account.name}" thành công!`
          : `Đã xóa quỹ tiết kiệm "${account.name}" thành công!`);
      showSuccess(delFundMsg, 4500);
      if (String(selectedSavingsAccountId) === String(account.id)) {
        closeSavingsAccountDetails();
      }
      if (transferPanelOpen && String(transferForm.savingsId) === String(account.id)) {
        closeTransferPanel();
      }
      await Promise.all([
        loadBase(),
        selectedSavingsAccountId &&
        String(selectedSavingsAccountId) !== String(account.id)
          ? loadTransfers(1, selectedSavingsAccountId)
          : Promise.resolve(),
      ]);
    } catch (ex) {
      showError(ex.response?.data?.message || 'Không thể xóa quỹ tiết kiệm');
    } finally {
      setDeletingAccountId(null);
    }
  };

  // --- Goals handlers ---

  const createGoal = async (e) => {
    e.preventDefault();
    if (submittingGoal) return;
    setGoalFormErrors({});
    const trimmedName = cleanEntityName(goalForm.name);
    const targetAmount = Number(unformatNumberInput(goalForm.targetAmount));
    const rawInit = unformatNumberInput(goalForm.initialAmount || '0');
    const initialAmount = rawInit === '' ? 0 : Number(rawInit);

    if (!trimmedName) {
      setGoalFormErrors({ name: 'Tên mục tiêu không được để trống' });
      focusInputRef(goalNameInputRef);
      return;
    }
    if (isDuplicateGoalName(trimmedName)) {
      setGoalFormErrors({ name: DUPLICATE_NAME_MESSAGE });
      showError(DUPLICATE_NAME_MESSAGE);
      focusInputRef(goalNameInputRef);
      return;
    }
    if (!Number.isInteger(targetAmount) || targetAmount <= 0) {
      setGoalFormErrors({ targetAmount: 'Số tiền mục tiêu phải là số nguyên lớn hơn 0' });
      return;
    }
    if (!Number.isInteger(initialAmount) || initialAmount < 0) {
      setGoalFormErrors({ initialAmount: 'Số tiền ban đầu phải là số nguyên không âm' });
      return;
    }
    if (!goalForm.walletId) {
      setGoalFormErrors({ walletId: 'Vui lòng chọn ví liên kết' });
      return;
    }
    const chosenWallet = walletById.get(Number(goalForm.walletId));
    if (initialAmount > 0 && chosenWallet && initialAmount > Number(chosenWallet.balance || 0)) {
      setGoalFormErrors({
        initialAmount: `Ví "${chosenWallet.name}" chỉ còn ${formatVND(chosenWallet.balance)}, không đủ số dư.`,
      });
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
      setSubmittingGoal(true);
      const { data: createdGoal } = await api.post(
        '/goals',
        {
          walletId: Number(goalForm.walletId),
          name: trimmedName,
          description: goalForm.description.trim() || undefined,
          targetAmount,
          initialAmount,
          targetDate: targetDate.toISOString(),
        },
        {
          headers: { 'Idempotency-Key': makeIdempotencyKey('goal-create') },
        }
      );
      const goalCreateMsg =
        createdGoal?.status === 'completed'
          ? `Chúc mừng! Đã hoàn thành mục tiêu "${trimmedName}" thành công!`
          : initialAmount > 0
            ? `Đã tạo mục tiêu và nạp ${formatVND(initialAmount)} vào "${trimmedName}" thành công!`
            : `Đã tạo mục tiêu tiết kiệm "${trimmedName}" thành công!`;
      showSuccess(goalCreateMsg, createdGoal?.status === 'completed' ? 5500 : 4500);
      setGoalForm(initialGoalForm);
      setGoalFormErrors({});
      setShowGoalModal(false);
      await Promise.all([loadGoals(), loadBase()]);
    } catch (ex) {
      const errData = ex.response?.data;
      const errorMessage =
        errData?.message ||
        errData?.details?.join?.(', ') ||
        'Không thể tạo mục tiêu';
      if (
        ex.response?.status === 409 ||
        errData?.code === 'DUPLICATE_NAME' ||
        errData?.field === 'name'
      ) {
        setGoalFormErrors({ name: errorMessage });
        showError(errorMessage);
        setTimeout(() => focusInputRef(goalNameInputRef), 0);
      } else if (
        errorMessage.toLowerCase().includes('ví') ||
        errorMessage.toLowerCase().includes('wallet')
      ) {
        setGoalFormErrors({ walletId: errorMessage });
      } else {
        showError(errorMessage);
      }
    } finally {
      setSubmittingGoal(false);
    }
  };

  const updateGoal = async (e) => {
    e.preventDefault();
    if (!selectedGoal || submittingGoal) return;
    setGoalFormErrors({});
    const trimmedName = cleanEntityName(goalForm.name);
    const targetAmount = Number(unformatNumberInput(goalForm.targetAmount));
    if (!trimmedName) {
      setGoalFormErrors({ name: 'Tên mục tiêu không được để trống' });
      focusInputRef(goalNameInputRef);
      return;
    }
    if (isDuplicateGoalName(trimmedName, selectedGoal.id)) {
      setGoalFormErrors({ name: DUPLICATE_NAME_MESSAGE });
      showError(DUPLICATE_NAME_MESSAGE);
      focusInputRef(goalNameInputRef);
      return;
    }
    if (!Number.isInteger(targetAmount) || targetAmount <= 0) {
      setGoalFormErrors({ targetAmount: 'Số tiền mục tiêu phải là số nguyên lớn hơn 0' });
      return;
    }
    if (!goalForm.walletId) {
      setGoalFormErrors({ walletId: 'Vui lòng chọn ví liên kết' });
      return;
    }

    const nextWalletId = Number(goalForm.walletId);
    const isChangingWallet = nextWalletId !== Number(selectedGoal.walletId);
    const currentSaved = Math.round(Number(selectedGoal.currentAmount || 0));
    const nextWallet = walletById.get(nextWalletId);
    const oldWalletName = selectedGoal.walletName || `Ví #${selectedGoal.walletId}`;

    let confirmWalletTransfer = false;
    if (isChangingWallet && currentSaved > 0) {
      const okTransfer = await confirm({
        title: 'Xác nhận chuyển ví liên kết mục tiêu',
        message: `Mục tiêu "${selectedGoal.name}" hiện đang có ${formatVND(currentSaved)}. Đổi ví liên kết sẽ chuyển toàn bộ ${formatVND(currentSaved)} liên kết từ ví "${oldWalletName}" sang ví "${nextWallet?.name || `#${nextWalletId}`}" và ghi nhận lịch sử nội bộ (không tính thu/chi). Bạn có chắc chắn muốn tiếp tục?`,
        confirmText: 'Xác nhận chuyển ví',
        variant: 'primary',
      });
      if (!okTransfer) return;
      confirmWalletTransfer = true;
    } else {
      const ok = await confirm({
        title: 'Xác nhận cập nhật mục tiêu',
        message: `Lưu các thay đổi cho mục tiêu "${trimmedName}"? Số tiền đã tiết kiệm (${formatVND(currentSaved)}) sẽ được giữ nguyên và hệ thống tự cập nhật lại tiến độ/trạng thái.`,
        confirmText: 'Cập nhật',
        variant: 'primary',
      });
      if (!ok) return;
    }

    try {
      setSubmittingGoal(true);
      const { data: updatedGoalRes } = await api.put(`/goals/${selectedGoal.id}`, {
        name: trimmedName,
        description: goalForm.description.trim(),
        targetAmount,
        targetDate: goalForm.targetDate
          ? new Date(goalForm.targetDate).toISOString()
          : undefined,
        ...(isChangingWallet ? { walletId: nextWalletId, confirmWalletTransfer } : {}),
      });
      const justCompleted =
        selectedGoal.status !== 'completed' && updatedGoalRes?.status === 'completed';
      const updateGoalMsg = confirmWalletTransfer
        ? `Đã chuyển tiền liên kết mục tiêu "${trimmedName}" sang ví "${nextWallet?.name || ''}" thành công!`
        : `Đã cập nhật mục tiêu "${trimmedName}" thành công!`;
      showSuccess(updateGoalMsg, 4500);
      if (justCompleted) {
        showSuccess(
          `Chúc mừng! Đã hoàn thành mục tiêu "${trimmedName}" thành công!`,
          5500
        );
      }
      setGoalForm(initialGoalForm);
      setGoalFormErrors({});
      setShowGoalModal(false);
      setSelectedGoal(null);
      await Promise.all([loadGoals(), loadBase()]);
    } catch (ex) {
      const errData = ex.response?.data;
      const errorMessage =
        errData?.message ||
        errData?.details?.join?.(', ') ||
        'Không thể cập nhật mục tiêu';
      if (
        ex.response?.status === 409 ||
        errData?.code === 'DUPLICATE_NAME' ||
        errData?.field === 'name'
      ) {
        setGoalFormErrors({ name: errorMessage });
        showError(errorMessage);
        setTimeout(() => focusInputRef(goalNameInputRef), 0);
      } else {
        showError(errorMessage);
      }
    } finally {
      setSubmittingGoal(false);
    }
  };

  const deleteGoal = async (goal) => {
    const refund = Math.round(Number(goal.currentAmount || 0));
    const linkedActiveWallet = walletById.get(Number(goal.walletId));
    const oldWalletValid =
      Boolean(linkedActiveWallet) &&
      (linkedActiveWallet.status || 'active') === 'active' &&
      !goal.walletIsDeleted;

    if (refund > 0 && !oldWalletValid) {
      setDeleteRefundModal({
        goal,
        refundWalletId: wallets[0] ? String(wallets[0].id) : '',
        submitting: false,
      });
      return;
    }

    const ok = await confirm({
      title: refund > 0 ? 'Xác nhận hoàn tiền & xóa mục tiêu' : 'Xác nhận xóa mục tiêu',
      message:
        refund > 0
          ? `Mục tiêu "${goal.name}" hiện còn ${formatVND(refund)}. Toàn bộ ${formatVND(refund)} sẽ được hoàn về ví liên kết "${linkedActiveWallet?.name || goal.walletName || ''}" trước khi xóa và lịch sử giao dịch vẫn được giữ nguyên. Bạn có chắc chắn muốn tiếp tục?`
          : `Bạn có chắc chắn muốn xóa mục tiêu "${goal.name}"? Lịch sử giao dịch trước đó vẫn được giữ nguyên.`,
      confirmText: refund > 0 ? 'Hoàn tiền & Xóa mục tiêu' : 'Xóa mục tiêu',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      const { data } = await api.delete(`/goals/${goal.id}`, {
        params: refund > 0 ? { confirmRefund: 'true' } : undefined,
      });
      const delGoalMsg =
        data?.message ||
        (refund > 0
          ? `Đã hoàn tiền ${formatVND(refund)} và xóa mục tiêu "${goal.name}" thành công!`
          : `Đã xóa mục tiêu "${goal.name}" thành công!`);
      showSuccess(delGoalMsg, 4500);
      if (selectedGoal?.id === goal.id) setSelectedGoal(null);
      if (String(goalTxPanelGoalId) === String(goal.id)) closeGoalTxPanel();
      await Promise.all([loadGoals(), loadBase()]);
    } catch (ex) {
      if (ex.response?.data?.code === 'REFUND_WALLET_REQUIRED') {
        await loadBase();
        if (ex.response?.data?.message) {
          showError(ex.response.data.message);
        }
        setDeleteRefundModal({
          goal,
          refundWalletId: wallets[0] ? String(wallets[0].id) : '',
          submitting: false,
        });
        return;
      }
      showError(ex.response?.data?.message || 'Không thể xóa mục tiêu');
    }
  };

  const submitDeleteGoalWithAlternateWallet = async (e) => {
    e.preventDefault();
    if (!deleteRefundModal || deleteRefundModal.submitting) return;
    if (!deleteRefundModal.refundWalletId) {
      showError('Vui lòng chọn ví đang hoạt động để nhận hoàn tiền.');
      return;
    }
    try {
      setDeleteRefundModal((prev) => ({ ...prev, submitting: true }));
      const { goal, refundWalletId } = deleteRefundModal;
      const { data } = await api.delete(`/goals/${goal.id}`, {
        params: {
          confirmRefund: 'true',
          refundWalletId: Number(refundWalletId),
        },
      });
      setDeleteRefundModal(null);
      const altDelMsg =
        data?.message || `Đã hoàn tiền và xóa mục tiêu "${goal.name}" thành công!`;
      showSuccess(altDelMsg, 4500);
      if (selectedGoal?.id === goal.id) setSelectedGoal(null);
      if (String(goalTxPanelGoalId) === String(goal.id)) closeGoalTxPanel();
      await Promise.all([loadGoals(), loadBase()]);
    } catch (ex) {
      setDeleteRefundModal((prev) => ({
        ...prev,
        submitting: false,
      }));
      showError(ex.response?.data?.message || 'Không thể hoàn tiền và xóa mục tiêu');
    }
  };

  const goalTxTarget = useMemo(
    () =>
      goalTxPanelGoalId
        ? goals.find((g) => String(g.id) === String(goalTxPanelGoalId)) || null
        : null,
    [goals, goalTxPanelGoalId]
  );
  const goalTxPanelOpen = Boolean(goalTxTarget);

  const openGoalTxPanel = (goal, type = 'deposit') => {
    const safeType = goal.status === 'completed' ? 'withdraw' : type;
    submittingGoalTxRef.current = false;
    setSubmittingGoalTx(false);
    setGoalTxPanelGoalId(String(goal.id));
    setTransactionType(safeType);
    setTransactionForm({ amount: '', note: '' });
    setTransactionFormErrors({});
    setTimeout(() => {
      goalTxPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  };

  const closeGoalTxPanel = () => {
    setGoalTxPanelGoalId('');
    setTransactionType('deposit');
    setTransactionForm({ amount: '', note: '' });
    setTransactionFormErrors({});
  };

  const addFunds = async (e) => {
    e.preventDefault();
    if (!goalTxTarget || submittingGoalTx || submittingGoalTxRef.current) return;
    setTransactionFormErrors({});
    const targetGoal = goalTxTarget;
    if (targetGoal.status === 'completed') {
      const msg = 'Mục tiêu đã hoàn thành, không thể nạp thêm tiền.';
      setTransactionFormErrors({ amount: msg });
      showError(msg);
      return;
    }
    const targetGoalId = targetGoal.id;
    const amount = Number(unformatNumberInput(transactionForm.amount));
    if (!Number.isInteger(amount) || amount <= 0) {
      const msg = 'Số tiền phải là số nguyên lớn hơn 0';
      setTransactionFormErrors({ amount: msg });
      showError(msg);
      return;
    }

    const goalWallet = walletById.get(Number(targetGoal.walletId));
    if (goalWallet && amount > Number(goalWallet.balance || 0)) {
      const msg = `Ví "${goalWallet.name}" chỉ có ${formatVND(goalWallet.balance)}, không đủ số dư.`;
      setTransactionFormErrors({ amount: msg });
      showError(msg);
      return;
    }

    const remaining = Number(targetGoal.stats?.amountRemaining ?? 0);
    if (amount > remaining) {
      const surplusAmount = amount - Math.max(0, remaining);
      const ok = await confirm({
        title: 'Xác nhận nạp vượt mục tiêu',
        message: `Số tiền bạn nhập sẽ vượt mục tiêu ${formatVND(surplusAmount)}. Tiền vẫn được giữ nguyên trong mục tiêu và trạng thái sẽ chuyển sang Hoàn thành. Bạn có muốn tiếp tục?`,
        confirmText: 'Tiếp tục',
        variant: 'primary',
      });
      if (!ok) return;
    }

    let depositSucceeded = false;
    try {
      submittingGoalTxRef.current = true;
      setSubmittingGoalTx(true);
      const { data } = await api.post(
        `/goals/${targetGoalId}/deposit`,
        {
          walletId: Number(targetGoal.walletId),
          amount,
          note: transactionForm.note.trim() || undefined,
        },
        {
          headers: { 'Idempotency-Key': makeIdempotencyKey('goal-dep') },
        }
      );
      depositSucceeded = true;
      const wasCompleted = targetGoal.status === 'completed';
      const isNowCompleted = data?.status === 'completed';
      const goalNameDisplay = targetGoal.name;

      closeGoalTxPanel();

      showSuccess(
        `Đã nạp tiền ${formatVND(amount)} vào mục tiêu "${goalNameDisplay}" thành công!`,
        4500
      );
      if (!wasCompleted && isNowCompleted) {
        showSuccess(
          `Chúc mừng! Đã hoàn thành mục tiêu "${goalNameDisplay}" thành công!`,
          5500
        );
      }
    } catch (ex) {
      const errMsg = ex.response?.data?.message || 'Không thể thêm tiền';
      setTransactionFormErrors({ amount: errMsg });
      showError(errMsg);
    } finally {
      submittingGoalTxRef.current = false;
      setSubmittingGoalTx(false);
    }

    if (depositSucceeded) {
      try {
        const [freshGoals] = await Promise.all([loadGoals(), loadBase()]);
        if (selectedGoal?.id === targetGoalId) {
          const updatedGoal = freshGoals.find((g) => g.id === targetGoalId);
          setSelectedGoal(updatedGoal || null);
          if (updatedGoal) {
            await loadGoalTransactions(targetGoalId);
          }
        }
      } catch {
        // Realtime SSE will resync
      }
    }
  };

  const withdrawFunds = async (e) => {
    e.preventDefault();
    if (!goalTxTarget || submittingGoalTx || submittingGoalTxRef.current) return;
    setTransactionFormErrors({});
    const targetGoal = goalTxTarget;
    const targetGoalId = targetGoal.id;
    const amount = Number(unformatNumberInput(transactionForm.amount));
    if (!Number.isInteger(amount) || amount <= 0) {
      const msg = 'Số tiền phải là số nguyên lớn hơn 0';
      setTransactionFormErrors({ amount: msg });
      showError(msg);
      return;
    }
    if (amount > Number(targetGoal.currentAmount || 0)) {
      const msg = `Mục tiêu chỉ còn ${formatVND(targetGoal.currentAmount)}, không thể rút vượt số dư.`;
      setTransactionFormErrors({ amount: msg });
      showError(msg);
      return;
    }
    const willDropBelowTarget =
      targetGoal.status === 'completed' &&
      Number(targetGoal.currentAmount) - amount < Number(targetGoal.targetAmount);
    const ok = await confirm({
      title: 'Xác nhận rút tiền',
      message: willDropBelowTarget
        ? `Bạn có chắc chắn muốn rút ${formatVND(amount)} từ mục tiêu "${targetGoal.name}" về ví liên kết "${targetGoal.walletName || ''}"? Vì số tiền còn lại thấp hơn mục tiêu, trạng thái sẽ tự động cập nhật lại.`
        : `Bạn có chắc chắn muốn rút ${formatVND(amount)} từ mục tiêu "${targetGoal.name}" về ví liên kết "${targetGoal.walletName || ''}"?`,
      confirmText: 'Rút tiền',
      variant: 'primary',
    });
    if (!ok) return;

    let withdrawSucceeded = false;
    try {
      submittingGoalTxRef.current = true;
      setSubmittingGoalTx(true);
      await api.post(
        `/goals/${targetGoalId}/withdraw`,
        {
          walletId: Number(targetGoal.walletId),
          amount,
          note: transactionForm.note.trim() || undefined,
        },
        {
          headers: { 'Idempotency-Key': makeIdempotencyKey('goal-wdr') },
        }
      );
      withdrawSucceeded = true;

      closeGoalTxPanel();

      const goalWithdrawMsg = `Đã rút tiền ${formatVND(amount)} từ mục tiêu "${targetGoal.name}" về ví "${targetGoal.walletName || ''}" thành công!`;
      showSuccess(goalWithdrawMsg, 4500);
    } catch (ex) {
      const errMsg = ex.response?.data?.message || 'Không thể rút tiền';
      setTransactionFormErrors({ amount: errMsg });
      showError(errMsg);
    } finally {
      submittingGoalTxRef.current = false;
      setSubmittingGoalTx(false);
    }

    if (withdrawSucceeded) {
      try {
        const [freshGoals] = await Promise.all([loadGoals(), loadBase()]);
        if (selectedGoal?.id === targetGoalId) {
          const updatedGoal = freshGoals.find((g) => g.id === targetGoalId);
          setSelectedGoal(updatedGoal || null);
          if (updatedGoal) {
            await loadGoalTransactions(targetGoalId);
          }
        }
      } catch {
        // Realtime SSE will resync
      }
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
        description: goal.description || '',
        targetAmount: formatNumberInput(String(Math.round(Number(goal.targetAmount)))),
        initialAmount: '0',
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

  const viewGoalDetails = async (goal) => {
    setSelectedGoal(goal);
    await loadGoalTransactions(goal.id);
    setTimeout(() => {
      goalDetailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const totalAccounts = accounts.reduce((s, a) => s + Number(a.balance || 0), 0);
  const totalWalletsBalance = wallets.reduce((s, w) => s + Number(w.balance || 0), 0);
  const totalGoals =
    goalDashboard?.totalSavings ??
    goals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);

  const completedGoalsCount = Number(goalDashboard?.completedGoals ?? 0);
  const activeGoalsCount = Math.max(
    0,
    Number(goalDashboard?.totalGoals ?? 0) - completedGoalsCount
  );

  const goalStatusTabs = useMemo(
    () => [
      { value: 'active', label: `Đang thực hiện (${activeGoalsCount})` },
      { value: 'completed', label: `Đã hoàn thành (${completedGoalsCount})` },
    ],
    [activeGoalsCount, completedGoalsCount]
  );

  const depositAmountValue = Number(unformatNumberInput(transactionForm.amount));
  const remainingGoalAmount = Number(goalTxTarget?.stats?.amountRemaining ?? 0);
  const depositExceedsGoal =
    transactionType === 'deposit' &&
    goalTxTarget &&
    Number.isFinite(depositAmountValue) &&
    depositAmountValue > remainingGoalAmount;

  const totalTransferPages = Math.max(1, Math.ceil(transferTotal / 15));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tiết kiệm & Mục tiêu"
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
        onChange={(tab) => {
          setActiveTab(tab);
        }}
        layoutId="savings-main-tabs"
      />

      {activeTab === 'accounts' && (
        <div className="space-y-6">
          <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StaggerItem>
              <KpiCard
                tone="savings"
                label="Tổng số dư quỹ"
                icon={PiggyBank}
                value={formatVND(totalAccounts)}
                footer={`${accounts.length} quỹ đang hoạt động`}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone="primary"
                label="Tổng số dư ví khả dụng"
                icon={Wallet}
                value={formatVND(totalWalletsBalance)}
                footer={`${wallets.length} ví đang hoạt động`}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone="income"
                label="Tài sản ví + quỹ"
                icon={TrendingUp}
                value={formatVND(totalWalletsBalance + totalAccounts)}
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                tone="warning"
                label="Lượt chuyển nội bộ"
                icon={ArrowLeftRight}
                value={totalSavingsTransfersCount}
                footer="Tổng lượt nạp / rút quỹ"
              />
            </StaggerItem>
          </StaggerContainer>

          <div
            className={`grid items-start gap-6 transition-all duration-300 ${
              transferPanelOpen ? 'lg:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            <Card
              variant="glass"
              className="flex flex-col justify-between transition-all duration-300"
            >
              <div>
                <CardHeader bordered>
                  <div>
                    <CardTitle>Quỹ tiết kiệm</CardTitle>
                  </div>
                </CardHeader>

                {accounts.length === 0 ? (
                  <EmptyState
                    icon={PiggyBank}
                    title="Chưa có quỹ tiết kiệm"
                    className="py-8"
                  />
                ) : (
                  <div
                    className={`grid gap-4 transition-all duration-300 ${
                      transferPanelOpen
                        ? 'sm:grid-cols-2'
                        : 'sm:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {accounts.map((a) => {
                      const linkedW = walletById.get(Number(a.walletId));
                      const linkedBalance =
                        linkedW?.balance ?? Number(a.walletBalance ?? 0);
                      const isWalletInactive =
                        (linkedW?.status ?? a.walletStatus) === 'inactive';
                      const fundBalance = Math.round(Number(a.balance || 0));
                      const isSelectedForDetails =
                        String(selectedSavingsAccountId) === String(a.id);
                      const isActiveInTransferPanel =
                        transferPanelOpen && String(transferForm.savingsId) === String(a.id);

                      return (
                        <div
                          key={a.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => viewSavingsAccountDetails(a)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              viewSavingsAccountDetails(a);
                            }
                          }}
                          className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition-all ds-hover-lift ds-focus-ring ${
                            isSelectedForDetails || isActiveInTransferPanel
                              ? 'border-app-primary bg-app-primary-soft/40 ring-2 ring-app-primary/25'
                              : 'border-app-border bg-app-surface/80'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <p className="min-w-0 flex-1 truncate text-sm font-bold text-app-text">
                                {a.name}
                              </p>
                              <div className="flex shrink-0 items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Sửa tên quỹ ${a.name}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditAccountModal(a);
                                  }}
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Xóa quỹ tiết kiệm ${a.name}`}
                                  loading={deletingAccountId === a.id}
                                  className="text-app-muted hover:text-app-danger"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteSavingsAccount(a);
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant="savings"
                                size="sm"
                                icon={Wallet}
                                className="max-w-full overflow-hidden"
                              >
                                <span className="truncate">
                                  {a.walletName || `Ví #${a.walletId}`}
                                </span>
                              </Badge>
                              {isSelectedForDetails && (
                                <Badge variant="primary" size="sm" dot>
                                  Đang xem chi tiết
                                </Badge>
                              )}
                              {isActiveInTransferPanel && (
                                <Badge
                                  variant={
                                    transferForm.direction === 'deposit'
                                      ? 'success'
                                      : 'info'
                                  }
                                  size="sm"
                                  dot
                                >
                                  {transferForm.direction === 'deposit'
                                    ? 'Đang nạp tiền'
                                    : 'Đang rút tiền'}
                                </Badge>
                              )}
                              {isWalletInactive && (
                                <Badge variant="warning" size="sm">
                                  Ví tạm ngừng
                                </Badge>
                              )}
                            </div>

                            <p className="mt-3 text-2xl font-bold ds-tabular text-app-text">
                              {formatVND(fundBalance)}
                            </p>
                            <p className="mt-0.5 text-[11px] ds-tabular text-app-muted">
                              Ví liên kết còn: {formatVND(linkedBalance)}
                            </p>
                          </div>

                          <div className="mt-4 flex gap-2 border-t border-app-border pt-3">
                            <Button
                              variant="success"
                              size="sm"
                              fullWidth
                              leftIcon={ArrowDownToLine}
                              disabled={isWalletInactive}
                              onClick={(e) => {
                                e.stopPropagation();
                                openTransferPanel(a, 'deposit');
                              }}
                            >
                              Nạp tiền
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              fullWidth
                              leftIcon={ArrowUpFromLine}
                              disabled={fundBalance <= 0 || isWalletInactive}
                              onClick={(e) => {
                                e.stopPropagation();
                                openTransferPanel(a, 'withdraw');
                              }}
                            >
                              Rút tiền
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-6 border-t border-app-border pt-5">
                <h3 className="mb-3 text-sm font-semibold text-app-text">
                  Tạo quỹ mới
                </h3>
                <form onSubmit={createAccount} className="space-y-3">
                  <div
                    className={`grid gap-3 ${
                      transferPanelOpen
                        ? 'sm:grid-cols-2 sm:items-start'
                        : 'sm:grid-cols-2 sm:items-start lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]'
                    }`}
                  >
                    <Input
                      ref={newFundNameInputRef}
                      label="Tên quỹ"
                      placeholder="Ví dụ: Quỹ dự phòng"
                      value={newName}
                      error={newFundNameError}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setNewName(nextVal);
                        if (newFundNameError) {
                          const cleaned = cleanEntityName(nextVal);
                          if (!cleaned || !isDuplicateFundName(cleaned)) {
                            setNewFundNameError('');
                          }
                        }
                      }}
                      required
                    />
                    <Select
                      label="Ví liên kết"
                      placeholder="Chọn ví liên kết"
                      value={newWalletId}
                      onChange={(e) => setNewWalletId(e.target.value)}
                      required
                    >
                      {wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} — {formatVND(w.balance)}
                        </option>
                      ))}
                    </Select>
                    <Input
                      label="Số dư ban đầu (VNĐ)"
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      className="ds-tabular font-semibold"
                      value={newBalance}
                      onChange={(e) =>
                        setNewBalance(formatNumberInput(e.target.value))
                      }
                    />
                    <div className={transferPanelOpen ? 'sm:pt-[26px]' : 'sm:pt-[26px]'}>
                      <Button
                        type="submit"
                        leftIcon={Plus}
                        fullWidth={transferPanelOpen}
                        loading={creatingAccount}
                        disabled={
                          wallets.length === 0 ||
                          !newWalletId ||
                          !newName.trim() ||
                          createBalanceInvalid ||
                          createExceedsWallet
                        }
                      >
                        Tạo quỹ
                      </Button>
                    </div>
                  </div>

                  {wallets.length === 0 ? (
                    <p
                      className="text-xs font-medium"
                      style={{ color: 'var(--app-warning-text)' }}
                    >
                      Cần tạo ít nhất 1 ví đang hoạt động trước khi tạo quỹ.
                    </p>
                  ) : createExceedsWallet ? (
                    <p
                      className="text-xs font-semibold"
                      style={{ color: 'var(--app-danger-text)' }}
                    >
                      Ví &ldquo;{selectedCreateWallet?.name}&rdquo; chỉ còn{' '}
                      {formatVND(selectedCreateWallet?.balance)}, không đủ cho số dư ban đầu{' '}
                      {formatVND(parsedNewBalance)}.
                    </p>
                  ) : null}
                </form>
              </div>
            </Card>

            <AnimatePresence initial={false}>
              {transferPanelOpen && (
                <motion.div
                  ref={transferPanelRef}
                  key="savings-transfer-panel"
                  data-transfer-panel=""
                  initial={{ opacity: 0, x: 24, scale: 0.98 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 24, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: MOTION_EASE }}
                  className="w-full"
                >
                  <Card variant="glass-strong">
                    <CardHeader bordered>
                      <div className="min-w-0 flex-1">
                        <CardTitle>
                          {transferForm.direction === 'deposit'
                            ? 'Nạp tiền vào quỹ'
                            : 'Rút tiền về ví liên kết'}
                        </CardTitle>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Đóng panel nạp rút"
                        disabled={submittingTransfer}
                        onClick={closeTransferPanel}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </CardHeader>

                    <form onSubmit={createTransfer} className="space-y-4">
                      <Select
                        label="Quỹ tiết kiệm"
                        placeholder="Chọn quỹ"
                        disabled={submittingTransfer}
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

                      <div className="rounded-xl border border-app-border bg-app-soft/60 px-3.5 py-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">
                          Ví liên kết của quỹ
                        </p>
                        {transferLinkedWallet ? (
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-app-text">
                              <Wallet className="h-4 w-4 text-app-primary" />
                              {transferLinkedWallet.name}
                            </span>
                            <span className="text-sm font-bold ds-tabular text-app-primary">
                              {formatVND(transferLinkedWallet.balance)}
                            </span>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-app-muted">
                            Chọn quỹ tiết kiệm để hiển thị ví liên kết.
                          </p>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Select
                          label="Hướng chuyển"
                          disabled={submittingTransfer}
                          value={transferForm.direction}
                          onChange={(e) =>
                            setTransferForm((f) => ({ ...f, direction: e.target.value }))
                          }
                        >
                          <option value="deposit">Nạp tiền (Ví → Quỹ)</option>
                          <option value="withdraw">Rút tiền (Quỹ → Ví)</option>
                        </Select>

                        <div>
                          <Input
                            label="Số tiền (VNĐ)"
                            type="text"
                            inputMode="numeric"
                            placeholder="0"
                            className="font-semibold ds-tabular"
                            disabled={submittingTransfer}
                            value={transferForm.amount}
                            onChange={(e) =>
                              setTransferForm((f) => ({
                                ...f,
                                amount: formatNumberInput(e.target.value),
                              }))
                            }
                            required
                          />
                          {transferForm.direction === 'withdraw' &&
                            selectedTransferAccount &&
                            Number(selectedTransferAccount.balance) > 0 && (
                              <button
                                type="button"
                                disabled={submittingTransfer}
                                onClick={() =>
                                  setTransferForm((f) => ({
                                    ...f,
                                    amount: formatNumberInput(
                                      String(Math.round(Number(selectedTransferAccount.balance)))
                                    ),
                                  }))
                                }
                                className="mt-1 text-xs font-semibold text-app-primary hover:underline disabled:opacity-50"
                              >
                                Rút toàn bộ ({formatVND(selectedTransferAccount.balance)})
                              </button>
                            )}
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          label="Ngày thực hiện"
                          type="datetime-local"
                          max={getCurrentDateTimeLocalString()}
                          disabled={submittingTransfer}
                          value={transferForm.date}
                          onChange={(e) =>
                            setTransferForm((f) => ({
                              ...f,
                              date: clampDateTimeLocal(e.target.value),
                            }))
                          }
                        />
                        <Input
                          label="Ghi chú"
                          placeholder="Tùy chọn"
                          disabled={submittingTransfer}
                          value={transferForm.note}
                          onChange={(e) =>
                            setTransferForm((f) => ({ ...f, note: e.target.value }))
                          }
                        />
                      </div>

                      {transferWalletInactive && (
                        <p
                          className="text-xs font-semibold"
                          style={{ color: 'var(--app-danger-text)' }}
                        >
                          Ví liên kết &ldquo;{transferLinkedWallet?.name}&rdquo; đang tạm ngừng sử dụng. Vui lòng khôi phục ví trước khi nạp/rút.
                        </p>
                      )}

                      {exceedsWalletLimit && (
                        <p
                          className="text-xs font-semibold"
                          style={{ color: 'var(--app-danger-text)' }}
                        >
                          Cảnh báo: Số tiền nạp vượt số dư ví liên kết (
                          {formatVND(transferLinkedWallet.balance)}).
                        </p>
                      )}

                      {exceedsSavingsLimit && (
                        <p
                          className="text-xs font-semibold"
                          style={{ color: 'var(--app-danger-text)' }}
                        >
                          Cảnh báo: Số tiền rút vượt số dư quỹ hiện tại (
                          {formatVND(selectedTransferAccount.balance)}).
                        </p>
                      )}

                      {(accounts.length === 0 || wallets.length === 0) && (
                        <p className="text-xs text-app-muted">
                          Cần có ít nhất 1 ví và 1 quỹ tiết kiệm để chuyển tiền.
                        </p>
                      )}

                      <div className="flex gap-3 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="lg"
                          disabled={submittingTransfer}
                          onClick={closeTransferPanel}
                          className="shrink-0"
                        >
                          Hủy
                        </Button>
                        <Button
                          type="submit"
                          variant={transferForm.direction === 'deposit' ? 'success' : 'primary'}
                          fullWidth
                          size="lg"
                          loading={submittingTransfer}
                          leftIcon={
                            transferForm.direction === 'deposit'
                              ? ArrowDownToLine
                              : ArrowUpFromLine
                          }
                          disabled={
                            submittingTransfer ||
                            accounts.length === 0 ||
                            !selectedTransferAccount ||
                            !transferLinkedWallet ||
                            transferWalletInactive ||
                            exceedsWalletLimit ||
                            exceedsSavingsLimit
                          }
                        >
                          {transferForm.direction === 'deposit'
                            ? 'Xác nhận nạp tiền'
                            : 'Xác nhận rút tiền'}
                        </Button>
                      </div>
                    </form>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {selectedSavingsAccount && (() => {
            const detailLinkedW = walletById.get(Number(selectedSavingsAccount.walletId));
            const detailLinkedBalance =
              detailLinkedW?.balance ?? Number(selectedSavingsAccount.walletBalance ?? 0);
            const detailLinkedName =
              detailLinkedW?.name ||
              selectedSavingsAccount.walletName ||
              `Ví #${selectedSavingsAccount.walletId}`;
            const detailWalletInactive =
              (detailLinkedW?.status ?? selectedSavingsAccount.walletStatus) === 'inactive';

            return (
              <div ref={savingsHistoryRef}>
                <Card variant="glass-strong">
                  <CardHeader bordered>
                    <div>
                      <CardTitle>
                        Chi tiết quỹ tiết kiệm: {selectedSavingsAccount.name}
                      </CardTitle>
                      <CardDescription>
                        Ví liên kết: {detailLinkedName} · {transferTotal} giao dịch
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Đóng chi tiết"
                      onClick={closeSavingsAccountDetails}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </CardHeader>

                  <div className="mb-6 grid gap-4 md:grid-cols-2">
                    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-app-border bg-app-soft/70 p-4 text-xs">
                      <div>
                        <p className="text-app-muted">Số dư quỹ hiện tại</p>
                        <p className="mt-1 text-base font-bold ds-tabular text-app-text">
                          {formatVND(selectedSavingsAccount.balance)}
                        </p>
                      </div>
                      <div>
                        <p className="text-app-muted">Ví liên kết</p>
                        <p className="mt-1 truncate font-bold text-app-text">
                          {detailLinkedName}
                        </p>
                        <p className="mt-0.5 font-semibold ds-tabular text-app-primary">
                          Còn: {formatVND(detailLinkedBalance)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-app-border bg-app-soft/70 p-4 text-xs">
                      <div>
                        <p className="text-app-muted">Số giao dịch nạp / rút</p>
                        <p className="mt-1 text-base font-bold ds-tabular text-app-text">
                          {transferTotal}
                        </p>
                      </div>
                      <div>
                        <p className="text-app-muted">Trạng thái ví liên kết</p>
                        <div className="mt-1.5">
                          <Badge
                            variant={detailWalletInactive ? 'warning' : 'success'}
                            size="sm"
                            dot
                          >
                            {detailWalletInactive ? 'Tạm ngừng' : 'Đang hoạt động'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>

                  <h3 className="mb-3 text-sm font-semibold text-app-text">
                    Lịch sử giao dịch quỹ tiết kiệm
                  </h3>
                  <Table>
                    <TableHeader>
                      <TableRow hoverable={false}>
                        <TableHead>Ngày</TableHead>
                        <TableHead>Loại</TableHead>
                        <TableHead>Ví</TableHead>
                        <TableHead align="right">Số tiền</TableHead>
                        <TableHead>Ghi chú</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transfers.length === 0 ? (
                        <TableEmpty colSpan={5} message="Chưa có giao dịch nào." />
                      ) : (
                        transfers.map((t) => (
                          <TableRow key={t.id}>
                            <TableCell className="whitespace-nowrap ds-tabular">
                              {new Date(t.date).toLocaleString('vi-VN')}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={t.direction === 'deposit' ? 'income' : 'expense'}
                                size="sm"
                              >
                                {t.direction === 'deposit' ? 'Nạp tiền' : 'Rút tiền'}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-medium text-app-text">
                              {t.walletName || detailLinkedName}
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

                  {transferTotal > 15 && (
                    <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-app-border pt-3.5 text-sm text-app-muted sm:flex-row">
                      <span className="ds-tabular">Tổng: {transferTotal} bản ghi</span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={ChevronLeft}
                          disabled={transferPage <= 1}
                          onClick={() =>
                            loadTransfers(transferPage - 1, selectedSavingsAccountId)
                          }
                        >
                          Trước
                        </Button>
                        <span className="px-2 text-xs font-semibold ds-tabular text-app-text">
                          Trang {transferPage} / {totalTransferPages}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          rightIcon={ChevronRight}
                          disabled={transferPage * 15 >= transferTotal}
                          onClick={() =>
                            loadTransfers(transferPage + 1, selectedSavingsAccountId)
                          }
                        >
                          Sau
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              </div>
            );
          })()}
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

          <div className="flex flex-wrap items-center justify-between gap-4">
            <Tabs
              items={goalStatusTabs}
              value={goalStatusFilter}
              onChange={(nextStatus) => {
                closeGoalTxPanel();
                setGoalStatusFilter(nextStatus);
              }}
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
              action={
                goalStatusFilter === 'active' ? (
                  <Button leftIcon={Plus} onClick={() => openGoalModal()}>
                    Tạo mục tiêu đầu tiên
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div
              className={`grid items-start gap-6 transition-all duration-300 ${
                goalTxPanelOpen ? 'lg:grid-cols-12' : 'grid-cols-1'
              }`}
            >
              <div
                data-goals-list=""
                className={`grid gap-4 transition-all duration-300 ${
                  goalTxPanelOpen
                    ? 'lg:col-span-7 sm:grid-cols-2'
                    : 'md:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {goals.map((goal) => {
                  const stats = goal.stats || {};
                  const isCompleted = goal.status === 'completed';
                  const isOverdue = goal.status === 'overdue';
                  const progress = Number(stats.progress || 0);
                  const linkedWalletObj = walletById.get(Number(goal.walletId));
                  const isWalletUnavailable =
                    Boolean(goal.walletIsDeleted) ||
                    (linkedWalletObj?.status ?? goal.walletStatus) === 'inactive' ||
                    !linkedWalletObj;

                  const isSelectedGoal = selectedGoal?.id === goal.id;
                  const isActiveInGoalTxPanel =
                    goalTxPanelOpen && String(goalTxPanelGoalId) === String(goal.id);

                  return (
                    <Card
                      key={goal.id}
                      variant="glass"
                      hoverable
                      onClick={() => viewGoalDetails(goal)}
                      className={`flex flex-col justify-between transition-all ${
                        isSelectedGoal || isActiveInGoalTxPanel
                          ? 'border-app-primary ring-2 ring-app-primary/25'
                          : ''
                      }`}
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
                                deleteGoal(goal);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>

                        <h4 className="mt-3 truncate text-base font-bold text-app-text">
                          {goal.name}
                        </h4>
                        {goal.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-app-muted">
                            {goal.description}
                          </p>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="savings"
                            size="sm"
                            icon={Wallet}
                            className="max-w-full overflow-hidden"
                          >
                            <span className="truncate">
                              {goal.walletName || `Ví #${goal.walletId}`}
                            </span>
                          </Badge>
                          {isSelectedGoal && (
                            <Badge variant="primary" size="sm" dot>
                              Đang xem chi tiết
                            </Badge>
                          )}
                          {isActiveInGoalTxPanel && (
                            <Badge
                              variant={transactionType === 'deposit' ? 'success' : 'info'}
                              size="sm"
                              dot
                            >
                              {transactionType === 'deposit'
                                ? 'Đang nạp tiền'
                                : 'Đang rút tiền'}
                            </Badge>
                          )}
                          {isWalletUnavailable && (
                            <Badge variant="warning" size="sm">
                              Ví không khả dụng
                            </Badge>
                          )}
                        </div>

                        <div className="mt-2.5">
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
                              {stats.daysRemaining < 0 ? 'Quá hạn: ' : 'Còn lại: '}
                              <strong className="text-app-text ds-tabular">
                                {Math.abs(stats.daysRemaining)} ngày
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
                                    {new Date(
                                      analysisItem.estimatedCompletionDate
                                    ).toLocaleDateString('vi-VN')}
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

                      <div className="mt-5 flex gap-2 border-t border-app-border pt-4">
                        {!isCompleted && (
                          <Button
                            variant="success"
                            size="sm"
                            fullWidth
                            leftIcon={ArrowDownToLine}
                            disabled={isWalletUnavailable}
                            onClick={(e) => {
                              e.stopPropagation();
                              openGoalTxPanel(goal, 'deposit');
                            }}
                          >
                            Nạp tiền
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          fullWidth
                          leftIcon={ArrowUpFromLine}
                          disabled={Number(goal.currentAmount || 0) <= 0 || isWalletUnavailable}
                          onClick={(e) => {
                            e.stopPropagation();
                            openGoalTxPanel(goal, 'withdraw');
                          }}
                        >
                          Rút tiền
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <AnimatePresence initial={false}>
                {goalTxPanelOpen && goalTxTarget && (() => {
                  const isGoalTxTargetCompleted = goalTxTarget.status === 'completed';
                  const goalWallet = walletById.get(Number(goalTxTarget.walletId));
                  const goalWalletBalance = Number(
                    goalWallet?.balance ?? goalTxTarget.walletBalance ?? 0
                  );
                  const goalWalletUnavailable =
                    Boolean(goalTxTarget.walletIsDeleted) ||
                    (goalWallet?.status ?? goalTxTarget.walletStatus) === 'inactive' ||
                    !goalWallet;
                  const goalTxExceedsWallet =
                    transactionType === 'deposit' &&
                    Number.isFinite(depositAmountValue) &&
                    depositAmountValue > goalWalletBalance;
                  const goalTxExceedsSaved =
                    transactionType === 'withdraw' &&
                    Number.isFinite(depositAmountValue) &&
                    depositAmountValue > Number(goalTxTarget.currentAmount || 0);
                  const willRevertCompleted =
                    transactionType === 'withdraw' &&
                    goalTxTarget.status === 'completed' &&
                    Number.isFinite(depositAmountValue) &&
                    depositAmountValue > 0 &&
                    Number(goalTxTarget.currentAmount) - depositAmountValue <
                      Number(goalTxTarget.targetAmount);

                  return (
                    <motion.div
                      ref={goalTxPanelRef}
                      key="goal-tx-panel"
                      data-goal-tx-panel=""
                      initial={{ opacity: 0, x: 24, scale: 0.98 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 24, scale: 0.98 }}
                      transition={{ duration: 0.22, ease: MOTION_EASE }}
                      className="w-full lg:col-span-5"
                    >
                      <Card variant="glass-strong">
                        <CardHeader bordered>
                          <div className="min-w-0 flex-1">
                            <CardTitle>
                              {transactionType === 'deposit'
                                ? 'Nạp tiền vào mục tiêu'
                                : 'Rút tiền từ mục tiêu'}
                            </CardTitle>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Đóng panel mục tiêu"
                            disabled={submittingGoalTx}
                            onClick={closeGoalTxPanel}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </CardHeader>

                        <form
                          onSubmit={transactionType === 'deposit' ? addFunds : withdrawFunds}
                          className="space-y-4"
                        >
                          <Select
                            label="Mục tiêu tiết kiệm"
                            disabled={submittingGoalTx}
                            value={goalTxPanelGoalId}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              const nextGoal = goals.find((g) => String(g.id) === String(nextId));
                              setGoalTxPanelGoalId(nextId);
                              if (nextGoal?.status === 'completed') {
                                setTransactionType('withdraw');
                              }
                              setTransactionFormErrors({});
                            }}
                            required
                          >
                            {goals.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.name} — {formatVND(g.currentAmount)}
                              </option>
                            ))}
                          </Select>

                          <div className="grid grid-cols-2 gap-3 rounded-xl border border-app-border bg-app-soft/60 p-3 text-xs">
                            <div className="min-w-0">
                              <p className="text-app-muted">Ví liên kết</p>
                              <p className="mt-0.5 truncate font-semibold text-app-text">
                                {goalWallet?.name ||
                                  goalTxTarget.walletName ||
                                  `Ví #${goalTxTarget.walletId}`}
                              </p>
                              <p className="font-bold ds-tabular text-app-primary">
                                {formatVND(goalWalletBalance)}
                              </p>
                            </div>
                            <div className="min-w-0">
                              <p className="text-app-muted">Đã tiết kiệm</p>
                              <p className="mt-0.5 truncate font-semibold text-app-text">
                                {goalTxTarget.name}
                              </p>
                              <p className="font-bold ds-tabular text-app-text">
                                {formatVND(goalTxTarget.currentAmount)}
                              </p>
                            </div>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <Select
                              label="Hướng chuyển"
                              disabled={submittingGoalTx || isGoalTxTargetCompleted}
                              value={isGoalTxTargetCompleted ? 'withdraw' : transactionType}
                              onChange={(e) => {
                                setTransactionType(e.target.value);
                                setTransactionFormErrors({});
                              }}
                            >
                              {!isGoalTxTargetCompleted && (
                                <option value="deposit">Nạp tiền (Ví → Mục tiêu)</option>
                              )}
                              <option value="withdraw">Rút tiền (Mục tiêu → Ví)</option>
                            </Select>

                            <div>
                              <Input
                                label="Số tiền (VNĐ)"
                                type="text"
                                inputMode="numeric"
                                placeholder="0"
                                className="font-semibold ds-tabular"
                                disabled={submittingGoalTx}
                                value={transactionForm.amount}
                                error={transactionFormErrors.amount}
                                required
                                onChange={(e) => {
                                  setTransactionForm((f) => ({
                                    ...f,
                                    amount: formatNumberInput(e.target.value),
                                  }));
                                  setTransactionFormErrors((prev) => ({
                                    ...prev,
                                    amount: undefined,
                                  }));
                                }}
                              />
                              {transactionType === 'withdraw' &&
                                Number(goalTxTarget.currentAmount || 0) > 0 && (
                                  <button
                                    type="button"
                                    disabled={submittingGoalTx}
                                    onClick={() =>
                                      setTransactionForm((f) => ({
                                        ...f,
                                        amount: formatNumberInput(
                                          String(Math.round(Number(goalTxTarget.currentAmount)))
                                        ),
                                      }))
                                    }
                                    className="mt-1 text-xs font-semibold text-app-primary hover:underline disabled:opacity-50"
                                  >
                                    Rút toàn bộ ({formatVND(goalTxTarget.currentAmount)})
                                  </button>
                                )}
                            </div>
                          </div>

                          {goalWalletUnavailable && (
                            <p
                              className="text-xs font-semibold"
                              style={{ color: 'var(--app-danger-text)' }}
                            >
                              Ví liên kết của mục tiêu đang tạm ngừng hoặc không khả dụng.
                            </p>
                          )}

                          {goalTxExceedsWallet && (
                            <p
                              className="text-xs font-semibold"
                              style={{ color: 'var(--app-danger-text)' }}
                            >
                              Vượt số dư ví liên kết ({formatVND(goalWalletBalance)}).
                            </p>
                          )}

                          {goalTxExceedsSaved && (
                            <p
                              className="text-xs font-semibold"
                              style={{ color: 'var(--app-danger-text)' }}
                            >
                              Vượt số tiền hiện có trong mục tiêu (
                              {formatVND(goalTxTarget.currentAmount)}).
                            </p>
                          )}

                          {willRevertCompleted && !goalTxExceedsSaved && (
                            <div
                              className="rounded-xl border p-3 text-xs font-medium"
                              style={{
                                backgroundColor: 'var(--app-warning-soft)',
                                borderColor: 'var(--app-warning-border)',
                                color: 'var(--app-warning-text)',
                              }}
                            >
                              Sau khi rút, số tiền sẽ thấp hơn mục tiêu (
                              {formatVND(goalTxTarget.targetAmount)}) và trạng thái sẽ tự động cập nhật lại.
                            </div>
                          )}

                          {transactionType === 'deposit' &&
                            !isGoalTxTargetCompleted &&
                            remainingGoalAmount > 0 &&
                            Number.isFinite(depositAmountValue) && (
                              <div
                                className="rounded-xl border p-3 text-xs"
                                style={{
                                  backgroundColor: 'var(--app-warning-soft)',
                                  borderColor: 'var(--app-warning-border)',
                                  color: 'var(--app-warning-text)',
                                }}
                              >
                                <p>
                                  Còn lại cần tiết kiệm:{' '}
                                  <strong className="ds-tabular">
                                    {formatVND(remainingGoalAmount)}
                                  </strong>
                                  .
                                </p>
                                {depositExceedsGoal && (
                                  <p className="mt-1 font-bold ds-tabular">
                                    Vượt mục tiêu thêm{' '}
                                    {formatVND(
                                      depositAmountValue - Math.max(0, remainingGoalAmount)
                                    )}
                                    .
                                  </p>
                                )}
                              </div>
                            )}

                          <Input
                            label="Ghi chú"
                            placeholder="Tùy chọn"
                            disabled={submittingGoalTx}
                            value={transactionForm.note}
                            onChange={(e) =>
                              setTransactionForm((f) => ({ ...f, note: e.target.value }))
                            }
                          />

                          <div className="flex gap-3 pt-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="lg"
                              disabled={submittingGoalTx}
                              onClick={closeGoalTxPanel}
                              className="shrink-0"
                            >
                              Hủy
                            </Button>
                            <Button
                              type="submit"
                              variant={
                                transactionType === 'deposit' ? 'success' : 'primary'
                              }
                              fullWidth
                              size="lg"
                              loading={submittingGoalTx}
                              leftIcon={
                                transactionType === 'deposit'
                                  ? ArrowDownToLine
                                  : ArrowUpFromLine
                              }
                              disabled={
                                submittingGoalTx ||
                                goalWalletUnavailable ||
                                goalTxExceedsWallet ||
                                goalTxExceedsSaved
                              }
                            >
                              {transactionType === 'deposit'
                                ? 'Xác nhận nạp tiền'
                                : 'Xác nhận rút tiền'}
                            </Button>
                          </div>
                        </form>
                      </Card>
                    </motion.div>
                  );
                })()}
              </AnimatePresence>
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
                        <h3 className="text-section-title text-app-text">
                          Phân tích mục tiêu
                        </h3>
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
                            <p className="text-sm font-semibold text-app-text">
                              {rec.goalName}
                            </p>
                            <p className="text-xs text-app-text-secondary">
                              {rec.message}
                            </p>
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
                        <CardDescription>6 tháng gần nhất</CardDescription>
                      </div>
                    </CardHeader>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={mergedHistoryData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="var(--app-border)"
                            vertical={false}
                          />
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

          {selectedGoal && (
            <div ref={goalDetailsRef}>
            <Card variant="glass-strong">
              <CardHeader bordered>
                <div>
                  <CardTitle>Chi tiết mục tiêu: {selectedGoal.name}</CardTitle>
                  <CardDescription>
                    Ví liên kết: {selectedGoal.walletName || `Ví #${selectedGoal.walletId}`} · Hạn hoàn thành:{' '}
                    {new Date(selectedGoal.targetDate).toLocaleDateString('vi-VN')}
                    {selectedGoal.description ? ` · ${selectedGoal.description}` : ''}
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
                    <TableHead>Ví</TableHead>
                    <TableHead align="right">Số tiền</TableHead>
                    <TableHead>Ghi chú</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {goalTransactions.length === 0 ? (
                    <TableEmpty colSpan={5} message="Chưa có giao dịch nào." />
                  ) : (
                    goalTransactions.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="whitespace-nowrap ds-tabular">
                          {new Date(t.date).toLocaleString('vi-VN')}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              t.type === 'deposit'
                                ? 'income'
                                : t.type === 'wallet_transfer'
                                  ? 'primary'
                                  : 'expense'
                            }
                            size="sm"
                          >
                            {t.type === 'deposit'
                              ? 'Nạp tiền'
                              : t.type === 'wallet_transfer'
                                ? 'Chuyển ví'
                                : 'Rút tiền'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium text-app-text">
                          {t.walletName || `Ví #${t.walletId}`}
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
            </div>
          )}
        </div>
      )}

      {/* Edit Savings Fund Name Modal */}
      <Modal
        open={Boolean(editingAccount)}
        onClose={() => {
          setEditingAccount(null);
          setEditFundNameError('');
        }}
        title="Chỉnh sửa quỹ tiết kiệm"
        size="sm"
      >
        {editingAccount && (
          <form onSubmit={saveEditAccount} className="space-y-4">
            <Input
              ref={editFundNameInputRef}
              label="Tên quỹ tiết kiệm"
              value={editAccountName}
              error={editFundNameError}
              onChange={(e) => {
                const nextVal = e.target.value;
                setEditAccountName(nextVal);
                if (editFundNameError) {
                  const cleaned = cleanEntityName(nextVal);
                  if (!cleaned || !isDuplicateFundName(cleaned, editingAccount.id)) {
                    setEditFundNameError('');
                  }
                }
              }}
              required
            />

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-app-border bg-app-soft/60 p-3 text-xs">
              <div>
                <p className="text-app-muted">Ví liên kết</p>
                <p className="mt-1 font-semibold text-app-text">
                  {editingAccount.walletName || `Ví #${editingAccount.walletId}`}
                </p>
              </div>
              <div>
                <p className="text-app-muted">Số dư hiện tại</p>
                <p className="mt-1 font-bold ds-tabular text-app-text">
                  {formatVND(editingAccount.balance)}
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                fullWidth
                onClick={() => setEditingAccount(null)}
              >
                Hủy
              </Button>
              <Button type="submit" fullWidth loading={savingAccountEdit}>
                Lưu thay đổi
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Goal Create / Edit Modal */}
      <Modal
        open={showGoalModal}
        onClose={() => setShowGoalModal(false)}
        title={selectedGoal ? 'Chỉnh sửa mục tiêu' : 'Tạo mục tiêu mới'}
        size="sm"
      >
        {(() => {
          const goalFormWallet = walletById.get(Number(goalForm.walletId));
          const parsedGoalInit = Number(unformatNumberInput(goalForm.initialAmount || '0'));
          const goalInitExceedsWallet =
            !selectedGoal &&
            goalFormWallet &&
            Number.isFinite(parsedGoalInit) &&
            parsedGoalInit > Number(goalFormWallet.balance || 0);
          const isSwitchingWalletWithMoney =
            Boolean(selectedGoal) &&
            Number(selectedGoal.currentAmount || 0) > 0 &&
            goalForm.walletId &&
            Number(goalForm.walletId) !== Number(selectedGoal.walletId);

          return (
            <form onSubmit={selectedGoal ? updateGoal : createGoal} className="space-y-4">
              <Select
                label="Ví liên kết"
                placeholder="Chọn ví"
                value={goalForm.walletId}
                error={goalFormErrors.walletId}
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

              {isSwitchingWalletWithMoney && (
                <div
                  className="rounded-xl border p-3 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--app-warning-soft)',
                    borderColor: 'var(--app-warning-border)',
                    color: 'var(--app-warning-text)',
                  }}
                >
                  Đổi ví khi mục tiêu đang có{' '}
                  <strong className="ds-tabular">{formatVND(selectedGoal.currentAmount)}</strong>{' '}
                  sẽ yêu cầu xác nhận chuyển toàn bộ tiền liên kết sang ví{' '}
                  <strong>{goalFormWallet?.name || ''}</strong> và ghi nhận lịch sử chuyển nội bộ.
                </div>
              )}

              <Input
                ref={goalNameInputRef}
                label="Tên mục tiêu"
                placeholder="Ví dụ: Mua laptop, Quỹ du lịch..."
                value={goalForm.name}
                error={goalFormErrors.name}
                required
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setGoalForm((f) => ({ ...f, name: nextVal }));
                  setGoalFormErrors((prev) => {
                    if (!prev.name) return prev;
                    const cleaned = cleanEntityName(nextVal);
                    if (!cleaned || !isDuplicateGoalName(cleaned, selectedGoal?.id ?? null)) {
                      return { ...prev, name: undefined };
                    }
                    return prev;
                  });
                }}
              />

              <Input
                label="Mô tả (tùy chọn)"
                placeholder="Ghi chú chi tiết về mục tiêu này..."
                value={goalForm.description}
                onChange={(e) =>
                  setGoalForm((f) => ({ ...f, description: e.target.value }))
                }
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

              {!selectedGoal ? (
                <div>
                  <Input
                    label="Số tiền ban đầu (VNĐ)"
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    className="font-semibold ds-tabular"
                    value={goalForm.initialAmount}
                    error={goalFormErrors.initialAmount}
                    onChange={(e) => {
                      setGoalForm((f) => ({
                        ...f,
                        initialAmount: formatNumberInput(e.target.value),
                      }));
                      setGoalFormErrors((prev) => ({ ...prev, initialAmount: undefined }));
                    }}
                  />
                  {goalInitExceedsWallet && (
                    <p
                      className="mt-1 text-xs font-semibold"
                      style={{ color: 'var(--app-danger-text)' }}
                    >
                      Ví &ldquo;{goalFormWallet.name}&rdquo; chỉ có{' '}
                      {formatVND(goalFormWallet.balance)}, không đủ cho số tiền ban đầu.
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-app-border bg-app-soft/60 px-3.5 py-2.5 text-xs">
                  <span className="text-app-muted">Số tiền đã tiết kiệm hiện tại: </span>
                  <strong className="ds-tabular text-app-text">
                    {formatVND(selectedGoal.currentAmount)}
                  </strong>
                </div>
              )}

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
                <Button
                  type="submit"
                  fullWidth
                  loading={submittingGoal}
                  disabled={goalInitExceedsWallet || wallets.length === 0}
                >
                  {selectedGoal ? 'Cập nhật' : 'Tạo mục tiêu'}
                </Button>
              </div>
            </form>
          );
        })()}
      </Modal>

      {/* Delete Goal with Alternate Refund Wallet Modal (when old linked wallet is invalid/inactive) */}
      <Modal
        open={Boolean(deleteRefundModal)}
        onClose={() => !deleteRefundModal?.submitting && setDeleteRefundModal(null)}
        title="Chọn ví nhận hoàn tiền trước khi xóa"
        description="Ví liên kết cũ không còn khả dụng. Chọn ví khác để hoàn tiền trước khi xóa."
        size="sm"
      >
        {deleteRefundModal && (
          <form onSubmit={submitDeleteGoalWithAlternateWallet} className="space-y-4">
            <div className="rounded-xl border border-app-border bg-app-soft/60 p-3.5 text-xs space-y-1">
              <p>
                Mục tiêu: <strong className="text-app-text">{deleteRefundModal.goal.name}</strong>
              </p>
              <p>
                Số tiền cần hoàn:{' '}
                <strong className="ds-tabular text-app-primary">
                  {formatVND(deleteRefundModal.goal.currentAmount)}
                </strong>
              </p>
            </div>

            <Select
              label="Ví nhận hoàn tiền thay thế"
              placeholder="Chọn ví đang hoạt động"
              value={deleteRefundModal.refundWalletId}
              required
              onChange={(e) =>
                setDeleteRefundModal((prev) => ({
                  ...prev,
                  refundWalletId: e.target.value,
                }))
              }
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — {formatVND(w.balance)}
                </option>
              ))}
            </Select>

            {wallets.length === 0 && (
              <p
                className="text-xs font-semibold"
                style={{ color: 'var(--app-danger-text)' }}
              >
                Bạn chưa có ví đang hoạt động nào. Vui lòng tạo hoặc khôi phục một ví trước khi xóa mục tiêu còn tiền.
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                fullWidth
                disabled={deleteRefundModal.submitting}
                onClick={() => setDeleteRefundModal(null)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="danger"
                fullWidth
                loading={deleteRefundModal.submitting}
                disabled={wallets.length === 0 || !deleteRefundModal.refundWalletId}
              >
                Hoàn tiền & Xóa mục tiêu
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {confirmModal}
    </div>
  );
}
