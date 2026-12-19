import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import api from '../services/api.js';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { Button, Input } from '../components/ui/index.js';

export function ResetPassword() {
  const location = useLocation();
  const tokenRef = useRef(null);
  const newPasswordRef = useRef(null);
  const confirmPasswordRef = useRef(null);
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [tokenError, setTokenError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    const queryToken = new URLSearchParams(location.search).get('token');
    const stateToken = location.state?.token;
    if (stateToken) {
      setToken(stateToken);
    } else if (queryToken) {
      setToken(queryToken);
    }
  }, [location.search, location.state?.token]);

  useEffect(() => {
    if (tokenError) {
      tokenRef.current?.focus();
    } else if (passwordError) {
      newPasswordRef.current?.focus();
    } else if (confirmPasswordError) {
      confirmPasswordRef.current?.focus();
    }
  }, [tokenError, passwordError, confirmPasswordError]);

  const submit = async (e) => {
    e.preventDefault();
    setTokenError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setSuccess(false);

    let hasError = false;
    if (!token || token.length < 10) {
      setTokenError('Token không hợp lệ');
      hasError = true;
    }
    if (!newPassword || newPassword.length < 6) {
      setPasswordError('Mật khẩu phải có ít nhất 6 ký tự');
      hasError = true;
    }
    if (newPassword !== confirmPassword) {
      setConfirmPasswordError('Mật khẩu xác nhận không khớp');
      hasError = true;
    }
    if (hasError) return;

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      setSuccess(true);
    } catch (ex) {
      const message = ex.response?.data?.message || 'Đặt lại mật khẩu thất bại';
      if (message.toLowerCase().includes('token')) {
        setTokenError(message);
      } else {
        setPasswordError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Đặt lại mật khẩu"
      subtitle="Nhập token xác nhận và mật khẩu mới cho tài khoản"
      topSlot={
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại đăng nhập
        </Link>
      }
      footer={
        <>
          Nhớ lại mật khẩu?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-400 transition hover:text-indigo-300"
          >
            Đăng nhập
          </Link>
        </>
      }
    >
      {success ? (
        <div className="space-y-4">
          <div
            className="flex items-start gap-3 rounded-xl border p-4 text-sm"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              borderColor: 'rgba(52, 211, 153, 0.35)',
              color: '#6ee7b7',
            }}
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <p>Đặt lại mật khẩu thành công! Bạn có thể đăng nhập với mật khẩu mới.</p>
          </div>

          <Link to="/login" className="block">
            <Button fullWidth size="lg">
              Đăng nhập ngay
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input
            ref={tokenRef}
            label="Token đặt lại"
            type="text"
            leftIcon={KeyRound}
            placeholder="Nhập token từ email"
            value={token}
            error={tokenError}
            required
            onChange={(e) => {
              setToken(e.target.value);
              setTokenError('');
            }}
          />

          <Input
            ref={newPasswordRef}
            label="Mật khẩu mới"
            type={showNewPassword ? 'text' : 'password'}
            leftIcon={Lock}
            placeholder="Ít nhất 6 ký tự"
            value={newPassword}
            error={passwordError}
            minLength={6}
            required
            onChange={(e) => {
              setNewPassword(e.target.value);
              setPasswordError('');
              setConfirmPasswordError('');
            }}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="rounded-lg p-1 text-slate-400 transition hover:text-white"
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
            ref={confirmPasswordRef}
            label="Xác nhận mật khẩu mới"
            type={showConfirmPassword ? 'text' : 'password'}
            leftIcon={Lock}
            placeholder="Nhập lại mật khẩu mới"
            value={confirmPassword}
            error={confirmPasswordError}
            minLength={6}
            required
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setConfirmPasswordError('');
            }}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="rounded-lg p-1 text-slate-400 transition hover:text-white"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
          />

          <Button type="submit" loading={loading} fullWidth size="lg">
            {loading ? 'Đang xử lý…' : 'Đặt lại mật khẩu'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
