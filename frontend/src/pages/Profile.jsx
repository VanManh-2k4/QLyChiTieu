import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Eye, EyeOff, Lock, Mail, Save, Upload, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useRealtime } from '../hooks/useRealtime.jsx';
import api from '../services/api.js';
import {
  Button,
  Card,
  Input,
  PageHeader,
  Tabs,
} from '../components/ui/index.js';

const PROFILE_TABS = [
  { value: 'profile', label: 'Chỉnh sửa hồ sơ', icon: User },
  { value: 'password', label: 'Đổi mật khẩu', icon: Lock },
];

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
  'linear-gradient(135deg, #8b5cf6, #d946ef)',
  'linear-gradient(135deg, #ec4899, #f43f5e)',
  'linear-gradient(135deg, #10b981, #0d9488)',
  'linear-gradient(135deg, #0ea5e9, #6366f1)',
  'linear-gradient(135deg, #f97316, #ea580c)',
];

function getInitials(name) {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarGradient(name) {
  if (!name) return AVATAR_GRADIENTS[0];
  return AVATAR_GRADIENTS[name.charCodeAt(0) % AVATAR_GRADIENTS.length];
}

export function Profile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('profile');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    avatar: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        avatar: user.avatar || '',
      });
    }
  }, [user]);

  useRealtime(['auth', 'profile'], async () => {
    try {
      const { data } = await api.get('/auth/me');
      if (data?.user) setUser(data.user);
    } catch {
      // Ignore silent profile sync errors
    }
  });

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { data } = await api.put('/auth/profile', {
        name: profileForm.name,
        email: profileForm.email,
        avatar: profileForm.avatar,
      });
      if (data && data.user) {
        setUser(data.user);
        setSuccess('Cập nhật hồ sơ thành công!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Không thể cập nhật hồ sơ');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }

    setLoading(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setSuccess('Đổi mật khẩu thành công!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          'Không thể đổi mật khẩu'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn file ảnh');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Kích thước file không được vượt quá 5MB');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64String = event.target.result;
        try {
          const { data } = await api.put('/auth/profile', {
            avatar: base64String,
          });
          if (data && data.user) {
            setUser(data.user);
            setProfileForm((prev) => ({ ...prev, avatar: base64String }));
            setSuccess('Cập nhật avatar thành công!');
            setTimeout(() => setSuccess(''), 3000);
          }
        } catch (err) {
          setError(err.response?.data?.message || err.message || 'Không thể cập nhật avatar');
        } finally {
          setUploading(false);
        }
      };

      reader.onerror = () => {
        setError('Không thể đọc file ảnh');
        setUploading(false);
      };

      reader.readAsDataURL(file);
    } catch {
      setError('Không thể xử lý file ảnh');
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tài khoản"
        title="Hồ sơ cá nhân"
        description="Quản lý thông tin hiển thị, ảnh đại diện và bảo mật mật khẩu."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
            ← Quay lại
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Summary Card */}
        <Card variant="glass" padding="none" className="overflow-hidden lg:col-span-1">
          <div className="ds-bg-primary-gradient p-6 text-center text-white">
            <div className="relative inline-block">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="mx-auto h-24 w-24 rounded-2xl border-4 border-white/80 object-cover shadow-lg"
                />
              ) : (
                <div
                  className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white/80 text-3xl font-bold text-white shadow-lg"
                  style={{ backgroundImage: getAvatarGradient(user?.name) }}
                >
                  {getInitials(user?.name)}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title="Tải ảnh lên"
                className="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-lg transition hover:scale-105 disabled:opacity-50"
              >
                {uploading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <h2 className="mt-4 text-lg font-bold">{user?.name || 'Người dùng'}</h2>
            <p className="text-xs text-white/80">{user?.email || ''}</p>
          </div>

          <div className="space-y-3 p-5">
            <div className="flex items-center gap-3 rounded-xl border border-app-border bg-app-soft/70 p-3">
              <User className="h-4 w-4 shrink-0 text-app-primary" />
              <div className="min-w-0">
                <p className="text-xs text-app-muted">Tên hiển thị</p>
                <p className="truncate text-sm font-semibold text-app-text">
                  {user?.name || '—'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-app-border bg-app-soft/70 p-3">
              <Mail className="h-4 w-4 shrink-0 text-app-primary" />
              <div className="min-w-0">
                <p className="text-xs text-app-muted">Email</p>
                <p className="truncate text-sm font-semibold text-app-text">
                  {user?.email || '—'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-app-border bg-app-soft/70 p-3">
              <Lock className="h-4 w-4 shrink-0 text-app-primary" />
              <div className="min-w-0">
                <p className="text-xs text-app-muted">Mật khẩu</p>
                <p className="text-sm font-semibold text-app-text">••••••••</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Edit Forms */}
        <Card variant="glass" className="lg:col-span-2">
          <div className="mb-6">
            <Tabs
              items={PROFILE_TABS}
              value={activeTab}
              onChange={(tab) => {
                setError('');
                setSuccess('');
                setActiveTab(tab);
              }}
              variant="underline"
              layoutId="profile-tabs"
            />
          </div>

          {error && (
            <div
              className="mb-4 rounded-xl border px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: 'var(--app-danger-soft)',
                borderColor: 'var(--app-danger-border)',
                color: 'var(--app-danger-text)',
              }}
            >
              {error}
            </div>
          )}

          {success && (
            <div
              className="mb-4 rounded-xl border px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: 'var(--app-success-soft)',
                borderColor: 'var(--app-success-border)',
                color: 'var(--app-success-text)',
              }}
            >
              {success}
            </div>
          )}

          {activeTab === 'profile' ? (
            <form onSubmit={handleProfileSubmit} className="space-y-5">
              <Input
                label="Tên hiển thị"
                leftIcon={User}
                value={profileForm.name}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, name: e.target.value })
                }
                placeholder="Nhập tên hiển thị"
                required
              />

              <Input
                label="Email"
                type="email"
                leftIcon={Mail}
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, email: e.target.value })
                }
                placeholder="Nhập email"
                required
              />

              <div className="space-y-2.5">
                <Input
                  label="Avatar URL hoặc ảnh đã tải lên"
                  type="text"
                  leftIcon={Camera}
                  value={profileForm.avatar}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, avatar: e.target.value })
                  }
                  placeholder="https://example.com/avatar.jpg"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={Upload}
                    loading={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Tải ảnh từ máy
                  </Button>
                  <span className="text-xs text-app-muted">
                    Hỗ trợ PNG/JPG, tối đa 5MB
                  </span>
                </div>
              </div>

              <Button type="submit" loading={loading} leftIcon={Save} size="lg" fullWidth>
                {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-5">
              <Input
                label="Mật khẩu hiện tại"
                type={showCurrentPassword ? 'text' : 'password'}
                leftIcon={Lock}
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                }
                placeholder="Nhập mật khẩu hiện tại"
                required
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="rounded-lg p-1 text-app-muted hover:text-app-text"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              <Input
                label="Mật khẩu mới"
                type={showNewPassword ? 'text' : 'password'}
                leftIcon={Lock}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                }
                placeholder="Nhập mật khẩu mới (ít nhất 6 ký tự)"
                required
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="rounded-lg p-1 text-app-muted hover:text-app-text"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              <Input
                label="Xác nhận mật khẩu mới"
                type={showConfirmPassword ? 'text' : 'password'}
                leftIcon={Lock}
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                }
                placeholder="Nhập lại mật khẩu mới"
                required
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="rounded-lg p-1 text-app-muted hover:text-app-text"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              <Button type="submit" loading={loading} leftIcon={Save} size="lg" fullWidth>
                {loading ? 'Đang đổi...' : 'Đổi mật khẩu'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
