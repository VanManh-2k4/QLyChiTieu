import { useEffect, useState } from 'react';
import { Check, Edit3, Plus, Trash2, Wallet, Wallet2, X } from 'lucide-react';
import api from '../services/api.js';
import { formatVND } from '../utils/format.js';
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
  PageHeader,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../components/ui/index.js';

const WALLET_GRADIENTS = [
  'linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #a855f7 100%)',
  'linear-gradient(135deg, #059669 0%, #0d9488 60%, #0284c7 100%)',
  'linear-gradient(135deg, #0ea5e9 0%, #4f46e5 65%, #7c3aed 100%)',
  'linear-gradient(135deg, #ea580c 0%, #e11d48 60%, #db2777 100%)',
];

function WalletCard({
  wallet,
  index,
  isEditing,
  editName,
  setEditName,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRemove,
}) {
  const { ref, pointerProps } = usePointerGlow({ tilt: true, maxTilt: 3.4 });

  return (
    <div
      ref={ref}
      {...pointerProps}
      className="ds-cursor-tilt group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 text-white shadow-ds-lg transition-shadow duration-300 hover:shadow-xl"
      style={{
        backgroundImage: WALLET_GRADIENTS[index % WALLET_GRADIENTS.length],
      }}
    >
      {/* Real-time cursor specular sheen */}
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

      <div className="relative flex items-start justify-between gap-4">
        {isEditing ? (
          <div className="w-full space-y-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
              Đổi tên ví
            </label>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-white/35 bg-white/15 px-3.5 py-2 text-sm font-medium text-white placeholder:text-white/60 backdrop-blur-md focus:border-white focus:outline-none"
              placeholder="Tên ví"
              autoFocus
            />
          </div>
        ) : (
          <div className="min-w-0">
            <Badge
              size="sm"
              className="border-white/25 bg-white/15 text-white backdrop-blur-sm"
            >
              Đang hoạt động
            </Badge>
            <p className="mt-3 truncate text-base font-semibold text-white/95">
              {wallet.name}
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight ds-tabular">
              {formatVND(wallet.balance)}
            </p>
          </div>
        )}
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15 backdrop-blur-md">
          <Wallet2 className="h-5 w-5 text-white" />
        </div>
      </div>

      <div className="relative mt-6 flex items-center justify-end gap-2 border-t border-white/15 pt-4">
        {isEditing ? (
          <>
            <button
              type="button"
              onClick={() => onSaveEdit(wallet.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm transition hover:bg-white/90"
            >
              <Check className="h-3.5 w-3.5" />
              Lưu
            </button>
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <X className="h-3.5 w-3.5" />
              Hủy
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onStartEdit(wallet)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Sửa tên
            </button>
            <button
              type="button"
              onClick={() => onRemove(wallet.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/15 px-3 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm transition hover:bg-rose-500/80 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function Wallets() {
  const { confirm, confirmModal } = useConfirm();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const { data } = await api.get('/wallets');
      setList(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    load();
  }, []);

  useRealtime(['wallets', 'transactions', 'savings', 'goals'], () => {
    load();
  });

  const create = async (e) => {
    e.preventDefault();
    setErr('');
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErr('Tên ví không được để trống');
      return;
    }
    try {
      setCreating(true);
      await api.post('/wallets', { name: trimmedName });
      setName('');
      await load();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể tạo ví');
    } finally {
      setCreating(false);
    }
  };

  const remove = async (id) => {
    setErr('');
    const ok = await confirm({
      title: 'Xác nhận xóa ví',
      message: 'Bạn có chắc chắn muốn xóa ví này không?',
      confirmText: 'Xóa ví',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/wallets/${id}`);
      await load();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể xóa ví');
    }
  };

  const startEdit = (w) => {
    setErr('');
    setEditId(w.id);
    setEditName(w.name);
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditName('');
  };

  const saveEdit = async (id) => {
    setErr('');
    const trimmedName = editName.trim();
    if (!trimmedName) {
      setErr('Tên ví không được để trống');
      return;
    }
    const ok = await confirm({
      title: 'Xác nhận sửa ví',
      message: `Đổi tên ví thành "${trimmedName}"?`,
      confirmText: 'Lưu thay đổi',
      variant: 'primary',
    });
    if (!ok) return;
    try {
      await api.put(`/wallets/${id}`, { name: trimmedName });
      cancelEdit();
      await load();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Không thể cập nhật ví');
    }
  };

  const totalBalance = list.reduce((sum, w) => sum + Number(w.balance || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nguồn tiền"
        title="Ví của bạn"
        description="Quản lý các tài khoản tiền mặt, ngân hàng và theo dõi số dư khả dụng."
        actions={
          <div className="flex items-center gap-3 rounded-2xl ds-glass px-4 py-2.5">
            <Wallet className="h-4 w-4 text-app-primary" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-app-subtle">
                Tổng số dư ({list.length} ví)
              </p>
              <p className="text-sm font-bold ds-tabular text-app-text">
                {formatVND(totalBalance)}
              </p>
            </div>
          </div>
        }
      />

      {err && (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--app-warning-soft)',
            borderColor: 'var(--app-warning-border)',
            color: 'var(--app-warning-text)',
          }}
        >
          {err}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} rows={2} />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Wallet2}
          title="Chưa có ví nào"
          description="Hãy tạo ví đầu tiên bên dưới để bắt đầu ghi nhận thu chi."
        />
      ) : (
        <StaggerContainer className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {list.map((w, index) => (
            <StaggerItem key={w.id}>
              <WalletCard
                wallet={w}
                index={index}
                isEditing={editId === w.id}
                editName={editName}
                setEditName={setEditName}
                onStartEdit={startEdit}
                onCancelEdit={cancelEdit}
                onSaveEdit={saveEdit}
                onRemove={remove}
              />
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      <Card variant="glass">
        <CardHeader bordered>
          <div>
            <CardTitle>Thêm ví mới</CardTitle>
            <CardDescription>
              Tạo thêm ví để tách riêng tiền mặt, thẻ ngân hàng hoặc quỹ chi tiêu.
            </CardDescription>
          </div>
        </CardHeader>

        <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              required
              label="Tên ví"
              placeholder="Ví dụ: Ngân hàng VCB, Tiền mặt..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <Button type="submit" loading={creating} leftIcon={Plus} size="lg">
            Tạo ví mới
          </Button>
        </form>
      </Card>

      {confirmModal}
    </div>
  );
}
