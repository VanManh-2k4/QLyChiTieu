import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Banknote,
  CreditCard,
  Edit3,
  Eye,
  Landmark,
  MoreHorizontal,
  PauseCircle,
  PiggyBank,
  Plus,
  RotateCcw,
  Smartphone,
  TrendingUp,
  Wallet,
  Wallet2,
} from 'lucide-react';
import api from '../services/api.js';
import {
  formatNumberInput,
  formatVND,
  nowLocalDateTime,
  unformatNumberInput,
} from '../utils/format.js';
import {
  clampDateTimeLocal,
  getCurrentDateTimeLocalString,
} from '../utils/dateLimit.js';
import { useConfirm } from '../hooks/useConfirm.jsx';
import { usePointerGlow } from '../hooks/usePointerGlow.js';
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
  Modal,
  PageHeader,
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

const WALLET_TYPE_OPTIONS = [
  { value: 'cash', label: 'Tiền mặt' },
  { value: 'bank', label: 'Ngân hàng' },
  { value: 'ewallet', label: 'Ví điện tử' },
  { value: 'savings', label: 'Tiết kiệm' },
  { value: 'investment', label: 'Đầu tư' },
  { value: 'other', label: 'Khác' },
];

const WALLET_TYPE_LABELS = Object.fromEntries(
  WALLET_TYPE_OPTIONS.map((o) => [o.value, o.label])
);

const WALLET_COLOR_MAP = {
  indigo: {
    label: 'Chàm (Indigo)',
    gradient: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #a855f7 100%)',
    swatch: '#6366f1',
  },
  emerald: {
    label: 'Ngọc lục bảo',
    gradient: 'linear-gradient(135deg, #059669 0%, #0d9488 60%, #0284c7 100%)',
    swatch: '#10b981',
  },
  sky: {
    label: 'Xanh trời',
    gradient: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 65%, #4f46e5 100%)',
    swatch: '#0ea5e9',
  },
  rose: {
    label: 'Hồng đậm',
    gradient: 'linear-gradient(135deg, #e11d48 0%, #db2777 60%, #9333ea 100%)',
    swatch: '#f43f5e',
  },
  amber: {
    label: 'Hổ phách',
    gradient: 'linear-gradient(135deg, #d97706 0%, #ea580c 60%, #dc2626 100%)',
    swatch: '#f59e0b',
  },
  violet: {
    label: 'Tím',
    gradient: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 60%, #c026d3 100%)',
    swatch: '#8b5cf6',
  },
  slate: {
    label: 'Xám than',
    gradient: 'linear-gradient(135deg, #334155 0%, #1e293b 60%, #0f172a 100%)',
    swatch: '#475569',
  },
};

const WALLET_ICON_MAP = {
  wallet: { label: 'Ví', Icon: Wallet2 },
  banknote: { label: 'Tiền mặt', Icon: Banknote },
  landmark: { label: 'Ngân hàng', Icon: Landmark },
  smartphone: { label: 'Ví điện tử', Icon: Smartphone },
  'piggy-bank': { label: 'Tiết kiệm', Icon: PiggyBank },
  'trending-up': { label: 'Đầu tư', Icon: TrendingUp },
  'credit-card': { label: 'Thẻ', Icon: CreditCard },
};

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `wk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getWalletGradient(color, index, isInactive) {
  if (isInactive) {
    return 'linear-gradient(135deg, #475569 0%, #334155 55%, #1e293b 100%)';
  }
  if (color && WALLET_COLOR_MAP[color]) {
    return WALLET_COLOR_MAP[color].gradient;
  }
  const keys = Object.keys(WALLET_COLOR_MAP);
  return WALLET_COLOR_MAP[keys[index % keys.length]].gradient;
}

function WalletIcon({ icon, className = 'h-5 w-5 text-white' }) {
  const IconComp = WALLET_ICON_MAP[icon]?.Icon || Wallet2;
  return <IconComp className={className} />;
}

const initialWalletForm = {
  name: '',
  type: 'cash',
  initialBalance: '0',
  color: 'indigo',
  icon: 'wallet',
};

const initialTransferForm = {
  fromWalletId: '',
  toWalletId: '',
  amount: '',
  note: '',
  date: nowLocalDateTime(),
};

function WalletCard({
  wallet,
  index,
  onDetail,
  onTransfer,
  onEdit,
  onDeactivate,
  onRestore,
}) {
  const { ref, pointerProps } = usePointerGlow({ tilt: true, maxTilt: 3.2 });
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const isInactive = wallet.status === 'inactive';
  const typeLabel = WALLET_TYPE_LABELS[wallet.type] || 'Khác';

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  return (
    <div
      ref={ref}
      {...pointerProps}
      className={`ds-cursor-tilt group relative flex h-full flex-col justify-between rounded-2xl p-6 text-white shadow-ds-lg transition-shadow duration-300 hover:shadow-xl ${
        isInactive ? 'opacity-90' : ''
      }`}
      style={{
        backgroundImage: getWalletGradient(wallet.color, index, isInactive),
      }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: 'var(--glow-opacity, 0)',
            background:
              'radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.22), transparent 68%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-2xl transition-transform duration-500 group-hover:scale-125"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-black/15 blur-2xl"
        />
      </div>

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              size="sm"
              className="border-white/25 bg-white/15 text-white backdrop-blur-sm"
            >
              {typeLabel}
            </Badge>
            {isInactive && (
              <Badge
                size="sm"
                className="border-amber-300/40 bg-amber-500/25 text-amber-100 backdrop-blur-sm"
              >
                Đã ngừng sử dụng
              </Badge>
            )}
          </div>
          <p className="mt-3 truncate text-base font-semibold text-white/95">
            {wallet.name}
          </p>
          <p className="mt-1.5 text-3xl font-bold tracking-tight ds-tabular">
            {formatVND(wallet.balance)}
          </p>
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 backdrop-blur-md">
          <WalletIcon icon={wallet.icon} />
        </div>
      </div>

      <div className="relative mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-white/15 pt-4">
        <button
          type="button"
          onClick={() => onDetail(wallet.id)}
          className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
        >
          <Eye className="h-3.5 w-3.5" />
          Chi tiết
        </button>

        {!isInactive && (
          <button
            type="button"
            onClick={() => onTransfer(wallet.id)}
            className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Chuyển
          </button>
        )}

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
            Khác
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute bottom-full right-0 z-30 mb-2 min-w-[160px] overflow-hidden rounded-xl border border-app-border bg-app-surface p-1 text-app-text shadow-xl"
            >
              {isInactive ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onRestore(wallet);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-emerald-600 transition hover:bg-app-soft"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Khôi phục ví
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(wallet);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-app-text transition hover:bg-app-soft"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Sửa
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onDeactivate(wallet);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-amber-600 transition hover:bg-app-soft"
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Tạm ngừng
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Wallets() {
  const { confirm, confirmModal } = useConfirm();
  const [allWallets, setAllWallets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('active');
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');

  // Create / Edit wallet modal
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState(null);
  const [walletForm, setWalletForm] = useState(initialWalletForm);
  const [walletFormErr, setWalletFormErr] = useState('');
  const [savingWallet, setSavingWallet] = useState(false);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState(null);

  // Transfer modal
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [editingTransfer, setEditingTransfer] = useState(null);
  const [transferForm, setTransferForm] = useState(initialTransferForm);
  const [transferFormErr, setTransferFormErr] = useState('');
  const [savingTransfer, setSavingTransfer] = useState(false);

  // Deactivate blocked modal (wallet still has balance)
  const [blockedWallet, setBlockedWallet] = useState(null);

  const load = useCallback(async () => {
    try {
      const [walletsRes, transfersRes] = await Promise.all([
        api.get('/wallets', { params: { status: 'all' } }),
        api.get('/wallets/transfers', { params: { page: 1, limit: 30 } }),
      ]);
      setAllWallets(walletsRes.data || []);
      setTransfers(transfersRes.data?.rows || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    load();
  }, [load]);

  useRealtime(['wallets', 'transactions', 'savings', 'goals'], () => {
    load();
  });

  const activeWallets = useMemo(
    () => allWallets.filter((w) => (w.status || 'active') === 'active'),
    [allWallets]
  );

  const inactiveWallets = useMemo(
    () => allWallets.filter((w) => w.status === 'inactive'),
    [allWallets]
  );

  const displayedWallets =
    statusFilter === 'inactive' ? inactiveWallets : activeWallets;

  const statusTabs = useMemo(
    () => [
      { value: 'active', label: `Đang hoạt động (${activeWallets.length})` },
      { value: 'inactive', label: `Đã ngừng sử dụng (${inactiveWallets.length})` },
    ],
    [activeWallets.length, inactiveWallets.length]
  );

  const openCreateWallet = () => {
    setErr('');
    setNotice('');
    setWalletFormErr('');
    setEditingWallet(null);
    setWalletForm(initialWalletForm);
    setWalletModalOpen(true);
  };

  const openEditWallet = (wallet) => {
    setErr('');
    setNotice('');
    setWalletFormErr('');
    setEditingWallet(wallet);
    setWalletForm({
      name: wallet.name || '',
      type: wallet.type || 'cash',
      initialBalance: formatNumberInput(String(Math.round(Number(wallet.initialBalance || 0)))),
      color: wallet.color || 'indigo',
      icon: wallet.icon || 'wallet',
    });
    setWalletModalOpen(true);
  };

  const submitWallet = async (e) => {
    e.preventDefault();
    setWalletFormErr('');
    const name = walletForm.name.trim();
    if (!name) {
      setWalletFormErr('Tên ví không được để trống');
      return;
    }

    const payload = {
      name,
      type: walletForm.type,
      color: walletForm.color,
      icon: walletForm.icon,
    };

    if (!editingWallet) {
      const rawInit = unformatNumberInput(walletForm.initialBalance || '0');
      const initialBalance = rawInit === '' ? 0 : Number(rawInit);
      if (!Number.isInteger(initialBalance) || initialBalance < 0) {
        setWalletFormErr('Số dư ban đầu phải là số nguyên không âm (VNĐ)');
        return;
      }
      payload.initialBalance = initialBalance;
    }

    try {
      setSavingWallet(true);
      if (editingWallet) {
        await api.put(`/wallets/${editingWallet.id}`, payload);
        setNotice(`Đã cập nhật ví "${name}".`);
      } else {
        await api.post('/wallets', payload);
        setNotice(`Đã tạo ví "${name}".`);
      }
      setWalletModalOpen(false);
      await load();
    } catch (ex) {
      setWalletFormErr(
        ex.response?.data?.message ||
          ex.response?.data?.details?.join?.(', ') ||
          'Không thể lưu ví'
      );
    } finally {
      setSavingWallet(false);
    }
  };

  const deactivateWallet = async (wallet) => {
    setErr('');
    setNotice('');
    const bal = Math.round(Number(wallet.balance || 0));
    if (bal > 0) {
      setBlockedWallet(wallet);
      return;
    }
    const ok = await confirm({
      title: 'Tạm ngừng sử dụng ví',
      message: `Chuyển ví "${wallet.name}" sang trạng thái Đã ngừng sử dụng? Toàn bộ lịch sử giao dịch và dữ liệu ngân sách liên kết sẽ được bảo toàn. Bạn có thể khôi phục lại bất kỳ lúc nào.`,
      confirmText: 'Tạm ngừng',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.post(`/wallets/${wallet.id}/deactivate`);
      setNotice(`Đã tạm ngừng sử dụng ví "${wallet.name}".`);
      await load();
    } catch (ex) {
      const msg = ex.response?.data?.message || 'Không thể tạm ngừng ví';
      if (msg.includes('vẫn còn số dư')) {
        setBlockedWallet(wallet);
      } else {
        setErr(msg);
      }
    }
  };

  const restoreWallet = async (wallet) => {
    setErr('');
    setNotice('');
    const ok = await confirm({
      title: 'Khôi phục ví',
      message: `Khôi phục ví "${wallet.name}" về trạng thái Đang hoạt động?`,
      confirmText: 'Khôi phục',
      variant: 'primary',
    });
    if (!ok) return;
    try {
      await api.post(`/wallets/${wallet.id}/restore`);
      setNotice(`Đã khôi phục ví "${wallet.name}".`);
      await load();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể khôi phục ví');
    }
  };

  const openDetail = async (walletId) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const { data } = await api.get(`/wallets/${walletId}`);
      setDetailData(data);
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể tải chi tiết ví');
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const openTransferModal = (fromWalletId = '', prefillAmount = '') => {
    setErr('');
    setNotice('');
    setTransferFormErr('');
    setEditingTransfer(null);
    const defaultFrom = fromWalletId
      ? String(fromWalletId)
      : activeWallets[0]
        ? String(activeWallets[0].id)
        : '';
    const defaultTo =
      activeWallets.find((w) => String(w.id) !== defaultFrom)?.id?.toString() || '';
    setTransferForm({
      fromWalletId: defaultFrom,
      toWalletId: defaultTo,
      amount: prefillAmount ? formatNumberInput(String(Math.round(Number(prefillAmount)))) : '',
      note: '',
      date: nowLocalDateTime(),
    });
    setTransferModalOpen(true);
  };

  const submitTransfer = async (e) => {
    e.preventDefault();
    setTransferFormErr('');
    const fromWalletId = Number(transferForm.fromWalletId);
    const toWalletId = Number(transferForm.toWalletId);
    const amount = Number(unformatNumberInput(transferForm.amount));
    if (!fromWalletId || !toWalletId) {
      setTransferFormErr('Vui lòng chọn ví nguồn và ví đích');
      return;
    }
    if (fromWalletId === toWalletId) {
      setTransferFormErr('Ví nguồn và ví đích không được trùng nhau');
      return;
    }
    if (!Number.isInteger(amount) || amount <= 0) {
      setTransferFormErr('Số tiền chuyển phải là số nguyên lớn hơn 0 (VNĐ)');
      return;
    }

    const payload = {
      fromWalletId,
      toWalletId,
      amount,
      note: transferForm.note.trim() || undefined,
      date: transferForm.date ? new Date(transferForm.date).toISOString() : undefined,
    };

    try {
      setSavingTransfer(true);
      if (editingTransfer) {
        await api.put(`/wallets/transfers/${editingTransfer.id}`, payload);
        setNotice('Đã cập nhật giao dịch chuyển tiền.');
      } else {
        await api.post('/wallets/transfers', payload, {
          headers: { 'Idempotency-Key': makeIdempotencyKey() },
        });
        setNotice('Đã chuyển tiền giữa các ví thành công (không tính thu/chi).');
      }
      setTransferModalOpen(false);
      await load();
    } catch (ex) {
      setTransferFormErr(
        ex.response?.data?.message ||
          ex.response?.data?.details?.join?.(', ') ||
          'Không thể thực hiện chuyển tiền'
      );
    } finally {
      setSavingTransfer(false);
    }
  };

  const totalBalance = activeWallets.reduce((sum, w) => sum + Number(w.balance || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nguồn tiền"
        title="Ví của bạn"
        description="Quản lý các tài khoản tiền mặt, ngân hàng, chuyển tiền nội bộ và theo dõi số dư khả dụng."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-2xl ds-glass px-4 py-2.5">
              <Wallet className="h-4 w-4 text-app-primary" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-app-subtle">
                  Tổng số dư ({activeWallets.length} ví hoạt động)
                </p>
                <p className="text-sm font-bold ds-tabular text-app-text">
                  {formatVND(totalBalance)}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              leftIcon={ArrowLeftRight}
              disabled={activeWallets.length < 2}
              onClick={() => openTransferModal()}
            >
              Chuyển tiền
            </Button>
            <Button leftIcon={Plus} onClick={openCreateWallet}>
              Thêm ví mới
            </Button>
          </div>
        }
      />

      <Tabs
        items={statusTabs}
        value={statusFilter}
        onChange={setStatusFilter}
        layoutId="wallets-status-tabs"
      />

      {err && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--app-danger-soft)',
            borderColor: 'var(--app-danger-border)',
            color: 'var(--app-danger-text)',
          }}
        >
          {err}
        </div>
      )}

      {notice && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--app-income-soft)',
            borderColor: 'var(--app-income-border)',
            color: 'var(--app-income-text)',
          }}
        >
          {notice}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} rows={2} />
          ))}
        </div>
      ) : displayedWallets.length === 0 ? (
        statusFilter === 'inactive' ? (
          <EmptyState
            icon={PauseCircle}
            title="Không có ví đã ngừng sử dụng"
            description="Các ví bạn tạm ngừng sử dụng sẽ xuất hiện tại đây và có thể khôi phục bất kỳ lúc nào."
          />
        ) : (
          <EmptyState
            icon={Wallet2}
            title="Chưa có ví đang hoạt động"
            description="Hãy bấm Thêm ví mới để tạo ví đầu tiên hoặc khôi phục ví đã ngừng sử dụng."
            action={
              <Button leftIcon={Plus} onClick={openCreateWallet}>
                Tạo ví đầu tiên
              </Button>
            }
          />
        )
      ) : (
        <StaggerContainer className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {displayedWallets.map((w, index) => (
            <StaggerItem key={w.id}>
              <WalletCard
                wallet={w}
                index={index}
                onDetail={openDetail}
                onTransfer={openTransferModal}
                onEdit={openEditWallet}
                onDeactivate={deactivateWallet}
                onRestore={restoreWallet}
              />
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      {/* Transfer History */}
      <Card variant="glass">
        <CardHeader bordered>
          <div>
            <CardTitle>Lịch sử chuyển tiền giữa các ví</CardTitle>
            <CardDescription>
              Các lượt chuyển tiền nội bộ không được tính vào thu nhập hay chi tiêu.
            </CardDescription>
          </div>
          {activeWallets.length >= 2 && (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={ArrowLeftRight}
              onClick={() => openTransferModal()}
            >
              Chuyển tiền mới
            </Button>
          )}
        </CardHeader>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời gian</TableHead>
              <TableHead>Ví nguồn</TableHead>
              <TableHead>Ví đích</TableHead>
              <TableHead className="text-right">Số tiền</TableHead>
              <TableHead>Ghi chú</TableHead>
              <TableHead>Trạng thái</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transfers.length === 0 ? (
              <TableEmpty colSpan={6} message="Chưa có giao dịch chuyển tiền nào giữa các ví." />
            ) : (
              transfers.map((tr) => (
                <TableRow key={tr.id}>
                  <TableCell className="whitespace-nowrap text-xs text-app-muted">
                    {tr.date ? new Date(tr.date).toLocaleString('vi-VN') : '—'}
                  </TableCell>
                  <TableCell className="font-medium">{tr.fromWalletName || `Ví #${tr.fromWalletId}`}</TableCell>
                  <TableCell className="font-medium">{tr.toWalletName || `Ví #${tr.toWalletId}`}</TableCell>
                  <TableCell className="text-right font-semibold ds-tabular">
                    {formatVND(tr.amount)}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-xs text-app-muted">
                    {tr.note || '—'}
                  </TableCell>
                  <TableCell>
                    {tr.isReverted ? (
                      <Badge size="sm" variant="default">Đã hoàn tác</Badge>
                    ) : (
                      <Badge size="sm" variant="savings">Thành công</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Create / Edit Wallet Modal */}
      <Modal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        title={editingWallet ? `Sửa ví: ${editingWallet.name}` : 'Thêm ví mới'}
        description={
          editingWallet
            ? 'Cập nhật thông tin ví. Số dư ban đầu không thể thay đổi sau khi đã tạo ví.'
            : 'Số dư ban đầu không được tính là thu nhập.'
        }
      >
        <form onSubmit={submitWallet} className="space-y-4">
          {walletFormErr && (
            <div
              className="rounded-xl border px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: 'var(--app-danger-soft)',
                borderColor: 'var(--app-danger-border)',
                color: 'var(--app-danger-text)',
              }}
            >
              {walletFormErr}
            </div>
          )}

          <Input
            required
            label="Tên ví"
            placeholder="Ví dụ: Ngân hàng VCB, Tiền mặt..."
            value={walletForm.name}
            onChange={(e) => setWalletForm((f) => ({ ...f, name: e.target.value }))}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Loại ví"
              value={walletForm.type}
              onChange={(e) => setWalletForm((f) => ({ ...f, type: e.target.value }))}
            >
              {WALLET_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            <Input
              label="Số dư ban đầu (VNĐ)"
              inputMode="numeric"
              placeholder="0"
              disabled={Boolean(editingWallet)}
              helperText={editingWallet ? 'Không thể sửa sau khi tạo ví' : undefined}
              value={walletForm.initialBalance}
              onChange={(e) =>
                setWalletForm((f) => ({
                  ...f,
                  initialBalance: formatNumberInput(e.target.value),
                }))
              }
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-app-text">Màu sắc</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(WALLET_COLOR_MAP).map(([key, info]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setWalletForm((f) => ({ ...f, color: key }))}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                    walletForm.color === key
                      ? 'scale-110 border-app-text ring-2 ring-app-primary/40'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                  style={{ background: info.gradient }}
                  title={info.label}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-app-text">Biểu tượng</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(WALLET_ICON_MAP).map(([key, { label, Icon }]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setWalletForm((f) => ({ ...f, icon: key }))}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    walletForm.icon === key
                      ? 'border-app-primary bg-app-primary-soft text-app-primary'
                      : 'border-app-border text-app-muted hover:text-app-text'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setWalletModalOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" loading={savingWallet}>
              {editingWallet ? 'Lưu thay đổi' : 'Tạo ví mới'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Modal */}
      <Modal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title={editingTransfer ? 'Sửa giao dịch chuyển tiền' : 'Chuyển tiền giữa các ví'}
        description="Số tiền sẽ được trừ khỏi ví nguồn và cộng vào ví đích. Không tính là thu nhập hay chi tiêu."
      >
        <form onSubmit={submitTransfer} className="space-y-4">
          {transferFormErr && (
            <div
              className="rounded-xl border px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: 'var(--app-danger-soft)',
                borderColor: 'var(--app-danger-border)',
                color: 'var(--app-danger-text)',
              }}
            >
              {transferFormErr}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              required
              label="Ví nguồn"
              value={transferForm.fromWalletId}
              onChange={(e) =>
                setTransferForm((f) => ({ ...f, fromWalletId: e.target.value }))
              }
            >
              <option value="">-- Chọn ví nguồn --</option>
              {activeWallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatVND(w.balance)})
                </option>
              ))}
            </Select>

            <Select
              required
              label="Ví đích"
              value={transferForm.toWalletId}
              onChange={(e) =>
                setTransferForm((f) => ({ ...f, toWalletId: e.target.value }))
              }
            >
              <option value="">-- Chọn ví đích --</option>
              {activeWallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({formatVND(w.balance)})
                </option>
              ))}
            </Select>
          </div>

          <Input
            required
            label="Số tiền chuyển (VNĐ)"
            inputMode="numeric"
            placeholder="0"
            value={transferForm.amount}
            onChange={(e) =>
              setTransferForm((f) => ({
                ...f,
                amount: formatNumberInput(e.target.value),
              }))
            }
          />

          <Input
            label="Ngày giờ"
            type="datetime-local"
            max={getCurrentDateTimeLocalString()}
            value={transferForm.date}
            onChange={(e) =>
              setTransferForm((f) => ({
                ...f,
                date: clampDateTimeLocal(e.target.value),
              }))
            }
          />

          <Input
            label="Ghi chú (tuỳ chọn)"
            placeholder="Ví dụ: Rút tiền mặt từ ngân hàng..."
            value={transferForm.note}
            onChange={(e) => setTransferForm((f) => ({ ...f, note: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTransferModalOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" loading={savingTransfer}>
              {editingTransfer ? 'Cập nhật chuyển tiền' : 'Xác nhận chuyển tiền'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Wallet Detail Modal */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailData ? `Chi tiết ví: ${detailData.name}` : 'Chi tiết ví'}
        description={
          detailData
            ? `Loại: ${WALLET_TYPE_LABELS[detailData.type] || 'Khác'} • Trạng thái: ${
                detailData.status === 'inactive' ? 'Đã ngừng sử dụng' : 'Đang hoạt động'
              }`
            : 'Đang tải...'
        }
      >
        {detailLoading || !detailData ? (
          <div className="py-8 text-center text-sm text-app-muted">Đang tải dữ liệu...</div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-app-border p-3">
                <p className="text-[11px] text-app-subtle">Số dư hiện tại</p>
                <p className="mt-1 text-base font-bold ds-tabular">
                  {formatVND(detailData.balance)}
                </p>
              </div>
              <div className="rounded-xl border border-app-border p-3">
                <p className="text-[11px] text-app-subtle">Số dư ban đầu</p>
                <p className="mt-1 text-base font-bold ds-tabular">
                  {formatVND(detailData.initialBalance || 0)}
                </p>
              </div>
              <div className="rounded-xl border border-app-border p-3">
                <p className="text-[11px] text-app-subtle">Tổng thu</p>
                <p className="mt-1 text-base font-bold ds-tabular text-emerald-600">
                  +{formatVND(detailData.stats?.totalIncome || 0)}
                </p>
              </div>
              <div className="rounded-xl border border-app-border p-3">
                <p className="text-[11px] text-app-subtle">Tổng chi</p>
                <p className="mt-1 text-base font-bold ds-tabular text-rose-600">
                  -{formatVND(detailData.stats?.totalExpense || 0)}
                </p>
              </div>
              <div className="rounded-xl border border-app-border p-3">
                <p className="text-[11px] text-app-subtle">Chuyển vào</p>
                <p className="mt-1 text-base font-bold ds-tabular">
                  +{formatVND(detailData.stats?.totalTransferIn || 0)}
                </p>
              </div>
              <div className="rounded-xl border border-app-border p-3">
                <p className="text-[11px] text-app-subtle">Chuyển ra</p>
                <p className="mt-1 text-base font-bold ds-tabular">
                  -{formatVND(detailData.stats?.totalTransferOut || 0)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-app-border p-3 text-xs text-app-muted">
              <p className="mb-1.5 font-semibold text-app-text">Dữ liệu liên kết</p>
              <div className="flex flex-wrap gap-2">
                <Badge size="sm">Giao dịch: {detailData.linked?.transactions || 0}</Badge>
                <Badge size="sm">Ngân sách: {detailData.linked?.budgets || 0}</Badge>
                <Badge size="sm">Quỹ tiết kiệm: {detailData.linked?.savingsTransfers || 0}</Badge>
                <Badge size="sm">Mục tiêu: {detailData.linked?.goals || 0}</Badge>
                <Badge size="sm">
                  Chuyển ví: {(detailData.linked?.transfersIn || 0) + (detailData.linked?.transfersOut || 0)}
                </Badge>
              </div>
            </div>

            {detailData.stats?.recentTransactions?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold text-app-text">Giao dịch gần đây</p>
                <div className="max-h-48 space-y-1.5 overflow-y-auto">
                  {detailData.stats.recentTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-lg border border-app-border px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-app-text">{tx.categoryName}</p>
                        <p className="text-[11px] text-app-subtle">
                          {new Date(tx.date).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <span
                        className={`font-semibold ds-tabular ${
                          tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatVND(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Deactivate Blocked Modal */}
      <Modal
        open={Boolean(blockedWallet)}
        onClose={() => setBlockedWallet(null)}
        title="Không thể tạm ngừng ví"
        size="sm"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setBlockedWallet(null)}
            >
              Đóng
            </Button>
            <Button
              type="button"
              leftIcon={ArrowLeftRight}
              onClick={() => {
                const target = blockedWallet;
                setBlockedWallet(null);
                if (activeWallets.length < 2) {
                  setErr(
                    'Bạn cần có ít nhất 2 ví đang hoạt động để chuyển toàn bộ số dư sang ví khác.'
                  );
                  return;
                }
                openTransferModal(target.id, target.balance);
              }}
            >
              Chuyển tiền ngay
            </Button>
          </div>
        }
      >
        {blockedWallet && (
          <div className="space-y-4">
            <div className="flex items-start gap-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/20 text-amber-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold text-app-text">
                  Ví <span className="text-amber-300">“{blockedWallet.name}”</span> vẫn còn số dư
                </p>
                <p className="text-2xl font-bold tracking-tight text-amber-400 ds-tabular">
                  {formatVND(blockedWallet.balance)}
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-app-muted">
              Để đảm bảo an toàn tài chính và không làm mất dữ liệu, vui lòng{' '}
              <span className="font-semibold text-app-text">
                chuyển toàn bộ số dư
              </span>{' '}
              sang một ví khác đang hoạt động trước khi tạm ngừng sử dụng ví này.
            </p>

            {activeWallets.length < 2 && (
              <p className="rounded-xl border border-app-primary/30 bg-app-primary-soft px-3.5 py-2.5 text-xs font-medium text-app-primary">
                Gợi ý: Hiện bạn chưa có ví thứ hai đang hoạt động. Hãy tạo thêm một ví mới để có thể chuyển số dư sang.
              </p>
            )}
          </div>
        )}
      </Modal>

      {confirmModal}
    </div>
  );
}
